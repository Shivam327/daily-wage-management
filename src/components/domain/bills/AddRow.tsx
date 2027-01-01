import { AppIcon, AppText } from "@/components";
import { useAppTheme } from "@/theme";
import React from "react";
import { Pressable } from "react-native";

// Slim "+ Add ..." row: sits inside a card footer or in its own outlined card.
export const AddRow: React.FC<{ label: string; onPress: () => void }> = ({ label, onPress }) => {
  const { theme } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={{ minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "center", columnGap: theme.spacing.xs }}
    >
      <AppIcon name="add" size={18} color={theme.colors.primary} />
      <AppText variant="body" weight="semibold" tone="primary">
        {label}
      </AppText>
    </Pressable>
  );
};
