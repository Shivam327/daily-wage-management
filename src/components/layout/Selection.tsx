import React from "react";
import { StyleSheet, View } from "react-native";
import { AppButton, type ButtonVariant } from "@/components/ui/AppButton";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/ThemeProvider";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Bulk select, one look app-wide: a toolbar row above the list + a bottom action bar. Row ticks use SelectTick.

export interface SelectionToolbarProps {
  title: string; // shown when not selecting, e.g. "Lines (5)"
  selecting: boolean;
  count: number; // picked
  onStart: () => void;
  onSelectAll: () => void;
  onDone: () => void;
  hideStart?: boolean; // list empty: nothing to select
}

export const SelectionToolbar: React.FC<SelectionToolbarProps> = ({
  title,
  selecting,
  count,
  onStart,
  onSelectAll,
  onDone,
  hideStart,
}) => (
  <View style={[styles.row, styles.toolbar]}>
    <AppText variant="body" weight="semibold" tone="secondary">
      {selecting ? `${count} selected` : title}
    </AppText>
    {hideStart && !selecting ? null : (
      <View style={styles.row}>
        {selecting ? <AppButton title="All" variant="ghost" size="sm" onPress={onSelectAll} /> : null}
        <AppButton title={selecting ? "Done" : "Select"} variant="ghost" size="sm" onPress={selecting ? onDone : onStart} />
      </View>
    )}
  </View>
);

export interface SelectionAction {
  label: string;
  variant?: ButtonVariant;
  onPress: () => void;
}

// Equal-width buttons; every action needs at least one pick. Put the destructive one first with variant "danger".
export const SelectionBar: React.FC<{ count: number; actions: SelectionAction[] }> = ({ count, actions }) => {
  const { theme } = useAppTheme();
  const { bottom } = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.bar,
        theme.elevation.md,
        {
          backgroundColor: theme.colors.surface1,
          borderTopColor: theme.colors.border,
          paddingHorizontal: theme.spacing.lg,
          paddingTop: theme.spacing.md,
          paddingBottom: theme.spacing.md + bottom,
          columnGap: theme.spacing.sm,
        },
      ]}
    >
      {actions.map((a) => (
        <AppButton
          key={a.label}
          title={a.label}
          variant={a.variant ?? "secondary"}
          size="lg"
          disabled={count === 0}
          onPress={a.onPress}
          style={styles.flex}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  bar: { position: "absolute", left: 0, right: 0, bottom: 0, flexDirection: "row", borderTopWidth: StyleSheet.hairlineWidth },
  flex: { flex: 1 },
  toolbar: { marginBottom: 8 },
});
