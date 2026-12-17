// Real-time connection to the backend (Socket.IO).
// Used for live RSVP counts and live location sharing.
import { io, Socket } from 'socket.io-client';
import { SERVER_URL } from './api';

let socket: Socket | null = null;

export function connectSocket(token: string) {
  socket?.disconnect();
  socket = io(SERVER_URL, { auth: { token }, transports: ['websocket'] });
  return socket;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}

/** The current connection, or null when signed out. */
export function getSocket() {
  return socket;
}
