import { AppIcon } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/ThemeProvider";
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";

interface Props {
  present: number;
  absent: number;
  /** false -> nothing has been marked, so a count of absent would be misleading */
  marked?: boolean;
  onPress?: (side: "present" | "absent") => void; // makes each column tappable
  accessibilityLabel?: string;
  hint?: string; // shown with a chevron under the stat when onPress is set
}

// Present | Absent as two equal columns with a hairline between. One look everywhere attendance is summarised.
export const PresentAbsentStat: React.FC<Props> = ({ present, absent, marked = true, onPress, accessibilityLabel, hint }) => {
  const { theme } = useAppTheme();
  if (!marked) {
    return (
      <AppText variant="title" weight="semibold" tone="secondary" style={styles.center}>
        Not marked yet
      </AppText>
    );
  }
  const body = (
    <View style={styles.row}>
      <Pressable
        style={styles.col}
        disabled={!onPress}
        onPress={() => onPress?.("present")}
        accessibilityRole={onPress ? "button" : undefined}
        accessibilityLabel={onPress ? `${present} present. ${accessibilityLabel ?? ""}` : undefined}
      >
        <AppText variant="display" weight="semibold" tone={present > 0 ? "success" : "primary"}>
          {present}
        </AppText>
        <AppText variant="caption" tone="secondary">
          Present
        </AppText>
      </Pressable>
      <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />
      <Pressable
        style={styles.col}
        disabled={!onPress}
        onPress={() => onPress?.("absent")}
        accessibilityRole={onPress ? "button" : undefined}
        accessibilityLabel={onPress ? `${absent} absent. ${accessibilityLabel ?? ""}` : undefined}
      >
        <AppText variant="display" weight="semibold" tone={absent > 0 ? "error" : "primary"}>
          {absent}
        </AppText>
        <AppText variant="caption" tone="secondary">
          Absent
        </AppText>
      </Pressable>
    </View>
  );
  if (!onPress) return body;
  return (
    <View>
      {body}
      <Pressable style={styles.hint} onPress={() => onPress("present")} accessibilityRole="button" accessibilityLabel={accessibilityLabel}>
        <AppText variant="caption" weight="semibold" tone="link">
          {hint ?? "See details"}
        </AppText>
        <AppIcon name="forward" size={14} color={theme.colors.primary} />
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center" },
  col: { flex: 1, alignItems: "center" },
  divider: { width: StyleSheet.hairlineWidth, alignSelf: "stretch" },
  center: { textAlign: "center" },
  hint: { flexDirection: "row", alignItems: "center", justifyContent: "center", columnGap: 4, marginTop: 8 },
});
