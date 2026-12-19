// Turns notifications on once the user is signed in (development build only).
import { useAuth } from "@/context/AuthContext";
import { isExpoGo } from "@/utils/runtime";
import { router } from "expo-router";
import { useEffect } from "react";

export function useNotifications() {
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;
    if (isExpoGo) {
      console.log(
        "[push] skipped: running in Expo Go. Open the EventRadar development build for notifications.",
      );
      return;
    }

    // Loaded only here, so Expo Go never touches the native Firebase/Notifee code
    const notifee = require("@notifee/react-native").default;
    const { EventType } = require("@notifee/react-native");
    const {
      getMessaging,
      onMessage,
      onNotificationOpenedApp,
      getInitialNotification: getInitialRemote,
    } = require("@react-native-firebase/messaging");
    const n =
      require("@/services/notifications") as typeof import("@/services/notifications");

    const open = (data?: { eventId?: string } | null) => {
      if (data?.eventId) router.push(`/event/${data.eventId}`);
    };

    (async () => {
      try {
        console.log("[push] setting up for", user.email);
        await n.createChannels();
        const allowed = await n.requestPermission();
        console.log("[push] permission granted:", allowed);
        // Send the token even if permission was refused: the user can allow notifications later in Settings
        await n.registerDeviceToken();
        // App opened by tapping a notification: Notifee's (Android, reminders) or the system's (iOS push)
        open(
          (await n.getInitialNotification()) ??
            (await getInitialRemote(getMessaging()))?.data,
        );
      } catch (err) {
        console.warn("[push] setup failed", err);
      }
    })();

    // Tapped while the app is open
    const unsubPress = notifee.onForegroundEvent(({ type, detail }: any) => {
      if (type === EventType.PRESS) open(detail.notification?.data);
    });

    // Push arrives while the app is open: show it ourselves
    const unsubMessage = onMessage(getMessaging(), async (msg: any) => {
      const d = msg.data ?? {};
      const title = d.title ?? msg.notification?.title ?? "EventRadar";
      const body = d.body ?? msg.notification?.body ?? "";
      await n.displayNotification(title, body, {
        type: d.type ?? "announcement",
        ...d,
      });
    });

    // iOS: the system showed the push while the app was in the background, and the user tapped it
    const unsubOpened = onNotificationOpenedApp(getMessaging(), (msg: any) =>
      open(msg?.data),
    );

    // Firebase may replace the token later: send the new one to the backend
    const unsubToken = n.listenForTokenRefresh();

    return () => {
      unsubPress();
      unsubMessage();
      unsubToken();
      unsubOpened();
    };
  }, [user]);
}
