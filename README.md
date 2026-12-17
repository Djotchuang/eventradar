# EventRadar (frontend branch)

The starter app for SWE 615 Mobile Application Development. You build the screens; everything around them is ready:

| Already done for you | Where |
| --- | --- |
| Navigation (Expo Router): tabs, event route, sign-in guard | `src/app/` |
| Sign in / sign up screens that call the API | `src/app/(auth)/` |
| Who is signed in (Context API) | `src/context/AuthContext.tsx` |
| Light / dark colours (Context API) | `src/context/ThemeContext.tsx` |
| Every API call, typed | `src/services/api.ts` |
| Real-time connection (Socket.IO) | `src/services/socket.ts` |
| Push + local notifications (Firebase + Notifee) | `src/services/notifications.ts`, `src/hooks/useNotifications.ts`, `index.ts` |
| English / French setup | `src/i18n/` |
| Buttons, text fields, screen wrapper | `src/components/ui.tsx` |
| Data types | `src/types/index.ts` |

Libraries for maps, location, audio, camera, QR codes and ML Kit are already installed.

## Run it

1. Start the backend first (see the `backend` branch README). It prints a line like `From your phone: http://192.168.1.23:4000/v1`.
2. Then:

```bash
git clone -b frontend https://github.com/djotchuang/eventradar.git eventradar-app
cd eventradar-app
npm install
cp .env.example .env        # Windows: copy .env.example .env
```

3. Open `.env` and set `EXPO_PUBLIC_API_URL` to the address the backend printed.
4. `npx expo start`, then scan the QR code with Expo Go.
5. Sign in with `student@eventradar.test` / `password123`. The Feed tab should say "20 events loaded from the API".

Until Session 3 you use **Expo Go**. Firebase, Notifee and ML Kit only work in a **development build** (`eas build --profile development --platform android`); the app skips them automatically in Expo Go.

## Folder map

```text
index.ts                 entry: background push handler, then Expo Router
src/app/                 screens (file = route)
  _layout.tsx            providers + stack + sign-in guard
  (auth)/                sign-in, sign-up
  (tabs)/                index (Feed), map, saved, profile
  event/[id].tsx         event details
src/components/          reusable UI
src/context/             AuthContext, ThemeContext (add yours here)
src/services/            api, socket, notifications
src/hooks/               useNotifications (add yours here)
src/i18n/                en.json, fr.json
src/types/               EventItem, User, Ticket...
```
