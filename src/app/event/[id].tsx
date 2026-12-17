// EVENT DETAILS  -  you build this screen in Session 2.
import { useLocalSearchParams } from 'expo-router';
import { Muted, Screen, Title } from '@/components/ui';

export default function EventDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <Screen style={{ padding: 16 }}>
      <Title>Event</Title>
      <Muted>Session 2: load event {id} with getEvent(id) and show its details.</Muted>
    </Screen>
  );
}
