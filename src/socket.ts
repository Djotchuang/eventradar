// Real-time features with Socket.IO:
//  - live RSVP counts:   server emits "rsvp:count" to everyone viewing an event
//  - live location:      attendees share their position with others heading to the same event
import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import { userFromToken } from './lib/auth.js';

let io: Server | undefined;

export const room = (eventId: string) => `event:${eventId}`;

export function getIO(): Server | undefined {
  return io;
}

export function createSocketServer(httpServer: HttpServer) {
  io = new Server(httpServer, { cors: { origin: '*' } });

  io.on('connection', async (socket) => {
    const user = await userFromToken(socket.handshake.auth?.token as string | undefined);

    // Open an event screen -> join its room to receive live updates
    socket.on('event:join', (eventId: string) => socket.join(room(eventId)));
    socket.on('event:leave', (eventId: string) => socket.leave(room(eventId)));

    // Live location: { eventId, latitude, longitude }
    socket.on('location:share', (msg: { eventId: string; latitude: number; longitude: number }) => {
      if (!user || !msg?.eventId) return;
      socket.to(room(msg.eventId)).emit('location:update', {
        userId: user.id,
        name: user.name,
        latitude: msg.latitude,
        longitude: msg.longitude,
        at: new Date().toISOString(),
      });
    });

    socket.on('location:stop', (eventId: string) => {
      if (!user) return;
      socket.to(room(eventId)).emit('location:remove', { userId: user.id });
    });
  });

  return io;
}
