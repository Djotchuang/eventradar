// Turns notifications on once the user is signed in (development build only).
// Session 3 explains every line.
import { router } from 'expo-router';
import { useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { isExpoGo } from '@/utils/runtime';

export function useNotifications() {
  const { user } = useAuth();

  useEffect(() => {
    if (!user || isExpoGo) return;

    // Loaded only here, so Expo Go never touches the native Firebase/Notifee code
    const notifee = require('@notifee/react-native').default;
    const { EventType } = require('@notifee/react-native');
    const { getMessaging, onMessage } = require('@react-native-firebase/messaging');
    const n = require('@/services/notifications') as typeof import('@/services/notifications');

    const open = (data?: { eventId?: string } | null) => {
      if (data?.eventId) router.push(`/event/${data.eventId}`);
    };

    (async () => {
      await n.createChannels();
      if (await n.requestPermission()) await n.registerDeviceToken();
      open(await n.getInitialNotification());
    })();

    // Tapped while the app is open
    const unsubPress = notifee.onForegroundEvent(({ type, detail }: any) => {
      if (type === EventType.PRESS) open(detail.notification?.data);
    });

    // Push arrives while the app is open: show it ourselves
    const unsubMessage = onMessage(getMessaging(), async (msg: any) => {
      const d = msg.data ?? {};
      if (d.type) await n.displayNotification(d.title ?? 'EventRadar', d.body ?? '', d);
    });

    return () => {
      unsubPress();
      unsubMessage();
    };
  }, [user]);
}
