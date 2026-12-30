import { StyleSheet } from "react-native";
import { Theme } from "./theme";

// Content height of the bottom tab bar (the safe-area bottom inset is added on top). Single source of truth.
export const TAB_BAR_HEIGHT = 56;

export const createLayout = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
    },
    rowBetween: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    stack: {
      flexDirection: "column",
    },
    gap: {
      gap: theme.spacing.sm,
    },
    screenPadding: {
      padding: 16,
    },
    cardPadding: {
      padding: 16,
    },
    mtSm: {
      marginTop: theme.spacing.sm,
    },
    mtMd: {
      marginTop: theme.spacing.md,
    },
    mtLg: {
      marginTop: theme.spacing.lg,
    },
  });
