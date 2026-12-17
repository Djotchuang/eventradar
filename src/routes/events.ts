import { randomBytes, randomUUID } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { CATEGORIES } from '../config.js';
import { all, get, run } from '../db.js';
import { optionalAuth, requireAuth } from '../lib/auth.js';
import { ApiError } from '../lib/errors.js';
import { distanceKm } from '../lib/geo.js';
import { sendPush } from '../lib/push.js';
import { EVENT_SELECT, EventRow, toEvent } from '../lib/serialize.js';
import { getIO, room } from '../socket.js';

const router = Router();

function findEvent(id: string): EventRow {
  const row = get<EventRow>(`${EVENT_SELECT} WHERE e.id = ?`, id);
  if (!row) throw new ApiError(404, 'EVENT_NOT_FOUND', 'No event with this id');
  return row;
}

function requireOrganiser(row: EventRow, userId: string) {
  if (row.organiser_id !== userId) throw new ApiError(403, 'NOT_ORGANISER', 'Only the organiser can do this');
}

function rsvpCount(eventId: string): number {
  return Number(get<{ n: number }>('SELECT COUNT(*) AS n FROM rsvps WHERE event_id = ?', eventId)!.n);
}

function broadcastCount(eventId: string) {
  getIO()?.to(room(eventId)).emit('rsvp:count', { eventId, rsvpCount: rsvpCount(eventId) });
}

// GET /v1/categories
export const categoriesRouter = Router().get('/', (_req, res) => {
  res.json(CATEGORIES);
});

// GET /v1/events?lat=4.15&lng=9.24&radiusKm=50&category=music&q=jazz&includePast=false
// Upcoming events. With lat/lng: only those within radiusKm, sorted nearest first, each with distanceKm.
router.get('/', optionalAuth, (req, res) => {
  const q = z
    .object({
      lat: z.coerce.number().min(-90).max(90).optional(),
      lng: z.coerce.number().min(-180).max(180).optional(),
      radiusKm: z.coerce.number().positive().default(100),
      category: z.enum(CATEGORIES).optional(),
      q: z.string().trim().optional(),
      includePast: z.enum(['true', 'false']).default('false'),
    })
    .parse(req.query);

  const where: string[] = [];
  const params: string[] = [];
  if (q.includePast === 'false') {
    where.push('e.starts_at >= ?');
    params.push(new Date().toISOString());
  }
  if (q.category) {
    where.push('e.category = ?');
    params.push(q.category);
  }
  if (q.q) {
    where.push('(LOWER(e.title) LIKE ? OR LOWER(e.venue_name) LIKE ?)');
    params.push(`%${q.q.toLowerCase()}%`, `%${q.q.toLowerCase()}%`);
  }
  const sql = `${EVENT_SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY e.starts_at`;
  const rows = all<EventRow>(sql, ...params);

  if (q.lat !== undefined && q.lng !== undefined) {
    const withDistance = rows
      .map((r) => ({ r, d: distanceKm(q.lat!, q.lng!, r.latitude, r.longitude) }))
      .filter((x) => x.d <= q.radiusKm)
      .sort((a, b) => a.d - b.d);
    res.json(withDistance.map((x) => toEvent(x.r, req.user?.id, x.d)));
    return;
  }
  res.json(rows.map((r) => toEvent(r, req.user?.id)));
});

// GET /v1/events/:id
router.get('/:id', optionalAuth, (req, res) => {
  res.json(toEvent(findEvent(String(req.params.id)), req.user?.id));
});

const eventSchema = z.object({
  title: z.string().trim().min(3, 'Title must have at least 3 characters').max(80),
  description: z.string().trim().min(10, 'Description must have at least 10 characters'),
  category: z.enum(CATEGORIES),
  startsAt: z.string().datetime({ offset: true, message: 'startsAt must be an ISO date, e.g. 2026-12-20T18:00:00Z' }),
  venueName: z.string().trim().min(2),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  price: z.number().int().min(0).default(0),
  coverUrl: z.string().url().nullable().optional(),
  audioUrl: z.string().url().nullable().optional(),
});

