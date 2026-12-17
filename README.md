# EventRadar API (backend branch)

The server for the SWE 615 EventRadar app. It is complete: you do not need to change it. You run it on your laptop, and the mobile app (the `frontend` branch) talks to it over Wi-Fi.

## Run it

You need Node.js 22.13 or newer (`node -v`).

```bash
git clone -b backend https://github.com/djotchuang/eventradar.git eventradar-backend
cd eventradar-backend
npm install
npm run dev
```

The first start creates the database (`data/eventradar.db`) with 20 sample events and these accounts (password `password123`):

| Email | Use it as |
| --- | --- |
| `organiser@eventradar.test` | Organiser of all sample events (scan tickets, send announcements) |
| `student@eventradar.test` | A normal attendee |

The terminal prints a line like `From your phone: http://192.168.1.23:4000/v1`. Put that URL in the app's `.env` as `EXPO_PUBLIC_API_URL`. Your phone and laptop must be on the same Wi-Fi. If Windows asks whether to allow Node.js through the firewall, click **Allow**.

Other commands:

| Command | What it does |
| --- | --- |
| `npm run reset` | Deletes all data and reloads the sample events |
| `npm start` | Runs without auto-restart |

### Push notifications (optional until Session 3)

Copy the Firebase service-account JSON your instructor gives you to `firebase-service-account.json` in this folder and restart. Without it everything works except sending pushes. Never commit this file.

## API reference

Base URL: `http://<laptop-ip>:4000/v1`. Send JSON with `Content-Type: application/json`. Routes marked 🔒 need the header `Authorization: Bearer <token>` (the token comes from register or login).

Errors always look like `{ "error": "CODE", "message": "Human readable text" }`.

### Auth

| Method | Path | Body | Returns |
| --- | --- | --- | --- |
| POST | `/auth/register` | `{ name, email, password }` | `{ token, user }` |
| POST | `/auth/login` | `{ email, password }` | `{ token, user }` |

`user` = `{ id, name, email, language }`

### Me 🔒

| Method | Path | Body | Returns |
| --- | --- | --- | --- |
| GET | `/me` | | `user` |
| PATCH | `/me` | `{ name?, language? ('en' or 'fr') }` | `user` |
| PUT | `/me/push-token` | `{ token }` (FCM token from the phone) | `{ saved: true }` |
| POST | `/me/test-push` | | Sends a test push to your phone |
| GET | `/me/events` | | Events I organise: `Event[]` |
| GET | `/me/tickets` | | `[{ ticketCode, checkedInAt, event }]` |

### Events

| Method | Path | Body / query | Returns |
| --- | --- | --- | --- |
| GET | `/categories` | | `['music','tech','sports','church','business','culture']` |
| GET | `/events` | query: `lat`, `lng`, `radiusKm` (default 100), `category`, `q` (search title/venue) | `Event[]` upcoming only; with `lat`/`lng`, nearest first and each has `distanceKm` |
| GET | `/events/:id` | | `Event` |
| POST | `/events` 🔒 | `{ title, description, category, startsAt (ISO date), venueName, latitude, longitude, price?, coverUrl?, audioUrl? }` | `Event` (you are the organiser) |
| PATCH | `/events/:id` 🔒 organiser | any of the fields above | `Event` |
| DELETE | `/events/:id` 🔒 organiser | | 204 |
| POST | `/events/:id/rsvp` 🔒 | | `{ going: true, ticketCode, rsvpCount }` |
| DELETE | `/events/:id/rsvp` 🔒 | | `{ going: false, rsvpCount }` |
| GET | `/events/:id/ticket` 🔒 | | `{ ticketCode, checkedInAt, event }` |
| GET | `/events/:id/attendees` 🔒 organiser | | `[{ name, checkedIn }]` |
| POST | `/events/:id/checkin` 🔒 organiser | `{ ticketCode }` | `{ status: 'ok' \| 'already' \| 'invalid', attendeeName?, message }` |
| POST | `/events/:id/announce` 🔒 organiser | `{ message }` | `{ attendeesWithApp, sent }` and a push to every attendee |

An `Event` looks like:

```json
{
  "id": "51b3fc61-...",
  "title": "Buea Jazz Night",
  "description": "Live jazz with local bands...",
  "category": "music",
  "startsAt": "2026-12-19T18:00:00.000Z",
  "venueName": "Mountain Hotel, Buea",
  "latitude": 4.1527,
  "longitude": 9.241,
  "coverUrl": "https://picsum.photos/seed/eventradar0/800/400",
  "audioUrl": "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
  "price": 3000,
  "rsvpCount": 12,
  "goingByMe": false,
  "isMine": false,
  "organiser": { "id": "...", "name": "Event Organiser" },
  "distanceKm": 0.3
}
```

### Uploads 🔒

`POST /uploads` as `multipart/form-data` with the file in a field named `file` (jpeg, png, webp or audio, max 10 MB). Returns `{ url }`. Use that URL as `coverUrl` or `audioUrl` when you create an event.

### Real time (Socket.IO)

Connect to `http://<laptop-ip>:4000` with `auth: { token }`.

| You send | Payload | Effect |
| --- | --- | --- |
| `event:join` | `eventId` | Start receiving updates for this event |
| `event:leave` | `eventId` | Stop |
| `location:share` | `{ eventId, latitude, longitude }` | Others in the event receive your position |
| `location:stop` | `eventId` | Others remove your marker |

| You receive | Payload |
| --- | --- |
| `rsvp:count` | `{ eventId, rsvpCount }` whenever someone RSVPs or cancels |
| `location:update` | `{ userId, name, latitude, longitude, at }` |
| `location:remove` | `{ userId }` |

### Push notification format

The server sends data-only FCM messages. `remoteMessage.data` contains `{ type, title, body, eventId? }` where `type` is `announcement` or `test`. The app shows them with Notifee.
