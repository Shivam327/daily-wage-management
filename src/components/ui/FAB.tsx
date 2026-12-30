import React from "react";
import { Pressable, StyleProp, StyleSheet, ViewStyle } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/ThemeProvider";

export interface FABProps {
  icon: React.ReactNode;
  onPress: () => void;
  label: string; // accessibility label; also shown when `extended`
  extended?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const FAB: React.FC<FABProps> = ({
  icon,
  onPress,
  label,
  extended = false,
  style,
}) => {
  const { theme } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.base,
        theme.elevation.md,
        {
          // The tab bar is in normal layout flow (AppTabBar), so screens already end above it.
          bottom: theme.spacing.lg,
          right: theme.spacing.lg,
          backgroundColor: theme.colors.primary,
          borderRadius: theme.radius.pill,
          opacity: pressed ? 0.9 : 1,
        },
        extended
          ? { paddingHorizontal: theme.spacing.lg, columnGap: theme.spacing.sm }
          : styles.round,
        style,
      ]}
    >
      {icon}
      {extended ? (
        <AppText
          variant="body"
          weight="semibold"
          style={{ color: theme.colors.onPrimary }}
        >
          {label}
        </AppText>
      ) : null}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    position: "absolute",
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  round: { width: 56 },
});
