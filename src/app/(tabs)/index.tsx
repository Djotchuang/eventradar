import { CategoryChip } from "@/components/CategoryChip";
import { EventCard } from "@/components/EventCard";
import { Loading, Muted, Screen, Title } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import { useUserLocation } from "@/hooks/useUserLocation";
import { errorMessage, getEvents } from "@/services/api";
import { CATEGORIES, Category, EventItem } from "@/types";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, Pressable, ScrollView, Text, TextInput } from "react-native";

const RADII = [5, 25, 100]; // km

export default function Feed() {
  const { colors } = useTheme();
  const { coords, denied } = useUserLocation();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [category, setCategory] = useState<Category | null>(null);
  const [search, setSearch] = useState("");
  const [radiusKm, setRadiusKm] = useState(100);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!coords) return; // wait for the position
    try {
      setError("");
      const data = await getEvents({
        lat: coords.latitude,
        lng: coords.longitude,
        radiusKm,
        category: category ?? undefined,
        q: search || undefined,
      });
      setEvents(data); // nearest first, each with distanceKm
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [coords, radiusKm, category, search]);

  // Load when the screen is shown, when you come back to it (e.g. after creating an event),
  // and whenever the position, radius, category or search text changes
  useFocusEffect(
    useCallback(() => {
      if (coords) load().finally(() => setLoading(false));
    }, [load, coords]),
  );

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  if (loading) return <Loading />;

  return (
    <Screen>
      <FlatList
        data={events}
        keyExtractor={(e) => e.id}
        renderItem={({ item }) => <EventCard event={item} />}
        contentContainerStyle={{ padding: 16 }}
        refreshing={refreshing}
        onRefresh={onRefresh}
        ListHeaderComponent={
          <>
            <Title>Events near you</Title>
            {denied ? (
              <Muted>
                Showing events near Buea. Allow location in Settings to see
                events near you.
              </Muted>
            ) : null}
            <TextInput
              placeholder="Search events or venues"
              placeholderTextColor={colors.muted}
              value={search}
              onChangeText={setSearch}
              style={{
                backgroundColor: colors.card,
                color: colors.text,
                padding: 12,
                borderRadius: 10,
                marginVertical: 12,
              }}
            />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginBottom: 10 }}
            >
              <CategoryChip
                label="All"
                selected={category === null}
                onPress={() => setCategory(null)}
              />
              {CATEGORIES.map((c) => (
                <CategoryChip
                  key={c}
                  label={c}
                  selected={category === c}
                  onPress={() => setCategory(c)}
                />
              ))}
            </ScrollView>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginBottom: 16 }}
            >
              {RADII.map((r) => (
                <CategoryChip
                  key={r}
                  label={`${r} km`}
                  selected={radiusKm === r}
                  onPress={() => setRadiusKm(r)}
                />
              ))}
            </ScrollView>
            {error ? (
              <Text style={{ color: colors.danger, marginBottom: 12 }}>
                {error}
              </Text>
            ) : null}
          </>
        }
        ListEmptyComponent={
          <Text style={{ color: colors.muted }}>
            No events within {radiusKm} km.
          </Text>
        }
      />
      <Pressable
        onPress={() => router.push("/event/new")}
        accessibilityLabel="Create an event"
        style={{
          position: "absolute",
          right: 20,
          bottom: 24,
          width: 56,
          height: 56,
          borderRadius: 28,
          backgroundColor: colors.primary,
          alignItems: "center",
          justifyContent: "center",
          elevation: 4,
        }}
      >
        <Ionicons name="add" size={30} color={colors.primaryText} />
      </Pressable>
    </Screen>
  );
}
