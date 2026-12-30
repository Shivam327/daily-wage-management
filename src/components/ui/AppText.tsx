import React from "react";
import { StyleSheet, Text, TextProps, TextStyle } from "react-native";
import { useAppTheme } from "@/theme/ThemeProvider";

export type TextVariant = "title" | "subtitle" | "body" | "caption";
export type TextTone =
  | "primary"
  | "secondary"
  | "muted"
  | "success"
  | "warning"
  | "error"
  | "link";

export type AppTextProps = TextProps & {
  variant?: TextVariant;
  tone?: TextTone;
  weight?: "regular" | "semibold" | "bold";
  color?: string; // explicit override if needed
};

export const AppText: React.FC<AppTextProps> = ({
  variant = "body",
  tone = "primary",
  weight = "regular",
  style,
  color,
  ...rest
}) => {
  const { theme } = useAppTheme();

  let variantStyle: TextStyle = {};
  switch (variant) {
    case "title":
      variantStyle = {
        fontSize: theme.typography.title,
      };
      break;
    case "subtitle":
      variantStyle = {
        fontSize: theme.typography.subtitle,
      };
      break;
    case "caption":
      variantStyle = {
        fontSize: theme.typography.caption,
      };
      break;
    case "body":
    default:
      variantStyle = {
        fontSize: theme.typography.body,
      };
      break;
  }

  let toneColor: string;
  switch (tone) {
    case "secondary":
    case "muted":
      toneColor = theme.colors.textSecondary;
      break;
    case "success":
      toneColor = theme.colors.success;
      break;
    case "warning":
      toneColor = theme.colors.warning;
      break;
    case "error":
      toneColor = theme.colors.error;
      break;
    case "link":
      toneColor = theme.colors.primary;
      break;
    case "primary":
    default:
      toneColor = theme.colors.textPrimary;
      break;
  }

  let fontWeight: TextStyle["fontWeight"];
  switch (weight) {
    case "semibold":
      fontWeight = "600";
      break;
    case "bold":
      fontWeight = "700";
      break;
    case "regular":
    default:
      fontWeight = "400";
      break;
  }

  const baseStyle: TextStyle = {
    ...styles.base,
    ...variantStyle,
    color: color ?? toneColor,
    fontWeight,
  };

  return <Text style={[baseStyle, style]} {...rest} />;
};

const styles = StyleSheet.create({
  base: {
    includeFontPadding: false,
  },
});
