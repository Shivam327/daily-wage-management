import React from "react";
import { View, StyleSheet } from "react-native";
import { useAppTheme } from "@/theme/ThemeProvider";
import { AppText } from "@/components/ui/AppText";
import { AppInsetDivider } from "@/components/layout/AppDivider";
import { spacing } from "@/utils/theme";
import type { NamedValue } from "./types";

interface BreakdownInsightsProps {
  data: NamedValue[];
  maxItems?: number;
}

export const BreakdownInsights: React.FC<BreakdownInsightsProps> = ({
  data,
  maxItems = 5,
}) => {
  const { theme } = useAppTheme();

  if (!data.length) {
    return (
      <AppText variant="caption" style={{ color: theme.colors.textSecondary }}>
        No data yet
      </AppText>
    );
  }

  const sorted = [...data].sort((a, b) => b.value - a.value);
  const top = sorted.slice(0, Math.max(1, maxItems - 1));
  const rest = sorted.slice(top.length);
  const otherTotal = rest.reduce((sum, item) => sum + item.value, 0);
  const total = sorted.reduce((sum, item) => sum + item.value, 0);

  const finalData =
    otherTotal > 0 ? [...top, { label: "Other", value: otherTotal }] : top;

  return (
    <View style={styles.container}>
      <View style={styles.summaryRow}>
        <AppText variant="caption" style={styles.summaryLabel}>
          Total: {total.toFixed(0)}
        </AppText>
      </View>

      {finalData.length > 0 && <AppInsetDivider inset={spacing.md} />}

      <View style={styles.list}>
        {finalData.map((item, index) => {
          const percentage = total > 0 ? (item.value / total) * 100 : 0;
          return (
            <View key={index}>
              {index > 0 && <AppInsetDivider inset={spacing.md} />}
              <View style={styles.itemRow}>
                <View style={styles.itemContent}>
                  <View style={styles.itemHeader}>
                    <AppText variant="body" style={styles.itemLabel}>
                      {item.label}
                    </AppText>
                    <View style={styles.itemRight}>
                      <AppText variant="body" style={styles.itemValue}>
                        {item.value.toFixed(0)}
                      </AppText>
                      <AppText variant="caption" style={styles.itemPercentage}>
                        ({percentage.toFixed(1)}%)
                      </AppText>
                    </View>
                  </View>
                  <View style={styles.barContainer}>
                    <View
                      style={[
                        styles.bar,
                        {
                          width: `${percentage}%`,
                          backgroundColor: theme.colors.primaryMuted,
                        },
                      ]}
                    />
                  </View>
                </View>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: spacing.sm,
  },
  summaryRow: {
    marginBottom: spacing.sm,
  },
  summaryLabel: {
    fontWeight: "600",
    opacity: 0.8,
  },
  list: {
    marginTop: spacing.xs,
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  itemContent: {
    flex: 1,
  },
  itemHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.xs,
  },
  itemLabel: {
    flex: 1,
    fontWeight: "500",
  },
  itemRight: {
    alignItems: "flex-end",
    marginLeft: spacing.sm,
  },
  itemValue: {
    fontWeight: "600",
  },
  itemPercentage: {
    opacity: 0.7,
    marginTop: 2,
  },
  barContainer: {
    height: 6,
    backgroundColor: "rgba(0,0,0,0.05)",
    borderRadius: 3,
    overflow: "hidden",
  },
  bar: {
    height: "100%",
    borderRadius: 3,
  },
});

