import React from "react";
import { Pressable, StyleSheet, View, ViewStyle } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/ThemeProvider";
import type { Theme } from "@/theme/theme";

export type AppChipVariant = "filter" | "status";
export type AppChipTone =
  | "default"
  | "primary"
  | "success"
  | "warning"
  | "danger";

export interface AppChipProps {
  label: string;
  selected?: boolean; // for filter chips
  variant?: AppChipVariant;
  tone?: AppChipTone;
  onPress?: () => void;
  iconLeft?: React.ReactNode;
  style?: ViewStyle;
  accessibilityRole?: "button" | "tab";
  accessibilityLabel?: string;
}

export const AppChip: React.FC<AppChipProps> = ({
  label,
  selected = false,
  variant = "filter",
  tone = "default",
  onPress,
  iconLeft,
  style,
  accessibilityRole = "button",
  accessibilityLabel,
}) => {
  const { theme } = useAppTheme();

  const { containerStyle, textColor, fontWeight } =
    variant === "filter"
      ? getFilterStyles(theme, selected)
      : getStatusStyles(theme, tone);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={onPress ? accessibilityRole : undefined}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={
        accessibilityRole === "tab" ? { selected } : undefined
      }
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: 34,
          paddingHorizontal: theme.spacing.md,
          paddingVertical: 8,
        },
        containerStyle,
        pressed && onPress && styles.pressed,
        style,
      ]}
    >
      {iconLeft && <View style={styles.icon}>{iconLeft}</View>}
      <AppText
        variant="caption"
        style={{
          color: textColor,
          fontWeight: fontWeight as
            | "400"
            | "500"
            | "600"
            | "700"
            | "normal"
            | "bold"
            | undefined,
          maxWidth: "100%",
        }}
        numberOfLines={1}
        ellipsizeMode="tail"
      >
        {label}
      </AppText>
    </Pressable>
  );
};

const getFilterStyles = (theme: Theme, selected: boolean) => {
  if (selected) {
    return {
      containerStyle: {
        backgroundColor: theme.colors.primary + "14",
        borderColor: theme.colors.primary,
      },
      textColor: theme.colors.primary,
      fontWeight: "600",
    };
  }
  return {
    containerStyle: {
      backgroundColor: theme.colors.surface,
      borderColor: theme.colors.border,
    },
    textColor: theme.colors.textSecondary,
    fontWeight: "400",
  };
};

const getStatusStyles = (theme: Theme, tone: AppChipTone) => {
  switch (tone) {
    case "primary":
      return {
        containerStyle: {
          backgroundColor: theme.colors.primaryMuted,
          borderColor: theme.colors.primary,
        },
        textColor: theme.colors.primary,
        fontWeight: "500",
      };
    case "success":
      return {
        containerStyle: {
          backgroundColor: theme.colors.success + "1A",
          borderColor: theme.colors.success,
        },
        textColor: theme.colors.success,
        fontWeight: "500",
      };
    case "warning":
      return {
        containerStyle: {
          backgroundColor: theme.colors.warning + "1A",
          borderColor: theme.colors.warning,
        },
        textColor: theme.colors.warning,
        fontWeight: "500",
      };
    case "danger":
      return {
        containerStyle: {
          backgroundColor: theme.colors.error + "1A",
          borderColor: theme.colors.error,
        },
        textColor: theme.colors.error,
        fontWeight: "500",
      };
    case "default":
    default:
      return {
        containerStyle: {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
        },
        textColor: theme.colors.textSecondary,
        fontWeight: "400",
      };
  }
};

const styles = StyleSheet.create({
  base: {
    borderRadius: 999,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
  },
  pressed: {
    opacity: 0.85,
  },
  icon: {
    marginRight: 4,
  },
});
