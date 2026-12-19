import * as Location from "expo-location";
import { useEffect, useState } from "react";

const BUEA = { latitude: 4.1527, longitude: 9.241 };

export function useUserLocation() {
  const [coords, setCoords] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setDenied(true);
        setCoords(BUEA); // fall back so the app still works
        return;
      }
      const last = await Location.getLastKnownPositionAsync(); // instant, may be old
      if (last)
        setCoords({
          latitude: last.coords.latitude,
          longitude: last.coords.longitude,
        });
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setCoords({
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      });
    })();
  }, []);

  return { coords, denied };
}
