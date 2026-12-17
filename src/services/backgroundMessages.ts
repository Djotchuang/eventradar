// Runs before React starts (imported from index.ts). Handles push messages while the app is closed.
import notifee from '@notifee/react-native';
import { getMessaging, setBackgroundMessageHandler } from '@react-native-firebase/messaging';
import { displayNotification, NotificationData } from './notifications';

setBackgroundMessageHandler(getMessaging(), async (remoteMessage) => {
  const data = remoteMessage.data as NotificationData | undefined;
  if (!data?.type) return;
  await displayNotification(data.title ?? 'EventRadar', data.body ?? '', data);
});

notifee.onBackgroundEvent(async () => {
  // Taps while the app is closed: handled by getInitialNotification() in useNotifications.
});
