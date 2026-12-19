import { getSocket } from "@/services/socket";
import * as Location from "expo-location";
import { useEffect, useState } from "react";

export type Peer = {
  userId: string;
  name: string;
  latitude: number;
  longitude: number;
};

/** Shares my position with others viewing the same event (when sharing = true) and returns theirs. */
export function useLiveLocation(eventId: string, sharing: boolean) {
  const [peers, setPeers] = useState<Record<string, Peer>>({});

  // Receive other people's positions
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    const onUpdate = (p: Peer) =>
      setPeers((all) => ({ ...all, [p.userId]: p }));
    const onRemove = ({ userId }: { userId: string }) =>
      setPeers((all) => {
        const copy = { ...all };
        delete copy[userId];
        return copy;
      });
    socket.on("location:update", onUpdate);
    socket.on("location:remove", onRemove);
    return () => {
      socket.off("location:update", onUpdate);
      socket.off("location:remove", onRemove);
    };
  }, [eventId]);

  // Send my position every time I move 20 m
  useEffect(() => {
    const socket = getSocket();
    if (!sharing || !socket) return;
    let sub: Location.LocationSubscription | undefined;
    Location.watchPositionAsync(
      { accuracy: Location.Accuracy.High, distanceInterval: 20 },
      (pos) => {
        socket.emit("location:share", {
          eventId,
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
      },
    ).then((s) => (sub = s));
    return () => {
      sub?.remove();
      socket.emit("location:stop", eventId);
    };
  }, [sharing, eventId]);

  return Object.values(peers);
}
