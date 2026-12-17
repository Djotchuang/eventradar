// FEED TAB  -  you build this screen in Session 2.
// Right now it only proves the app can reach the backend: it loads events and prints their titles.
// TODO (Session 2): replace the plain list with <EventCard>, add search, category chips and pull-to-refresh.
import { useEffect, useState } from 'react';
import { FlatList, Text } from 'react-native';
import { Loading, Muted, Screen, Title } from '@/components/ui';
import { useTheme } from '@/context/ThemeContext';
import { errorMessage, getEvents } from '@/services/api';
import type { EventItem } from '@/types';

export default function Feed() {
  const { colors } = useTheme();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getEvents()
      .then(setEvents)
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loading />;

  return (
    <Screen style={{ padding: 16 }}>
      <Title>Events</Title>
      {error ? <Text style={{ color: colors.danger }}>{error}</Text> : <Muted>{events.length} events loaded from the API</Muted>}
      <FlatList
        data={events}
        keyExtractor={(e) => e.id}
        renderItem={({ item }) => <Text style={{ color: colors.text, paddingVertical: 8 }}>{item.title}</Text>}
      />
    </Screen>
  );
}
