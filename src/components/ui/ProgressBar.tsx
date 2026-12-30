import React from "react";
import { StyleSheet, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { formatMoney } from "@/utils/formatters";
import { useAppTheme } from "@/theme/ThemeProvider";

interface ProgressBarProps {
  current: number;
  goal: number;
  label?: string;
  formatValue?: (value: number) => string;
  tint?: string;
  hideValues?: boolean; // hide the value text and percentage line
}

const defaultFormatter = (value: number): string => formatMoney(value);

export const ProgressBar: React.FC<ProgressBarProps> = ({
  current,
  goal,
  label,
  formatValue = defaultFormatter,
  tint,
  hideValues = false,
}) => {
  const { theme } = useAppTheme();
  const safeCurrent: number = Number.isFinite(current) ? Math.max(0, current) : 0;
  const safeGoal: number = Number.isFinite(goal) ? Math.max(0, goal) : 0;
  const progressRatio: number =
    safeGoal > 0 ? Math.min(safeCurrent / safeGoal, 1) : 0;
  const percentage: number = Math.round(progressRatio * 100);
  const fillColor: string = tint ?? theme.colors.primary;
  const textLine: string = `${formatValue(safeCurrent)} / ${formatValue(safeGoal)}`;

  return (
    <View>
      {!!label && (
        <AppText variant="caption" tone="secondary" style={styles.label}>
          {label}
        </AppText>
      )}
      <View
        style={[
          styles.track,
          {
            backgroundColor: theme.colors.surface2,
          },
        ]}
      >
        <View
          style={[
            styles.fill,
            {
              width: `${percentage}%`,
              backgroundColor: fillColor,
            },
          ]}
        />
      </View>
      {!hideValues && (
      <View style={styles.metaRow}>
        <AppText variant="caption" tone="secondary">
          {textLine}
        </AppText>
        <AppText variant="caption" weight="semibold">
          {percentage}%
        </AppText>
      </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  label: {
    marginBottom: 8,
  },
  track: {
    height: 8,
    borderRadius: 999,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: 999,
  },
  metaRow: {
    marginTop: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
});
