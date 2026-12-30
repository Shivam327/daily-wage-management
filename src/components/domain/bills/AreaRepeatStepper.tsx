import { AppText, IconButton } from "@/components";
import { useAppTheme } from "@/theme";
import React from "react";
import { View } from "react-native";

interface Props {
  value: number;
  onChange: (n: number) => void;
}

// "x N" repeat count for an area (e.g. 3 identical bedrooms). Min 1.
export const AreaRepeatStepper: React.FC<Props> = ({ value, onChange }) => {
  const { theme } = useAppTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center" }}>
      <IconButton
        icon={<AppText variant="title" tone="secondary">−</AppText>}
        accessibilityLabel="Decrease repeat count"
        disabled={value <= 1}
        onPress={() => onChange(Math.max(1, value - 1))}
      />
      <AppText variant="body" weight="semibold" style={{ minWidth: theme.spacing.xl, textAlign: "center" }}>
        × {value}
      </AppText>
      <IconButton
        icon={<AppText variant="title" tone="secondary">+</AppText>}
        accessibilityLabel="Increase repeat count"
        onPress={() => onChange(value + 1)}
      />
    </View>
  );
};
