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

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "dangerOutline";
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
    variant
  );
  const { height, paddingHorizontal } = getButtonSize(theme, size);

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
      hitSlop={size === "sm" ? { top: 4, bottom: 4 } : undefined}
      style={({ pressed }) => [
        styles.base,
        {
          height,
          paddingHorizontal,
          borderRadius: theme.radius.md,
          columnGap: theme.spacing.sm,
          backgroundColor,
          borderColor,
          // single disabled style; loading keeps full opacity
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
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
        />
      ) : null}
      <AppText variant="body" weight="semibold" style={{ color: textColor }}>
        {title}
      </AppText>
      {iconRight && <View style={styles.icon}>{iconRight}</View>}
    </Pressable>
  );
};

const getButtonColors = (theme: Theme, variant: ButtonVariant) => {
  switch (variant) {
    case "secondary":
      return {
        backgroundColor: theme.colors.surface1,
        borderColor: theme.colors.primary,
        textColor: theme.colors.primary,
      };
    case "ghost": // no border, tinted label only
      return {
        backgroundColor: "transparent",
        borderColor: "transparent",
        textColor: theme.colors.primary,
      };
    case "danger":
      return {
        backgroundColor: theme.colors.error,
        borderColor: theme.colors.error,
        textColor: theme.colors.surface1,
      };
    case "dangerOutline": // destructive but secondary: outlined, not filled
      return {
        backgroundColor: theme.colors.surface1,
        borderColor: theme.colors.error,
        textColor: theme.colors.error,
      };
    case "primary":
    default:
      return {
        backgroundColor: theme.colors.primary,
        borderColor: theme.colors.primary,
        textColor: theme.colors.onPrimary,
      };
  }
};

// Heights: sm 36 (hitSlop to 44), md 44, lg 52.
const getButtonSize = (theme: Theme, size: ButtonSize) => {
  switch (size) {
    case "sm":
      return { height: 36, paddingHorizontal: theme.spacing.md };
    case "lg":
      return { height: 52, paddingHorizontal: theme.spacing.xl };
    case "md":
    default:
      return { height: 44, paddingHorizontal: theme.spacing.lg };
  }
};

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
  },
  icon: {
    marginHorizontal: 2,
  },
});
