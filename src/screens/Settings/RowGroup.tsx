import { AppIcon, type AppIconName, AppText, SectionHeader } from "@/components";
import { useAppTheme } from "@/theme";
import type { ToneName } from "@/theme/theme";
import React from "react";
import { StyleSheet, View } from "react-native";

// Titled card of ListItem rows with hairline dividers; shared by More and Settings.
export const RowGroup: React.FC<{
  title: string;
  note?: string;
  children: React.ReactNode;
}> = ({ title, note, children }) => {
  const { theme } = useAppTheme();
  const rows = React.Children.toArray(children);
  return (
    <View style={{ marginTop: theme.spacing.lg }}>
      <SectionHeader title={title} />
      <View
        style={[
          styles.card,
          {
            borderRadius: theme.radius.lg,
            backgroundColor: theme.colors.surface1,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: theme.colors.border,
          },
          theme.elevation.sm,
        ]}
      >
        {rows.map((row, i) => (
          <View
            key={i}
            style={
              i > 0
                ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.colors.border }
                : undefined
            }
          >
            {row}
          </View>
        ))}
      </View>
      {note ? (
        <AppText
          variant="caption"
          tone="secondary"
          style={{ marginTop: theme.spacing.sm }}
        >
          {note}
        </AppText>
      ) : null}
    </View>
  );
};

export const RowIcon: React.FC<{ name: AppIconName; tone?: ToneName }> = ({ name, tone = "primary" }) => {
  const { theme } = useAppTheme();
  return (
    <View
      style={[styles.icon, { backgroundColor: theme.tones[tone].bg }]}
    >
      <AppIcon name={name} size={20} color={theme.tones[tone].fg} />
    </View>
  );
};

const styles = StyleSheet.create({
  card: { overflow: "hidden" },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
});
