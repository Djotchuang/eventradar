// Push + local notifications (Firebase Cloud Messaging + Notifee). Same approach as AirYourMind.
// Works only in a development build, never in Expo Go.
import notifee, {
  AndroidImportance,
  AuthorizationStatus,
  TimestampTrigger,
  TriggerType,
} from "@notifee/react-native";
import {
  AuthorizationStatus as FbAuthorizationStatus,
  deleteToken,
  requestPermission as fbRequestPermission,
  getAPNSToken,
  getMessaging,
  getToken,
  isDeviceRegisteredForRemoteMessages,
  onTokenRefresh,
  registerDeviceForRemoteMessages,
} from "@react-native-firebase/messaging";
import { Platform } from "react-native";
import { savePushToken } from "./api";

export const CHANNEL_REMINDERS = "reminders";
export const CHANNEL_ANNOUNCEMENTS = "announcements";

/** What the backend puts in each push message (all values are strings). */
export type NotificationData = {
  type: "announcement" | "reminder" | "test";
  title?: string;
  body?: string;
  eventId?: string;
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function createChannels(): Promise<void> {
  if (Platform.OS !== "android") return;
  await notifee.createChannel({
    id: CHANNEL_REMINDERS,
    name: "Event reminders",
    importance: AndroidImportance.HIGH,
  });
  await notifee.createChannel({
    id: CHANNEL_ANNOUNCEMENTS,
    name: "Organiser announcements",
    importance: AndroidImportance.HIGH,
  });
}

export async function requestPermission(): Promise<boolean> {
  const fbStatus = await fbRequestPermission(getMessaging());
  const fbGranted =
    fbStatus === FbAuthorizationStatus.AUTHORIZED ||
    fbStatus === FbAuthorizationStatus.PROVISIONAL;
  const settings = await notifee.requestPermission();
  const notifeeGranted =
    settings.authorizationStatus === AuthorizationStatus.AUTHORIZED ||
    settings.authorizationStatus === AuthorizationStatus.PROVISIONAL;
  return fbGranted && notifeeGranted;
}

/**
 * iOS only: FCM can only create a token after Apple (APNs) has given the device its own token.
 * Registers with APNs and waits up to ~5 seconds for that token.
 */
async function ensureApnsToken(): Promise<void> {
  if (Platform.OS !== "ios") return;
  const messaging = getMessaging();
  if (!isDeviceRegisteredForRemoteMessages(messaging)) {
    await registerDeviceForRemoteMessages(messaging);
  }
  for (let i = 0; i < 10; i++) {
    const apns = await getAPNSToken(messaging);
    if (apns) {
      console.log("[push] APNs token ok");
      return;
    }
    await wait(500);
  }
  throw new Error(
    'No APNs token. Check the "aps-environment" entitlement in app.json, rebuild with npx expo run:ios, ' +
      "and that the APNs key is uploaded in Firebase > Project settings > Cloud Messaging.",
  );
}

/** Gets this phone's FCM token and sends it to the backend so organisers can reach it. */
export async function registerDeviceToken(): Promise<string | null> {
  try {
    await ensureApnsToken();
    const token = await getToken(getMessaging());
    if (!token) {
      console.warn("[push] Firebase returned no token");
      return null;
    }
    await savePushToken(token);
    console.log("[push] token sent to backend:", token.slice(0, 20) + "…");
    return token;
  } catch (err) {
    console.warn("[push] could not get or save token", err);
    return null;
  }
}

/** Throws away this phone's FCM token, gets a new one and saves it on the backend. */
export async function regenerateDeviceToken(): Promise<string | null> {
  try {
    await deleteToken(getMessaging());
  } catch (err) {
    console.warn("[push] could not delete old token", err);
  }
  return registerDeviceToken();
}

/** Firebase can change the token by itself (reinstall, cleared data). Keep the backend up to date. */
export function listenForTokenRefresh(): () => void {
  return onTokenRefresh(getMessaging(), (token) => {
    console.log("[push] token refreshed by Firebase");
    savePushToken(token).catch((err) =>
      console.warn("[push] could not save refreshed token", err),
    );
  });
}

export async function displayNotification(
  title: string,
  body: string,
  data: NotificationData,
): Promise<void> {
  await notifee.displayNotification({
    title,
    body,
    data: data as Record<string, string>,
    android: {
      channelId:
        data.type === "reminder" ? CHANNEL_REMINDERS : CHANNEL_ANNOUNCEMENTS,
      smallIcon: "ic_launcher",
      color: "#0f766e",
      pressAction: { id: "default" },
    },
    ios: { sound: "default" },
  });
}

/** Local notification at a given time (no server needed). Used for "starts in 1 hour" reminders. */
export async function scheduleReminder(
  id: string,
  title: string,
  body: string,
  at: Date,
  eventId: string,
) {
  if (at.getTime() <= Date.now()) return;
  const trigger: TimestampTrigger = {
    type: TriggerType.TIMESTAMP,
    timestamp: at.getTime(),
  };
  await notifee.createTriggerNotification(
    {
      id,
      title,
      body,
      data: { type: "reminder", eventId },
      android: {
        channelId: CHANNEL_REMINDERS,
        smallIcon: "ic_launcher",
        pressAction: { id: "default" },
      },
      ios: { sound: "default" },
    },
    trigger,
  );
}

export async function cancelReminder(id: string) {
  await notifee.cancelNotification(id);
}

/** If the app was opened by tapping a notification, returns its data. */
export async function getInitialNotification(): Promise<NotificationData | null> {
  const initial = await notifee.getInitialNotification();
  return (initial?.notification?.data as NotificationData | undefined) ?? null;
}
