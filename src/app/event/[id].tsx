import { Button, Loading, Muted, Title } from "@/components/ui";
import { VenueMap } from "@/components/VenueMap";
import { useSaved } from "@/context/SavedContext";
import { useTheme } from "@/context/ThemeContext";
import { useLiveLocation } from "@/hooks/useLiveLocation";
import {
  announce,
  cancelRsvp,
  errorMessage,
  getEvent,
  rsvp,
} from "@/services/api";
import { getSocket } from "@/services/socket";
import type { EventItem } from "@/types";
import { formatDate, formatPrice } from "@/utils/format";
import { forgetReminder, remindMe } from "@/utils/reminders";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";

export default function EventDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const [event, setEvent] = useState<EventItem | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { isSaved, toggleSaved } = useSaved();

  // Live location (hooks must run before any early return below)
  const [sharing, setSharing] = useState(false);
  const peers = useLiveLocation(id, sharing);

  // Organiser announcement
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [announceResult, setAnnounceResult] = useState("");

  // 1. Load the event
  useEffect(() => {
    getEvent(id)
      .then(setEvent)
      .catch((err) => setError(errorMessage(err)));
  }, [id]);

  // 2. Live RSVP count: join this event's room and listen for "rsvp:count"
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    socket.emit("event:join", id);
    const onCount = (msg: { eventId: string; rsvpCount: number }) => {
      if (msg.eventId === id)
        setEvent((e) => (e ? { ...e, rsvpCount: msg.rsvpCount } : e));
    };
    socket.on("rsvp:count", onCount);
    return () => {
      socket.emit("event:leave", id);
      socket.off("rsvp:count", onCount);
    };
  }, [id]);

  // 3. RSVP / cancel, with a reminder 1 hour before
  async function toggleRsvp() {
    if (!event) return;
    setBusy(true);
    try {
      if (event.goingByMe) {
        const result = await cancelRsvp(id);
        setEvent({ ...event, goingByMe: false, rsvpCount: result.rsvpCount });
        await forgetReminder(event.id);
      } else {
        const result = await rsvp(id);
        setEvent({ ...event, goingByMe: true, rsvpCount: result.rsvpCount });
        await remindMe(event); // to test quickly: remindMe(event, (new Date(event.startsAt).getTime() - Date.now()) / 60000 - 0.5)
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  // 4. Organiser: send a push to everyone going
  async function sendAnnouncement() {
    if (message.trim().length < 3) {
      setAnnounceResult("Write at least 3 characters.");
      return;
    }
    setSending(true);
    setAnnounceResult("");
    try {
      const result = await announce(id, message.trim());
      setAnnounceResult(
        result.attendeesWithApp === 0
          ? "Nobody going has notifications turned on yet."
          : `Sent to ${result.sent} of ${result.attendeesWithApp} phone${result.attendeesWithApp === 1 ? "" : "s"}.`,
      );
      setMessage("");
    } catch (err) {
      setAnnounceResult(errorMessage(err));
    } finally {
      setSending(false);
    }
  }

  if (error)
    return <Text style={{ color: colors.danger, padding: 16 }}>{error}</Text>;
  if (!event) return <Loading />;

  return (
    <ScrollView
      style={{ backgroundColor: colors.bg }}
      keyboardShouldPersistTaps="handled"
    >
      <Stack.Screen
        options={{
          title: event.title,
          headerRight: () => (
            <Pressable
              onPress={() => toggleSaved(event)}
              hitSlop={10}
              accessibilityLabel="Save event"
            >
              <Ionicons
                name={isSaved(event.id) ? "bookmark" : "bookmark-outline"}
                size={24}
                color={colors.primary}
              />
            </Pressable>
          ),
        }}
      />
      <Image
        source={event.coverUrl}
        style={{ width: "100%", height: 220 }}
        contentFit="cover"
      />
      <View style={{ padding: 16, gap: 6 }}>
        <Title>{event.title}</Title>
        <Muted>{formatDate(event.startsAt)}</Muted>
        <Muted>{event.venueName}</Muted>
        <Text
          style={{ color: colors.primary, fontWeight: "700", fontSize: 18 }}
        >
          {formatPrice(event.price)}
        </Text>
        <Text style={{ color: colors.text, lineHeight: 22, marginVertical: 8 }}>
          {event.description}
        </Text>
        <Muted>
          {event.rsvpCount} people going · organised by {event.organiser.name}
        </Muted>
        <Button
          label={event.goingByMe ? "Going ✓ (tap to cancel)" : "RSVP"}
          variant={event.goingByMe ? "outline" : "primary"}
          onPress={toggleRsvp}
          loading={busy}
        />

        <VenueMap event={event} peers={peers} />
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Text style={{ color: colors.text }}>Share my live location</Text>
          <Switch value={sharing} onValueChange={setSharing} />
        </View>
        {sharing && peers.length === 0 ? (
          <Muted>Sharing. Nobody else is sharing for this event yet.</Muted>
        ) : null}

        {event.isMine && (
          <View style={{ marginTop: 16, gap: 6 }}>
            <Text
              style={{ color: colors.text, fontWeight: "800", fontSize: 18 }}
            >
              Announce to attendees
            </Text>
            <TextInput
              placeholder="e.g. Doors open at 6 pm"
              placeholderTextColor={colors.muted}
              value={message}
              onChangeText={setMessage}
              maxLength={200}
              multiline
              style={{
                backgroundColor: colors.card,
                color: colors.text,
                borderColor: colors.border,
                borderWidth: 1,
                borderRadius: 10,
                padding: 12,
                minHeight: 70,
                textAlignVertical: "top",
              }}
            />
            <Button
              label="Send announcement"
              onPress={sendAnnouncement}
              loading={sending}
            />
            {announceResult ? <Muted>{announceResult}</Muted> : null}
          </View>
        )}
      </View>
    </ScrollView>
  );
}
