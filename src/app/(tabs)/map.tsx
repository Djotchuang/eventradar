import { Loading } from "@/components/ui";
import { useUserLocation } from "@/hooks/useUserLocation";
import { getEvents } from "@/services/api";
import type { EventItem } from "@/types";
import { formatDate } from "@/utils/format";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, Text } from "react-native";
import MapView, { Callout, Marker } from "react-native-maps";

export default function MapScreen() {
  const { coords } = useUserLocation();
  const [events, setEvents] = useState<EventItem[]>([]);

  useEffect(() => {
    if (!coords) return;
    getEvents({
      lat: coords.latitude,
      lng: coords.longitude,
      radiusKm: 50,
    }).then(setEvents);
  }, [coords]);

  if (!coords) return <Loading />;

  return (
    <MapView
      style={StyleSheet.absoluteFill}
      showsUserLocation
      initialRegion={{ ...coords, latitudeDelta: 0.3, longitudeDelta: 0.3 }}
    >
      {events.map((e) => (
        <Marker
          key={e.id}
          coordinate={{ latitude: e.latitude, longitude: e.longitude }}
          pinColor="#0f766e"
        >
          <Callout onPress={() => router.push(`/event/${e.id}`)}>
            <Text style={{ fontWeight: "700" }}>{e.title}</Text>
            <Text>{formatDate(e.startsAt)}</Text>
            <Text style={{ color: "#0f766e" }}>Tap for details</Text>
          </Callout>
        </Marker>
      ))}
    </MapView>
  );
}