// POST /v1/events  -> create an event (you become its organiser)
router.post('/', requireAuth, (req, res) => {
  const b = eventSchema.parse(req.body);
  const id = randomUUID();
  run(
    `INSERT INTO events (id, organiser_id, title, description, category, starts_at, venue_name,
       latitude, longitude, cover_url, audio_url, price, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id, req.user!.id, b.title, b.description, b.category, new Date(b.startsAt).toISOString(), b.venueName,
    b.latitude, b.longitude, b.coverUrl ?? null, b.audioUrl ?? null, b.price, new Date().toISOString(),
  );
  res.status(201).json(toEvent(findEvent(id), req.user!.id));
});

// PATCH /v1/events/:id  -> organiser edits (send only the fields that change)
router.patch('/:id', requireAuth, (req, res) => {
  const row = findEvent(String(req.params.id));
  requireOrganiser(row, req.user!.id);
  const b = eventSchema.partial().parse(req.body);
  const columns: Record<string, string | number | null | undefined> = {
    title: b.title,
    description: b.description,
    category: b.category,
    starts_at: b.startsAt ? new Date(b.startsAt).toISOString() : undefined,
    venue_name: b.venueName,
    latitude: b.latitude,
    longitude: b.longitude,
    price: b.price,
    cover_url: b.coverUrl,
    audio_url: b.audioUrl,
  };
  for (const [col, value] of Object.entries(columns)) {
    if (value !== undefined) run(`UPDATE events SET ${col} = ? WHERE id = ?`, value, row.id);
  }
  res.json(toEvent(findEvent(row.id), req.user!.id));
});

// DELETE /v1/events/:id  -> organiser deletes
router.delete('/:id', requireAuth, (req, res) => {
  const row = findEvent(String(req.params.id));
  requireOrganiser(row, req.user!.id);
  run('DELETE FROM events WHERE id = ?', row.id);
  res.status(204).end();
});

// POST /v1/events/:id/rsvp  -> I'm going. Returns my ticket.
router.post('/:id/rsvp', requireAuth, (req, res) => {
  const row = findEvent(String(req.params.id));
  const existing = get<{ ticket_code: string }>(
    'SELECT ticket_code FROM rsvps WHERE event_id = ? AND user_id = ?', row.id, req.user!.id,
  );
  let ticketCode = existing?.ticket_code;
  if (!ticketCode) {
    ticketCode = randomBytes(6).toString('hex').toUpperCase();
    run(
      'INSERT INTO rsvps (id, event_id, user_id, ticket_code, created_at) VALUES (?, ?, ?, ?, ?)',
      randomUUID(), row.id, req.user!.id, ticketCode, new Date().toISOString(),
    );
    broadcastCount(row.id);
  }
  res.status(existing ? 200 : 201).json({ going: true, ticketCode, rsvpCount: rsvpCount(row.id) });
});

// DELETE /v1/events/:id/rsvp  -> cancel
router.delete('/:id/rsvp', requireAuth, (req, res) => {
  const row = findEvent(String(req.params.id));
  run('DELETE FROM rsvps WHERE event_id = ? AND user_id = ?', row.id, req.user!.id);
  broadcastCount(row.id);
  res.json({ going: false, rsvpCount: rsvpCount(row.id) });
});

// GET /v1/events/:id/ticket  -> my ticket for this event
router.get('/:id/ticket', requireAuth, (req, res) => {
  const row = findEvent(String(req.params.id));
  const t = get<{ ticket_code: string; checked_in_at: string | null }>(
    'SELECT ticket_code, checked_in_at FROM rsvps WHERE event_id = ? AND user_id = ?', row.id, req.user!.id,
  );
  if (!t) throw new ApiError(404, 'NO_TICKET', 'You have not RSVPed to this event');
  res.json({ ticketCode: t.ticket_code, checkedInAt: t.checked_in_at, event: toEvent(row, req.user!.id) });
});

// GET /v1/events/:id/attendees  -> organiser only
router.get('/:id/attendees', requireAuth, (req, res) => {
  const row = findEvent(String(req.params.id));
  requireOrganiser(row, req.user!.id);
  const attendees = all<{ name: string; checked_in_at: string | null }>(
    `SELECT u.name, r.checked_in_at FROM rsvps r JOIN users u ON u.id = r.user_id
     WHERE r.event_id = ? ORDER BY r.created_at`, row.id,
  );
  res.json(attendees.map((a) => ({ name: a.name, checkedIn: !!a.checked_in_at })));
});

// POST /v1/events/:id/checkin  { ticketCode }  -> organiser scans a ticket at the door
router.post('/:id/checkin', requireAuth, (req, res) => {
  const row = findEvent(String(req.params.id));
  requireOrganiser(row, req.user!.id);
  const { ticketCode } = z.object({ ticketCode: z.string().trim().toUpperCase() }).parse(req.body);
  const t = get<{ id: string; checked_in_at: string | null; name: string }>(
    `SELECT r.id, r.checked_in_at, u.name FROM rsvps r JOIN users u ON u.id = r.user_id
     WHERE r.event_id = ? AND r.ticket_code = ?`, row.id, ticketCode,
  );
  if (!t) {
    res.json({ status: 'invalid', message: 'No ticket with this code for this event' });
    return;
  }
  if (t.checked_in_at) {
    res.json({ status: 'already', attendeeName: t.name, message: `${t.name} already checked in` });
    return;
  }
  run('UPDATE rsvps SET checked_in_at = ? WHERE id = ?', new Date().toISOString(), t.id);
  res.json({ status: 'ok', attendeeName: t.name, message: `Welcome, ${t.name}!` });
});

// POST /v1/events/:id/announce  { message }  -> organiser sends a push to everyone going
router.post('/:id/announce', requireAuth, async (req, res) => {
  const row = findEvent(String(req.params.id));
  requireOrganiser(row, req.user!.id);
  const { message } = z.object({ message: z.string().trim().min(3).max(200) }).parse(req.body);
  const tokens = all<{ push_token: string }>(
    `SELECT u.push_token FROM rsvps r JOIN users u ON u.id = r.user_id
     WHERE r.event_id = ? AND u.push_token IS NOT NULL`, row.id,
  ).map((t) => t.push_token);
  const sent = await sendPush(tokens, { type: 'announcement', title: row.title, body: message, eventId: row.id });
  res.json({ attendeesWithApp: tokens.length, sent });
});

export default router;
