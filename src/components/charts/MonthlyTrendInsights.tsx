import React from "react";
import { View, StyleSheet } from "react-native";
import { useAppTheme } from "@/theme/ThemeProvider";
import { AppText } from "@/components/ui/AppText";
import { AppInsetDivider } from "@/components/layout/AppDivider";
import { spacing } from "@/utils/theme";
import type { MonthlyValue } from "./types";

interface MonthlyTrendInsightsProps {
  data: MonthlyValue[];
}

export const MonthlyTrendInsights: React.FC<MonthlyTrendInsightsProps> = ({
  data,
}) => {
  const { theme } = useAppTheme();

  if (!data.length) {
    return (
      <AppText variant="caption" style={{ color: theme.colors.textSecondary }}>
        No data yet
      </AppText>
    );
  }

  const total = data.reduce((sum, d) => sum + d.value, 0);
  const average = total / data.length;
  const maxMonth = data.reduce(
    (max, d) => (d.value > max.value ? d : max),
    data[0]
  );
  const minMonth = data.reduce(
    (min, d) => (d.value < min.value ? d : min),
    data[0]
  );
  const recentMonths = data.slice(-3).reverse();

  return (
    <View style={styles.container}>
      <View style={styles.summaryRow}>
        <View style={styles.summaryItem}>
          <AppText variant="caption" style={styles.summaryLabel}>
            Total
          </AppText>
          <AppText variant="body" style={styles.summaryValue}>
            {total.toFixed(0)}
          </AppText>
        </View>
        <View style={styles.summaryItem}>
          <AppText variant="caption" style={styles.summaryLabel}>
            Average
          </AppText>
          <AppText variant="body" style={styles.summaryValue}>
            {average.toFixed(0)}
          </AppText>
        </View>
      </View>

      <AppInsetDivider inset={spacing.md} />

      <View style={styles.highlightRow}>
        <View style={styles.highlightItem}>
          <AppText variant="caption" style={styles.highlightLabel}>
            Highest month
          </AppText>
          <AppText variant="body" style={styles.highlightValue}>
            {maxMonth.label}
          </AppText>
          <AppText variant="caption" style={styles.highlightAmount}>
            {maxMonth.value.toFixed(0)}
          </AppText>
        </View>
        <View style={styles.highlightItem}>
          <AppText variant="caption" style={styles.highlightLabel}>
            Lowest month
          </AppText>
          <AppText variant="body" style={styles.highlightValue}>
            {minMonth.label}
          </AppText>
          <AppText variant="caption" style={styles.highlightAmount}>
            {minMonth.value.toFixed(0)}
          </AppText>
        </View>
      </View>

      {recentMonths.length > 0 && (
        <>
          <AppInsetDivider inset={spacing.md} />
          <View style={styles.recentSection}>
            <AppText variant="caption" style={styles.sectionTitle}>
              Recent months
            </AppText>
            {recentMonths.map((month, index) => (
              <View key={index} style={styles.monthRow}>
                <AppText variant="body" style={styles.monthLabel}>
                  {month.label}
                </AppText>
                <AppText variant="body" style={styles.monthValue}>
                  {month.value.toFixed(0)}
                </AppText>
              </View>
            ))}
          </View>
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: spacing.sm,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginBottom: spacing.sm,
  },
  summaryItem: {
    alignItems: "center",
  },
  summaryLabel: {
    marginBottom: spacing.xs,
    opacity: 0.7,
  },
  summaryValue: {
    fontWeight: "600",
    fontSize: 20,
  },
  highlightRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: spacing.sm,
  },
  highlightItem: {
    flex: 1,
  },
  highlightLabel: {
    marginBottom: spacing.xs,
    opacity: 0.7,
  },
  highlightValue: {
    fontWeight: "600",
    marginBottom: 2,
  },
  highlightAmount: {
    fontWeight: "500",
  },
  recentSection: {
    marginTop: spacing.sm,
  },
  sectionTitle: {
    marginBottom: spacing.sm,
    fontWeight: "600",
    opacity: 0.8,
  },
  monthRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.xs,
  },
  monthLabel: {
    flex: 1,
  },
  monthValue: {
    fontWeight: "600",
  },
});
