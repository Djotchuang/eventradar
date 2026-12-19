// SAVED TAB: events the user bookmarked. Comes from SavedContext (stored on the phone), so it works offline.
import { EventCard } from "@/components/EventCard";
import { Muted, Screen, Title } from "@/components/ui";
import { useSaved } from "@/context/SavedContext";
import { useTheme } from "@/context/ThemeContext";
import { FlatList, Text } from "react-native";

export default function Saved() {
  const { saved } = useSaved();
  const { colors } = useTheme();

  return (
    <Screen>
      <FlatList
        data={saved}
        keyExtractor={(e) => e.id}
        renderItem={({ item }) => <EventCard event={item} />}
        contentContainerStyle={{ padding: 16 }}
        ListHeaderComponent={
          <>
            <Title>Saved</Title>
            {saved.length > 0 && (
              <Muted>
                {saved.length} saved event{saved.length === 1 ? "" : "s"}
              </Muted>
            )}
            <Text style={{ height: 12 }} />
          </>
        }
        ListEmptyComponent={
          <Text style={{ color: colors.muted }}>
            Nothing saved yet. Open an event and tap the bookmark at the top
            right.
          </Text>
        }
      />
    </Screen>
  );
}
