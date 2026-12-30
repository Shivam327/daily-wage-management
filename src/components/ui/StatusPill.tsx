import React from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/ThemeProvider";
import type { ToneName } from "@/theme/theme";

export interface StatusPillProps {
  label: string;
  tone?: ToneName;
  dot?: boolean;
  style?: StyleProp<ViewStyle>;
}

// Non-interactive status badge.
export const StatusPill: React.FC<StatusPillProps> = ({
  label,
  tone = "neutral",
  dot = false,
  style,
}) => {
  const { theme } = useAppTheme();
  const t = theme.tones[tone];
  return (
    <View
      style={[
        styles.base,
        {
          backgroundColor: t.bg,
          borderColor: t.border,
          borderRadius: theme.radius.pill,
          paddingHorizontal: theme.spacing.sm,
        },
        style,
      ]}
    >
      {dot ? (
        <View
          style={[
            styles.dot,
            { backgroundColor: t.fg, marginRight: theme.spacing.xs },
          ]}
        />
      ) : null}
      <AppText
        variant="caption"
        weight="semibold"
        style={{ color: t.fg }}
        numberOfLines={1}
      >
        {label}
      </AppText>
    </View>
  );
};

const styles = StyleSheet.create({
  base: {
    height: 24,
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    borderWidth: 1,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
