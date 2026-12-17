// MAP TAB  -  you build this screen in Session 3 (react-native-maps + expo-location are already installed).
import { Muted, Screen, Title } from '@/components/ui';

export default function MapScreen() {
  return (
    <Screen style={{ padding: 16 }}>
      <Title>Map</Title>
      <Muted>Session 3: show nearby events on a map.</Muted>
    </Screen>
  );
}
