// theme.ts
import { Dimensions, PixelRatio } from "react-native";

export type ThemeName = "light" | "dark";

export interface Theme {
  colors: {
    background: string;
    surface: string;
    cardBackground: string;
    inputBackground: string;
    textPrimary: string;
    textSecondary: string;
    primary: string;
    primaryMuted: string;
    success: string;
    warning: string;
    error: string;
    border: string;
  };
  spacing: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
  };
  radius: {
    sm: number;
    md: number;
    lg: number;
  };
  typography: {
    title: number;
    subtitle: number;
    body: number;
    caption: number;
  };
}

// 1) Responsive font helper
const { width } = Dimensions.get("window");
const guidelineBaseWidth = 375; // iPhone X width as baseline

const scale = (size: number) => (width / guidelineBaseWidth) * size;

// Soft scaling so it does not go crazy on tablets
const moderateScale = (size: number, factor = 0.3) =>
  size + (scale(size) - size) * factor;

// Respect OS font scale
const scaleFont = (size: number) => {
  const fontScale = PixelRatio.getFontScale();
  return Math.round(moderateScale(size, 0.3) * fontScale);
};

// 2) Base spacing and radius stay as dp
const baseSpacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
};

const baseRadius = {
  sm: 6,
  md: 10,
  lg: 16,
};

// 3) Typography scaled for device
const baseType = {
  title: scaleFont(22),
  subtitle: scaleFont(16),
  body: scaleFont(14),
  caption: scaleFont(12),
};

// 4) Light theme (minimal fintech)
export const lightTheme: Theme = {
  colors: {
    background: "#f3f4f6", // slate-100 style
    surface: "#ffffff",
    cardBackground: "#ffffff",
    inputBackground: "#ffffff",
    textPrimary: "#0f172a", // slate-900
    textSecondary: "#6b7280", // slate-500
    primary: "#2563eb", // blue-600
    primaryMuted: "#93c5fd", // blue-300
    success: "#16a34a", // green-600
    warning: "#f97316", // orange-500
    error: "#ef4444", // red-500
    border: "#e5e7eb", // slate-200
  },
  spacing: baseSpacing,
  radius: baseRadius,
  typography: baseType,
};

// 5) Dark theme with better contrast and depth
export const darkTheme: Theme = {
  colors: {
    background: "#020617", // slate-950
    surface: "#020617", // page background
    cardBackground: "#020617", // elevated card (slightly lighter than pure black)
    inputBackground: "#020617",
    textPrimary: "#f9fafb", // near white, good contrast
    textSecondary: "#9ca3af", // slate-400
    primary: "#60a5fa", // blue-400
    primaryMuted: "#1d4ed8", // blue-700 for pressed/outline
    success: "#4ade80", // green-400
    warning: "#fb923c", // orange-400
    error: "#f87171", // red-400
    border: "#1f2937", // slate-800, subtle but visible
  },
  spacing: baseSpacing,
  radius: baseRadius,
  typography: baseType,
};
