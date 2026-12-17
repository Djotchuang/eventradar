// SAVED TAB  -  you build this screen in Session 2 (a SavedContext you create + AsyncStorage).
import { Muted, Screen, Title } from '@/components/ui';

export default function Saved() {
  return (
    <Screen style={{ padding: 16 }}>
      <Title>Saved</Title>
      <Muted>Session 2: events you bookmarked appear here, even offline.</Muted>
    </Screen>
  );
}
