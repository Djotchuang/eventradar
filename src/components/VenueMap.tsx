import { Button } from "@/components/ui";
import type { Peer } from "@/hooks/useLiveLocation";
import type { EventItem } from "@/types";
import { Linking, Platform, View } from "react-native";
import MapView, { Marker } from "react-native-maps";

export function openDirections(event: EventItem) {
  const { latitude: lat, longitude: lng } = event;
  const url = Platform.select({
    ios: `http://maps.apple.com/?daddr=${lat},${lng}&q=${encodeURIComponent(event.venueName)}`,
    default: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`,
  });
  Linking.openURL(url);
}

export function VenueMap({
  event,
  peers,
}: {
  event: EventItem;
  peers: Peer[];
}) {
  return (
    <View style={{ marginVertical: 8 }}>
      <MapView
        style={{ height: 200, borderRadius: 12 }}
        scrollEnabled={false}
        initialRegion={{
          latitude: event.latitude,
          longitude: event.longitude,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        }}
      >
        <Marker
          coordinate={{ latitude: event.latitude, longitude: event.longitude }}
          title={event.venueName}
        />
        {peers.map((p) => (
          <Marker
            key={p.userId}
            coordinate={p}
            title={p.name}
            pinColor="#2563eb"
          />
        ))}
      </MapView>
      <Button
        label="Directions"
        variant="outline"
        onPress={() => openDirections(event)}
      />
    </View>
  );
}
