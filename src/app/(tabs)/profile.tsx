// PROFILE TAB: who I am, the events I organise and my tickets.
import { Button, Muted, Screen, Title } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import {
  errorMessage,
  getMyEvents,
  getMyTickets,
  sendTestPush,
} from "@/services/api";
import type { EventItem, Ticket } from "@/types";
import { formatDate } from "@/utils/format";
import { isExpoGo } from "@/utils/runtime";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

export default function Profile() {
  const { user, signOut } = useAuth();
  const { colors } = useTheme();
  const { t } = useTranslation();
  const [myEvents, setMyEvents] = useState<EventItem[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [error, setError] = useState("");

  // Reload every time the tab is opened, so new RSVPs and events show up
  useFocusEffect(
    useCallback(() => {
      Promise.all([getMyEvents(), getMyTickets()])
        .then(([events, myTickets]) => {
          setMyEvents(events);
          setTickets(myTickets);
          setError("");
        })
        .catch((err) => setError(errorMessage(err)));
    }, []),
  );

  async function testPush() {
    if (isExpoGo) {
      Alert.alert("Notifications need the EventRadar development build");
      return;
    }
    try {
      const { sent } = await sendTestPush();
      Alert.alert(
        sent
          ? "Sent. Lock your phone to see it."
          : "The server could not deliver it.",
      );
    } catch (err) {
      Alert.alert("Push failed", errorMessage(err));
    }
  }

  async function resetToken() {
    if (isExpoGo) return;
    const { regenerateDeviceToken } =
      require("@/services/notifications") as typeof import("@/services/notifications");
    const token = await regenerateDeviceToken();
    Alert.alert(
      token
        ? "New notification token saved"
        : "Could not get a token. See the terminal for [push] messages.",
    );
  }

  function Row({ event, note }: { event: EventItem; note?: string }) {
    return (
      <Pressable
        onPress={() => router.push(`/event/${event.id}`)}
        style={[styles.row, { backgroundColor: colors.card }]}
      >
        <Text
          style={{ color: colors.text, fontWeight: "700" }}
          numberOfLines={1}
        >
          {event.title}
        </Text>
        <Text style={{ color: colors.muted }}>
          {formatDate(event.startsAt)}
          {note ? ` · ${note}` : ""}
        </Text>
      </Pressable>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Title>{user?.name}</Title>
        <Muted>{user?.email}</Muted>
        {error ? (
          <Text style={{ color: colors.danger, marginTop: 8 }}>{error}</Text>
        ) : null}

        <Text style={[styles.heading, { color: colors.text }]}>My events</Text>
        {myEvents.length === 0 ? (
          <Muted>
            You have not created any events. Use the + button on the Feed.
          </Muted>
        ) : (
          myEvents.map((e) => (
            <Row key={e.id} event={e} note={`${e.rsvpCount} going`} />
          ))
        )}

        <Text style={[styles.heading, { color: colors.text }]}>My tickets</Text>
        {tickets.length === 0 ? (
          <Muted>No tickets yet. RSVP to an event to get one.</Muted>
        ) : (
          tickets.map((tk) => (
            <Row
              key={tk.ticketCode}
              event={tk.event}
              note={tk.checkedInAt ? "checked in" : `ticket ${tk.ticketCode}`}
            />
          ))
        )}

        <Text style={[styles.heading, { color: colors.text }]}>
          Notifications
        </Text>
        <Button
          label="Send me a test notification"
          variant="outline"
          onPress={testPush}
        />
        <Button
          label="Reset notification token"
          variant="outline"
          onPress={resetToken}
        />

        <View style={{ height: 24 }} />
        <Button
          label={t("profile.signOut")}
          variant="outline"
          onPress={signOut}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: 20, fontWeight: "800", marginTop: 24, marginBottom: 8 },
  row: { padding: 14, borderRadius: 10, marginBottom: 8, gap: 2 },
});
