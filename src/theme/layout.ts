import { StyleSheet } from "react-native";
import { Theme } from "./theme";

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
