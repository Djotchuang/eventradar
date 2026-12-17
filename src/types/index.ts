// The shapes of the data the API sends back. See the backend README for every route.

export type Category = 'music' | 'tech' | 'sports' | 'church' | 'business' | 'culture';

export const CATEGORIES: Category[] = ['music', 'tech', 'sports', 'church', 'business', 'culture'];

export interface User {
  id: string;
  name: string;
  email: string;
  language: 'en' | 'fr';
}

export interface EventItem {
  id: string;
  title: string;
  description: string;
  category: Category;
  startsAt: string; // ISO date, e.g. "2026-12-19T18:00:00.000Z"
  venueName: string;
  latitude: number;
  longitude: number;
  coverUrl: string;
  audioUrl: string | null;
  price: number; // XAF, 0 = free
  rsvpCount: number;
  goingByMe: boolean;
  isMine: boolean;
  organiser: { id: string; name: string };
  distanceKm?: number; // only when you send lat/lng
}

export interface NewEvent {
  title: string;
  description: string;
  category: Category;
  startsAt: string;
  venueName: string;
  latitude: number;
  longitude: number;
  price: number;
  coverUrl?: string;
  audioUrl?: string;
}

export interface Ticket {
  ticketCode: string;
  checkedInAt: string | null;
  event: EventItem;
}

export interface CheckInResult {
  status: 'ok' | 'already' | 'invalid';
  attendeeName?: string;
  message: string;
}
