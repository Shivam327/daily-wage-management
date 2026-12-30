import React from "react";
import { StyleSheet, View } from "react-native";
import { useAppTheme } from "@/theme/ThemeProvider";

export const AppDivider: React.FC = () => {
  const { theme } = useAppTheme();
  return (
    <View
      style={{
        height: StyleSheet.hairlineWidth,
        backgroundColor: theme.colors.border,
      }}
    />
  );
};

export const AppInsetDivider: React.FC<{ inset?: number }> = ({
  inset = 16,
}) => {
  const { theme } = useAppTheme();
  return (
    <View
      style={{
        height: StyleSheet.hairlineWidth,
        backgroundColor: theme.colors.border,
        marginLeft: inset,
      }}
    />
  );
};


