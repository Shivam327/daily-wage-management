import React from "react";
import { View, StyleSheet } from "react-native";
import { useAppTheme } from "@/theme/ThemeProvider";
import { AppText } from "@/components/ui/AppText";
import { AppInsetDivider } from "@/components/layout/AppDivider";
import { spacing } from "@/utils/theme";
import type { NamedValue } from "./types";

interface TopListInsightsProps {
  data: NamedValue[];
  maxItems?: number;
  showRanking?: boolean;
}

export const TopListInsights: React.FC<TopListInsightsProps> = ({
  data,
  maxItems = 5,
  showRanking = true,
}) => {
  const { theme } = useAppTheme();

  if (!data.length) {
    return (
      <AppText variant="caption" style={{ color: theme.colors.textSecondary }}>
        No data yet
      </AppText>
    );
  }

  const sorted = [...data].sort((a, b) => b.value - a.value).slice(0, maxItems);
  const total = sorted.reduce((sum, d) => sum + d.value, 0);
  const maxValue = sorted[0]?.value || 0;

  return (
    <View style={styles.container}>
      {sorted.length > 0 && (
        <View style={styles.summaryRow}>
          <AppText variant="caption" style={styles.summaryLabel}>
            Total: {total.toFixed(0)}
          </AppText>
        </View>
      )}

      {sorted.length > 0 && <AppInsetDivider inset={spacing.md} />}

      <View style={styles.list}>
        {sorted.map((item, index) => {
          const percentage = maxValue > 0 ? (item.value / maxValue) * 100 : 0;
          return (
            <View key={index}>
              {index > 0 && <AppInsetDivider inset={spacing.md} />}
              <View style={styles.itemRow}>
                {showRanking && (
                  <View style={styles.rankBadge}>
                    <AppText variant="caption" style={styles.rankText}>
                      #{index + 1}
                    </AppText>
                  </View>
                )}
                <View style={styles.itemContent}>
                  <View style={styles.itemHeader}>
                    <AppText variant="body" style={styles.itemLabel}>
                      {item.label}
                    </AppText>
                    <AppText variant="body" style={styles.itemValue}>
                      {item.value.toFixed(0)}
                    </AppText>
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
  rankBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(0,0,0,0.05)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing.sm,
  },
  rankText: {
    fontWeight: "600",
    fontSize: 12,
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
  itemValue: {
    fontWeight: "600",
    marginLeft: spacing.sm,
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
