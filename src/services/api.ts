// One place that talks to the EventRadar backend.
// Every function returns plain data; screens call these and never build URLs themselves.
import axios from 'axios';
import type { CheckInResult, EventItem, NewEvent, Ticket, User } from '@/types';

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:4000/v1';

/** The server root, without /v1 (used for Socket.IO). */
export const SERVER_URL = API_URL.replace(/\/v1\/?$/, '');

export const api = axios.create({ baseURL: API_URL, timeout: 15000 });

/** Called by AuthContext after sign-in / sign-out so every request carries the token. */
export function setAuthToken(token: string | null) {
  if (token) api.defaults.headers.common.Authorization = `Bearer ${token}`;
  else delete api.defaults.headers.common.Authorization;
}

/** Turns any API error into a sentence you can show the user. */
export function errorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    if (!err.response) return `Cannot reach the server at ${API_URL}. Is the backend running and on the same Wi-Fi?`;
    return err.response.data?.message ?? `Request failed (${err.response.status})`;
  }
  return err instanceof Error ? err.message : 'Something went wrong';
}

// ---------- Auth ----------
export async function register(name: string, email: string, password: string) {
  const { data } = await api.post<{ token: string; user: User }>('/auth/register', { name, email, password });
  return data;
}

export async function login(email: string, password: string) {
  const { data } = await api.post<{ token: string; user: User }>('/auth/login', { email, password });
  return data;
}

// ---------- Me ----------
export async function getMe() {
  return (await api.get<User>('/me')).data;
}

export async function updateMe(changes: { name?: string; language?: 'en' | 'fr' }) {
  return (await api.patch<User>('/me', changes)).data;
}

export async function savePushToken(token: string) {
  await api.put('/me/push-token', { token });
}

export async function sendTestPush() {
  return (await api.post<{ sent: number }>('/me/test-push')).data;
}

export async function getMyEvents() {
  return (await api.get<EventItem[]>('/me/events')).data;
}

export async function getMyTickets() {
  return (await api.get<Ticket[]>('/me/tickets')).data;
}

// ---------- Events ----------
export type EventQuery = { lat?: number; lng?: number; radiusKm?: number; category?: string; q?: string };

export async function getEvents(query: EventQuery = {}) {
  return (await api.get<EventItem[]>('/events', { params: query })).data;
}

export async function getEvent(id: string) {
  return (await api.get<EventItem>(`/events/${id}`)).data;
}

export async function createEvent(event: NewEvent) {
  return (await api.post<EventItem>('/events', event)).data;
}

export async function deleteEvent(id: string) {
  await api.delete(`/events/${id}`);
}

export async function rsvp(id: string) {
  return (await api.post<{ going: true; ticketCode: string; rsvpCount: number }>(`/events/${id}/rsvp`)).data;
}

export async function cancelRsvp(id: string) {
  return (await api.delete<{ going: false; rsvpCount: number }>(`/events/${id}/rsvp`)).data;
}

export async function getTicket(eventId: string) {
  return (await api.get<Ticket>(`/events/${eventId}/ticket`)).data;
}

export async function getAttendees(eventId: string) {
  return (await api.get<{ name: string; checkedIn: boolean }[]>(`/events/${eventId}/attendees`)).data;
}

export async function checkIn(eventId: string, ticketCode: string) {
  return (await api.post<CheckInResult>(`/events/${eventId}/checkin`, { ticketCode })).data;
}

export async function announce(eventId: string, message: string) {
  return (await api.post<{ attendeesWithApp: number; sent: number }>(`/events/${eventId}/announce`, { message })).data;
}

// ---------- Uploads ----------
/** Uploads a local file (from the image picker or document picker) and returns its public URL. */
export async function uploadFile(uri: string, mimeType: string, fileName = 'upload'): Promise<string> {
  const form = new FormData();
  // React Native's FormData accepts { uri, name, type } for files
  form.append('file', { uri, name: fileName, type: mimeType } as unknown as Blob);
  const { data } = await api.post<{ url: string }>('/uploads', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.url;
}
