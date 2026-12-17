import { Router } from 'express';
import { z } from 'zod';
import { all, get, run } from '../db.js';
import { requireAuth } from '../lib/auth.js';
import { sendPush, pushEnabled } from '../lib/push.js';
import { EVENT_SELECT, EventRow, toEvent } from '../lib/serialize.js';
import { ApiError } from '../lib/errors.js';

const router = Router();
router.use(requireAuth);

// GET /v1/me  ->  the signed-in user
router.get('/', (req, res) => {
  res.json(req.user);
});

// PATCH /v1/me  { name?, language? }
router.patch('/', (req, res) => {
  const body = z
    .object({ name: z.string().trim().min(2).optional(), language: z.enum(['en', 'fr']).optional() })
    .parse(req.body);
  if (body.name) run('UPDATE users SET name = ? WHERE id = ?', body.name, req.user!.id);
  if (body.language) run('UPDATE users SET language = ? WHERE id = ?', body.language, req.user!.id);
  res.json(get('SELECT id, name, email, language FROM users WHERE id = ?', req.user!.id));
});

// PUT /v1/me/push-token  { token }  -> saves this phone's FCM token so the server can notify it
router.put('/push-token', (req, res) => {
  const { token } = z.object({ token: z.string().min(10) }).parse(req.body);
  run('UPDATE users SET push_token = ? WHERE id = ?', token, req.user!.id);
  res.json({ saved: true });
});

// POST /v1/me/test-push  -> sends a test notification to your own phone
router.post('/test-push', async (req, res) => {
  if (!pushEnabled()) throw new ApiError(503, 'PUSH_DISABLED', 'The server has no Firebase service account file');
  const row = get<{ push_token: string | null }>('SELECT push_token FROM users WHERE id = ?', req.user!.id);
  if (!row?.push_token) throw new ApiError(400, 'NO_PUSH_TOKEN', 'This account has no push token yet');
  const sent = await sendPush([row.push_token], {
    type: 'test',
    title: 'EventRadar',
    body: `Hello ${req.user!.name}, push notifications work!`,
  });
  res.json({ sent });
});

// GET /v1/me/events  -> events I organise
router.get('/events', (req, res) => {
  const rows = all<EventRow>(`${EVENT_SELECT} WHERE e.organiser_id = ? ORDER BY e.starts_at`, req.user!.id);
  res.json(rows.map((r) => toEvent(r, req.user!.id)));
});

// GET /v1/me/tickets  -> my RSVPs, each with its event and ticket code
router.get('/tickets', (req, res) => {
  const rsvps = all<{ event_id: string; ticket_code: string; checked_in_at: string | null }>(
    'SELECT event_id, ticket_code, checked_in_at FROM rsvps WHERE user_id = ? ORDER BY created_at DESC',
    req.user!.id,
  );
  res.json(
    rsvps.map((r) => {
      const ev = get<EventRow>(`${EVENT_SELECT} WHERE e.id = ?`, r.event_id)!;
      return { ticketCode: r.ticket_code, checkedInAt: r.checked_in_at, event: toEvent(ev, req.user!.id) };
    }),
  );
});

export default router;
