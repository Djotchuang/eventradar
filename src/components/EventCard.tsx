import { useTheme } from "@/context/ThemeContext";
import type { EventItem } from "@/types";
import { formatDate, formatPrice } from "@/utils/format";
import { Image } from "expo-image";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

export function EventCard({ event }: { event: EventItem }) {
  const { colors } = useTheme();

  return (
    <Pressable
      onPress={() => router.push(`/event/${event.id}`)}
      style={[styles.card, { backgroundColor: colors.card }]}
    >
      <Image
        source={event.coverUrl}
        style={styles.cover}
        contentFit="cover"
        transition={200}
      />
      <View style={styles.body}>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
          {event.title}
        </Text>
        <Text style={{ color: colors.muted }}>
          {formatDate(event.startsAt)} · {event.venueName}
        </Text>
        <View style={styles.row}>
          <Text style={{ color: colors.primary, fontWeight: "700" }}>
            {formatPrice(event.price)}
          </Text>
          <Text style={{ color: colors.muted }}>
            {event.rsvpCount} going
            {event.distanceKm !== undefined ? ` · ${event.distanceKm} km` : ""}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 12, marginBottom: 16, overflow: "hidden" },
  cover: { width: "100%", height: 150 },
  body: { padding: 12, gap: 4 },
  title: { fontSize: 18, fontWeight: "700" },
  row: { flexDirection: "row", justifyContent: "space-between", marginTop: 6 },
});
