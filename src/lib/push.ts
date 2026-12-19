// Push notifications through Firebase Cloud Messaging (FCM).
// Messages are sent as "data-only" so the app's Notifee code decides how to show them.
import { cert, initializeApp } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";
import { existsSync, readFileSync } from "node:fs";
import { config } from "../config.js";

let enabled = false;

if (existsSync(config.firebaseServiceAccountPath)) {
  const serviceAccount = JSON.parse(
    readFileSync(config.firebaseServiceAccountPath, "utf8"),
  );
  initializeApp({ credential: cert(serviceAccount) });
  enabled = true;
  console.log(
    "Push notifications: enabled (Firebase project %s)",
    serviceAccount.project_id,
  );
} else {
  console.log(
    "Push notifications: disabled (no %s file)",
    config.firebaseServiceAccountPath,
  );
}

export const pushEnabled = () => enabled;

export type PushData = {
  type: string;
  title: string;
  body: string;
  eventId?: string;
};

/** Sends to each token; returns how many were accepted by FCM. */
export async function sendPush(
  tokens: string[],
  data: PushData,
): Promise<number> {
  if (!enabled || tokens.length === 0) return 0;
  const payload: Record<string, string> = {
    type: data.type,
    title: data.title,
    body: data.body,
  };
  if (data.eventId) payload.eventId = data.eventId;

  const result = await getMessaging().sendEach(
    tokens.map((token) => ({
      token,
      data: payload,
      android: { priority: "high" as const },
      apns: {
        headers: { "apns-priority": "10" },
        payload: {
          aps: {
            alert: { title: data.title, body: data.body },
            sound: "default",
          },
        },
      },
    })),
  );
  result.responses.forEach((r, i) => {
    if (!r.success)
      console.warn(
        "Push failed for token %s…: %s",
        tokens[i].slice(0, 12),
        r.error?.message,
      );
  });
  return result.successCount;
}
