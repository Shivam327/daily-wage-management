import React from "react";
import { StyleSheet, View } from "react-native";
import { useAppTheme } from "@/theme/ThemeProvider";
import { AppText } from "@/components/ui/AppText";

type BaseStatus = "pending" | "partial" | "received";
export type StatusKind = BaseStatus | "overspent";

type Props = {
  status: StatusKind;
};

export const AppStatusPill: React.FC<Props> = ({ status }) => {
  const { theme } = useAppTheme();

  const getStatusColors = () => {
    switch (status) {
      case "received":
        return {
          backgroundColor: theme.colors.success,
          textColor: "#ffffff",
        };
      case "partial":
        return {
          backgroundColor: theme.colors.warning,
          textColor: "#ffffff",
        };
      case "overspent":
        return {
          backgroundColor: theme.colors.error,
          textColor: "#ffffff",
        };
      case "pending":
      default:
        return {
          backgroundColor: theme.colors.error,
          textColor: "#ffffff",
        };
    }
  };

  const { backgroundColor, textColor } = getStatusColors();

  return (
    <View style={[styles.base, { backgroundColor }]}>
      <AppText
        variant="caption"
        style={[styles.text, { color: textColor }]}
        weight="semibold"
      >
        {status.toUpperCase()}
      </AppText>
    </View>
  );
};

const styles = StyleSheet.create({
  base: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: "flex-start",
  },
  text: {
    fontSize: 10,
  },
});
