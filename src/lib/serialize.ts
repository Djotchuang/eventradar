import { get } from '../db.js';

export type EventRow = {
  id: string;
  organiser_id: string;
  organiser_name: string;
  title: string;
  description: string;
  category: string;
  starts_at: string;
  venue_name: string;
  latitude: number;
  longitude: number;
  cover_url: string | null;
  audio_url: string | null;
  price: number;
  rsvp_count: number;
};

/** SQL that selects an event with its organiser's name and RSVP count. Append WHERE / ORDER BY. */
export const EVENT_SELECT = `
  SELECT e.*, u.name AS organiser_name,
         (SELECT COUNT(*) FROM rsvps r WHERE r.event_id = e.id) AS rsvp_count
  FROM events e JOIN users u ON u.id = e.organiser_id
`;

/** Turns a database row into the JSON the app receives (camelCase). */
export function toEvent(row: EventRow, userId?: string, distanceKm?: number) {
  const going = userId
    ? !!get('SELECT 1 FROM rsvps WHERE event_id = ? AND user_id = ?', row.id, userId)
    : false;
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    startsAt: row.starts_at,
    venueName: row.venue_name,
    latitude: row.latitude,
    longitude: row.longitude,
    coverUrl: row.cover_url ?? `https://picsum.photos/seed/${row.id}/800/400`,
    audioUrl: row.audio_url,
    price: row.price,
    rsvpCount: Number(row.rsvp_count),
    goingByMe: going,
    isMine: userId === row.organiser_id,
    organiser: { id: row.organiser_id, name: row.organiser_name },
    ...(distanceKm !== undefined ? { distanceKm: Math.round(distanceKm * 10) / 10 } : {}),
  };
}
