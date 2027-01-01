import React from "react";
import { Pressable, StyleProp, StyleSheet, ViewStyle } from "react-native";
import { useAppTheme } from "@/theme/ThemeProvider";

export interface IconButtonProps {
  icon: React.ReactNode;
  onPress: () => void;
  accessibilityLabel: string;
  disabled?: boolean;
  /** "outline" = bordered surface chip, for standalone actions like the overflow (⋯) menu. */
  variant?: "plain" | "outline";
  style?: StyleProp<ViewStyle>;
}

export const IconButton: React.FC<IconButtonProps> = ({
  icon,
  onPress,
  accessibilityLabel,
  disabled = false,
  variant = "plain",
  style,
}) => {
  const { theme } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.base,
        {
          borderRadius: theme.radius.pill,
          backgroundColor: pressed ? theme.colors.surface2 : variant === "outline" ? theme.colors.surface : "transparent",
          ...(variant === "outline" ? { borderWidth: 1, borderColor: theme.colors.border, width: 40, height: 40 } : null),
          opacity: disabled ? 0.5 : 1,
        },
        style,
      ]}
    >
      {icon}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
});
