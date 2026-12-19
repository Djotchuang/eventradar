// CREATE EVENT (modal). Pin the venue on a map, pick a cover, upload it, then create the event through the API.
import { CategoryChip } from "@/components/CategoryChip";
import { Button, TextField } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import { useUserLocation } from "@/hooks/useUserLocation";
import { createEvent, errorMessage, uploadFile } from "@/services/api";
import { CATEGORIES, Category } from "@/types";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from "react-native";
import MapView, { Marker } from "react-native-maps";

type LatLng = { latitude: number; longitude: number };

export default function NewEvent() {
  const { colors } = useTheme();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<Category>("music");
  const [venueName, setVenueName] = useState("");
  const { coords } = useUserLocation();
  const [pin, setPin] = useState<LatLng | null>(null); // where the venue is
  const [date, setDate] = useState(""); // YYYY-MM-DD
  const [time, setTime] = useState(""); // HH:MM
  const [price, setPrice] = useState("0");
  const [cover, setCover] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);

  async function pickCover() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.7,
      allowsEditing: true,
      aspect: [2, 1],
    });
    if (!result.canceled) setCover(result.assets[0]);
  }

  // Simple checks before we bother the server. The server checks again.
  function validate() {
    const e: Record<string, string> = {};
    if (title.trim().length < 3) e.title = "At least 3 characters";
    if (description.trim().length < 10)
      e.description = "At least 10 characters";
    if (venueName.trim().length < 2) e.venueName = "Where is it?";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date))
      e.date = "Use YYYY-MM-DD, e.g. 2026-12-24";
    if (!/^\d{2}:\d{2}$/.test(time)) e.time = "Use HH:MM, e.g. 18:30";
    const startsAt = new Date(`${date}T${time}:00`);
    if (
      !e.date &&
      !e.time &&
      (isNaN(startsAt.getTime()) || startsAt.getTime() < Date.now())
    ) {
      e.date = "Pick a date and time in the future";
    }
    if (!/^\d+$/.test(price)) e.price = "Whole number of XAF, 0 for free";
    if (!pin) e.pin = "Tap the map to place the venue";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function onSave() {
    setServerError("");
    if (!validate()) return;
    setSaving(true);
    try {
      const coverUrl = cover
        ? await uploadFile(
            cover.uri,
            cover.mimeType ?? "image/jpeg",
            cover.fileName ?? "cover.jpg",
          )
        : undefined;
      const event = await createEvent({
        title: title.trim(),
        description: description.trim(),
        category,
        venueName: venueName.trim(),
        startsAt: new Date(`${date}T${time}:00`).toISOString(),
        price: Number(price),
        latitude: pin!.latitude,
        longitude: pin!.longitude,
        coverUrl,
      });
      router.replace(`/event/${event.id}`); // close the form and show the new event
    } catch (err) {
      setServerError(errorMessage(err)); // e.g. "title: Title must have at least 3 characters"
    } finally {
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.bg }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 48 }}
        keyboardShouldPersistTaps="handled"
      >
        <TextField
          label="Title"
          value={title}
          onChangeText={setTitle}
          error={errors.title}
        />
        <TextField
          label="Description"
          value={description}
          onChangeText={setDescription}
          error={errors.description}
          multiline
          style={{ minHeight: 90, textAlignVertical: "top" }}
        />

        <Text
          style={{ color: colors.text, fontWeight: "600", marginBottom: 6 }}
        >
          Category
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginBottom: 14 }}
        >
          {CATEGORIES.map((c) => (
            <CategoryChip
              key={c}
              label={c}
              selected={category === c}
              onPress={() => setCategory(c)}
            />
          ))}
        </ScrollView>

        <TextField
          label="Venue"
          value={venueName}
          onChangeText={setVenueName}
          error={errors.venueName}
        />

        <Text
          style={{ color: colors.text, fontWeight: "600", marginBottom: 6 }}
        >
          Venue on the map
        </Text>
        {coords ? (
          <MapView
            style={{ height: 220, borderRadius: 12 }}
            initialRegion={{
              ...coords,
              latitudeDelta: 0.05,
              longitudeDelta: 0.05,
            }}
            showsUserLocation
            onPress={(e) => setPin(e.nativeEvent.coordinate)}
          >
            {pin && (
              <Marker
                coordinate={pin}
                draggable
                onDragEnd={(e) => setPin(e.nativeEvent.coordinate)}
              />
            )}
          </MapView>
        ) : (
          <Text style={{ color: colors.muted }}>Finding your location…</Text>
        )}
        <Text
          style={{
            color: errors.pin ? colors.danger : colors.muted,
            marginTop: 4,
          }}
        >
          {errors.pin ??
            (pin
              ? "Drag the pin to adjust."
              : "Tap the map where the event happens.")}
        </Text>
        <Button
          label="Use my location"
          variant="outline"
          onPress={() => coords && setPin(coords)}
          disabled={!coords}
        />
        <View style={{ height: 8 }} />

        <View style={{ flexDirection: "row", gap: 12 }}>
          <View style={{ flex: 1 }}>
            <TextField
              label="Date"
              placeholder="2026-12-24"
              value={date}
              onChangeText={setDate}
              error={errors.date}
            />
          </View>
          <View style={{ flex: 1 }}>
            <TextField
              label="Time"
              placeholder="18:30"
              value={time}
              onChangeText={setTime}
              error={errors.time}
            />
          </View>
        </View>

        <TextField
          label="Price (XAF, 0 = free)"
          value={price}
          onChangeText={setPrice}
          keyboardType="number-pad"
          error={errors.price}
        />

        {cover && (
          <Image
            source={cover.uri}
            style={{
              width: "100%",
              height: 170,
              borderRadius: 12,
              marginBottom: 8,
            }}
            contentFit="cover"
          />
        )}
        <Button
          label={cover ? "Change cover image" : "Pick a cover image"}
          variant="outline"
          onPress={pickCover}
        />

        {serverError ? (
          <Text style={{ color: colors.danger, marginVertical: 8 }}>
            {serverError}
          </Text>
        ) : null}
        <Button label="Publish event" onPress={onSave} loading={saving} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
