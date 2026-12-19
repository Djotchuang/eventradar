import type { EventItem } from "@/types";
import { isExpoGo } from "@/utils/runtime";

/** Schedules "starts in 1 hour" on this phone. Does nothing in Expo Go. */
export async function remindMe(event: EventItem, minutesBefore = 60) {
  if (isExpoGo) return;
  const { scheduleReminder } =
    require("@/services/notifications") as typeof import("@/services/notifications");
  const at = new Date(
    new Date(event.startsAt).getTime() - minutesBefore * 60 * 1000,
  );
  await scheduleReminder(
    `reminder-${event.id}`,
    `${event.title} starts soon`,
    `At ${event.venueName}. Tap for details.`,
    at,
    event.id,
  );
}

export async function forgetReminder(eventId: string) {
  if (isExpoGo) return;
  const { cancelReminder } =
    require("@/services/notifications") as typeof import("@/services/notifications");
  await cancelReminder(`reminder-${eventId}`);
}
