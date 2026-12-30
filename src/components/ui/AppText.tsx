import React from "react";
import { StyleSheet, Text, TextProps, TextStyle } from "react-native";
import { useAppTheme } from "@/theme/ThemeProvider";

export type TextVariant =
  | "display"
  | "amount"
  | "title"
  | "subtitle"
  | "body"
  | "caption";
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
  weight,
  style,
  color,
  ...rest
}) => {
  const { theme } = useAppTheme();

  let variantStyle: TextStyle = {};
  switch (variant) {
    case "display":
      variantStyle = { fontSize: theme.typography.display };
      break;
    case "amount":
      variantStyle = { fontSize: theme.typography.title };
      break;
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

  // Only 2 weights: legacy "bold" maps to semibold. display/amount default to semibold.
  const semibold =
    weight === "semibold" ||
    weight === "bold" ||
    (weight === undefined && (variant === "display" || variant === "amount"));
  const fontWeight: TextStyle["fontWeight"] = semibold
    ? theme.fontWeight.semibold
    : theme.fontWeight.regular;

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
