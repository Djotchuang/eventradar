import { useTheme } from "@/context/ThemeContext";
import { Pressable, Text } from "react-native";

type Props = { label: string; selected: boolean; onPress: () => void };

export function CategoryChip({ label, selected, onPress }: Props) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={{
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 16,
        marginRight: 8,
        backgroundColor: selected ? colors.primary : colors.card,
      }}
    >
      <Text
        style={{
          color: selected ? colors.primaryText : colors.text,
          fontWeight: "600",
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
