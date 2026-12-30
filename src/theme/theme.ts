// theme.ts
import { Dimensions, ViewStyle } from "react-native";

export type ThemeName = "light" | "dark";

export interface Theme {
  colors: {
    surface0: string;
    surface1: string;
    surface2: string;
    primaryDeep: string;
    onPrimary: string;
    textTertiary: string;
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
    xxl: number;
    xxxl: number;
  };
  radius: {
    sm: number;
    md: number;
    lg: number;
    pill: number;
  };
  typography: {
    display: number;
    title: number;
    subtitle: number;
    body: number;
    caption: number;
  };
  fontWeight: { regular: "400"; semibold: "600" };
  tones: Record<ToneName, Tone>;
  elevation: Record<"none" | "sm" | "md" | "lg", ViewStyle>;
}

export type ToneName = "primary" | "success" | "warning" | "error" | "neutral";
export interface Tone {
  bg: string;
  fg: string;
  border: string;
}

// 1) Responsive font helper
const { width } = Dimensions.get("window");
const guidelineBaseWidth = 375; // iPhone X width as baseline

const scale = (size: number) => (width / guidelineBaseWidth) * size;

// Soft scaling so it does not go crazy on tablets
const moderateScale = (size: number, factor = 0.3) =>
  size + (scale(size) - size) * factor;

// RN already applies the OS font scale to <Text>, so do not multiply it here.
const scaleFont = (size: number) => Math.round(moderateScale(size, 0.3));

// 2) Base spacing and radius stay as dp (8-pt grid)
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
};

const baseRadius = { sm: 8, md: 12, lg: 16, pill: 999 };

// 3) Typography: 4 sizes, 2 weights. subtitle (16) is a legacy alias.
const baseType = {
  display: scaleFont(28),
  title: scaleFont(18),
  subtitle: scaleFont(16),
  body: scaleFont(14),
  caption: scaleFont(12),
};

const fontWeight = { regular: "400", semibold: "600" } as const;

// 4) Elevation: tinted shadow in light, border/no shadow in dark
const lightElevation: Theme["elevation"] = {
  none: {},
  sm: { shadowColor: "#0B2A6F", shadowOpacity: 0.06, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
  md: { shadowColor: "#0B2A6F", shadowOpacity: 0.1, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 4 },
  lg: { shadowColor: "#0B2A6F", shadowOpacity: 0.16, shadowRadius: 20, shadowOffset: { width: 0, height: 8 }, elevation: 8 },
};
const darkBorder = { borderWidth: 1, borderColor: "#26324A" };
const darkElevation: Theme["elevation"] = {
  none: {},
  sm: darkBorder,
  md: darkBorder,
  lg: darkBorder,
};

// 5) Light theme. Tone fg on bg contrast >= 4.5:1 (checked, 8.1 to 9.2).
export const lightTheme: Theme = {
  colors: {
    surface0: "#F5F7FB",
    surface1: "#FFFFFF",
    surface2: "#EEF2F9",
    primaryDeep: "#0B2A6F",
    onPrimary: "#FFFFFF",
    textTertiary: "#64748B",
    background: "#F5F7FB",
    surface: "#FFFFFF",
    cardBackground: "#FFFFFF",
    inputBackground: "#EEF2F9",
    textPrimary: "#0F172A",
    textSecondary: "#475569",
    primary: "#1D4ED8",
    primaryMuted: "#93c5fd",
    success: "#15803D",
    warning: "#B45309",
    error: "#B91C1C",
    border: "#D9E0EC",
  },
  spacing,
  radius: baseRadius,
  typography: baseType,
  fontWeight,
  tones: {
    primary: { bg: "#DBEAFE", fg: "#1E3A8A", border: "#93C5FD" },
    success: { bg: "#DCFCE7", fg: "#14532D", border: "#86EFAC" },
    warning: { bg: "#FEF3C7", fg: "#78350F", border: "#FCD34D" },
    error: { bg: "#FEE2E2", fg: "#7F1D1D", border: "#FCA5A5" },
    neutral: { bg: "#EEF2F9", fg: "#334155", border: "#CBD5E1" },
  },
  elevation: lightElevation,
};

// 6) Dark theme: distinct page/card/input surfaces so cards are visible.
// onPrimary is dark here: white on #60A5FA is only 2.5:1.
export const darkTheme: Theme = {
  colors: {
    surface0: "#0B1220",
    surface1: "#121A2B",
    surface2: "#1A2438",
    primaryDeep: "#0B2A6F",
    onPrimary: "#0B1220",
    textTertiary: "#7C8BA3",
    background: "#0B1220",
    surface: "#121A2B",
    cardBackground: "#121A2B",
    inputBackground: "#1A2438",
    textPrimary: "#F1F5F9",
    textSecondary: "#94A3B8",
    primary: "#60A5FA",
    primaryMuted: "#1d4ed8",
    success: "#4ADE80",
    warning: "#FBBF24",
    error: "#F87171",
    border: "#26324A",
  },
  spacing,
  radius: baseRadius,
  typography: baseType,
  fontWeight,
  tones: {
    primary: { bg: "#172554", fg: "#BFDBFE", border: "#1D4ED8" },
    success: { bg: "#052E16", fg: "#BBF7D0", border: "#166534" },
    warning: { bg: "#451A03", fg: "#FDE68A", border: "#92400E" },
    error: { bg: "#450A0A", fg: "#FECACA", border: "#991B1B" },
    neutral: { bg: "#1A2438", fg: "#CBD5E1", border: "#334155" },
  },
  elevation: darkElevation,
};
