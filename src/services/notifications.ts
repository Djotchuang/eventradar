// Push + local notifications (Firebase Cloud Messaging + Notifee). Same approach as AirYourMind.
// Works only in a development build (Session 3), never in Expo Go.
import notifee, { AndroidImportance, AuthorizationStatus, TimestampTrigger, TriggerType } from '@notifee/react-native';
import {
  AuthorizationStatus as FbAuthorizationStatus,
  getMessaging,
  getToken,
  requestPermission as fbRequestPermission,
} from '@react-native-firebase/messaging';
import { Platform } from 'react-native';
import { savePushToken } from './api';

export const CHANNEL_REMINDERS = 'reminders';
export const CHANNEL_ANNOUNCEMENTS = 'announcements';

/** What the backend puts in each push message (all values are strings). */
export type NotificationData = {
  type: 'announcement' | 'reminder' | 'test';
  title?: string;
  body?: string;
  eventId?: string;
};

export async function createChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await notifee.createChannel({ id: CHANNEL_REMINDERS, name: 'Event reminders', importance: AndroidImportance.HIGH });
  await notifee.createChannel({ id: CHANNEL_ANNOUNCEMENTS, name: 'Organiser announcements', importance: AndroidImportance.HIGH });
}

export async function requestPermission(): Promise<boolean> {
  const fbStatus = await fbRequestPermission(getMessaging());
  const fbGranted = fbStatus === FbAuthorizationStatus.AUTHORIZED || fbStatus === FbAuthorizationStatus.PROVISIONAL;
  if (!fbGranted) return false;
  const settings = await notifee.requestPermission();
  return (
    settings.authorizationStatus === AuthorizationStatus.AUTHORIZED ||
    settings.authorizationStatus === AuthorizationStatus.PROVISIONAL
  );
}

/** Gets this phone's FCM token and sends it to the backend so organisers can reach it. */
export async function registerDeviceToken(): Promise<string | null> {
  try {
    const token = await getToken(getMessaging());
    if (token) await savePushToken(token);
    return token;
  } catch (err) {
    console.warn('Could not register push token', err);
    return null;
  }
}

export async function displayNotification(title: string, body: string, data: NotificationData): Promise<void> {
  await notifee.displayNotification({
    title,
    body,
    data: data as Record<string, string>,
    android: {
      channelId: data.type === 'reminder' ? CHANNEL_REMINDERS : CHANNEL_ANNOUNCEMENTS,
      smallIcon: 'ic_launcher',
      color: '#0f766e',
      pressAction: { id: 'default' },
    },
  });
}

/** Local notification at a given time (no server needed). Used for "starts in 1 hour" reminders. */
export async function scheduleReminder(id: string, title: string, body: string, at: Date, eventId: string) {
  if (at.getTime() <= Date.now()) return;
  const trigger: TimestampTrigger = { type: TriggerType.TIMESTAMP, timestamp: at.getTime() };
  await notifee.createTriggerNotification(
    {
      id,
      title,
      body,
      data: { type: 'reminder', eventId },
      android: { channelId: CHANNEL_REMINDERS, smallIcon: 'ic_launcher', pressAction: { id: 'default' } },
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
