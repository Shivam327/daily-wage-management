import React from "react";
import {
  ActivityIndicator,
  GestureResponderEvent,
  Pressable,
  PressableProps,
  StyleProp,
  StyleSheet,
  ViewStyle,
  View,
} from "react-native";
import { useAppTheme } from "@/theme/ThemeProvider";
import type { Theme } from "@/theme/theme";
import { AppText } from "@/components/ui/AppText";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

type Props = Omit<PressableProps, "style" | "children"> & {
  title: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  onPress?: (event: GestureResponderEvent) => void;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
  disabled?: boolean;
  loading?: boolean;
};

export const AppButton: React.FC<Props> = ({
  title,
  variant = "primary",
  size = "md",
  fullWidth = false,
  style,
  iconLeft,
  iconRight,
  disabled = false,
  loading = false,
  onPress,
  ...rest
}) => {
  const { theme } = useAppTheme();

  const { backgroundColor, borderColor, textColor } = getButtonColors(
    theme,
    variant,
    disabled
  );

  const { paddingVertical, paddingHorizontal } = getButtonSize(theme, size);

  const handlePress = (event: GestureResponderEvent) => {
    if (disabled || loading) return;
    onPress?.(event);
  };

  return (
    <Pressable
      disabled={disabled || loading}
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={rest.accessibilityLabel ?? title}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        {
          paddingVertical,
          paddingHorizontal,
          borderRadius: theme.radius.lg,
          columnGap: theme.spacing.xs,
          backgroundColor,
          borderColor,
          opacity: pressed && !disabled ? 0.85 : disabled ? 0.4 : 1,
          width: fullWidth ? "100%" : undefined,
          alignSelf: fullWidth ? "stretch" : "flex-start",
        },
        style,
      ]}
      {...rest}
    >
      {iconLeft && <View style={styles.icon}>{iconLeft}</View>}
      {loading ? (
        <ActivityIndicator
          size="small"
          color={textColor}
          style={styles.loadingIndicator}
        />
      ) : null}
      <AppText variant="body" style={[styles.text, { color: textColor }]}>
        {title}
      </AppText>
      {iconRight && <View style={styles.icon}>{iconRight}</View>}
    </Pressable>
  );
};

const getButtonColors = (
  theme: Theme,
  variant: ButtonVariant,
  disabled: boolean
) => {
  if (disabled) {
    return {
      backgroundColor: theme.colors.surface,
      borderColor: theme.colors.border,
      textColor: theme.colors.textSecondary,
    };
  }

  switch (variant) {
    case "primary":
      return {
        backgroundColor: theme.colors.primary,
        borderColor: theme.colors.primary,
        textColor: "#ffffff",
      };
    case "secondary":
      return {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.primary,
        textColor: theme.colors.primary,
      };
    case "ghost":
      return {
        backgroundColor: "transparent",
        borderColor: theme.colors.primary,
        textColor: theme.colors.primary,
      };
    case "danger":
      return {
        backgroundColor: theme.colors.error,
        borderColor: theme.colors.error,
        textColor: "#ffffff",
      };
    default:
      return {
        backgroundColor: theme.colors.primary,
        borderColor: theme.colors.primary,
        textColor: "#ffffff",
      };
  }
};

const getButtonSize = (theme: Theme, size: ButtonSize) => {
  switch (size) {
    case "sm":
      return {
        paddingVertical: theme.spacing.xs,
        paddingHorizontal: theme.spacing.sm,
      };
    case "md":
      return {
        paddingVertical: theme.spacing.sm,
        paddingHorizontal: theme.spacing.md,
      };
    case "lg":
      return {
        paddingVertical: theme.spacing.md,
        paddingHorizontal: theme.spacing.lg,
      };
    default:
      return {
        paddingVertical: theme.spacing.sm,
        paddingHorizontal: theme.spacing.md,
      };
  }
};

const styles = StyleSheet.create({
  base: {
    minHeight: 44,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
  },
  text: {
    fontWeight: "600",
  },
  icon: {
    marginHorizontal: 2,
  },
  loadingIndicator: {
    marginRight: 8,
  },
});
