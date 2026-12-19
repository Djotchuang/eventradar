// Runs before React starts (imported from index.ts). Handles push messages while the app is in the background or closed.
import notifee from "@notifee/react-native";
import {
  getMessaging,
  setBackgroundMessageHandler,
} from "@react-native-firebase/messaging";
import { Platform } from "react-native";
import { displayNotification, NotificationData } from "./notifications";

setBackgroundMessageHandler(getMessaging(), async (remoteMessage) => {
  // iOS: the push carries an alert, so iOS already shows it. Showing it again would make a duplicate.
  if (Platform.OS === "ios") return;
  const data = remoteMessage.data as NotificationData | undefined;
  if (!data?.type) return;
  await displayNotification(data.title ?? "EventRadar", data.body ?? "", data);
});

notifee.onBackgroundEvent(async () => {
  // Taps while the app is closed are handled when it opens (useNotifications).
});
