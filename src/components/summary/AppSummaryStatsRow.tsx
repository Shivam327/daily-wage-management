import React from "react";
import { View, StyleSheet, ViewStyle } from "react-native";
import { AppCard } from "@/components/layout/AppCard";
import { AppText, TextVariant } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/ThemeProvider";

export interface SummaryStatItem {
  label: string;
  value: string | number;
}

interface AppSummaryStatsRowProps {
  items: SummaryStatItem[];
  valueVariant?: TextVariant;
  style?: ViewStyle;
}

export const AppSummaryStatsRow: React.FC<AppSummaryStatsRowProps> = ({
  items,
  valueVariant = "body",
  style,
}) => {
  const { theme } = useAppTheme();

  return (
    <View style={[styles.row, style]}>
      {items.map((item, index) => (
        <AppCard
          key={item.label}
          style={[
            styles.card,
            {
              marginRight: index < items.length - 1 ? theme.spacing.sm : 0,
            },
          ]}
        >
          <AppText variant="caption" tone="secondary">
            {item.label}
          </AppText>
          <AppText variant={valueVariant} tone="primary" weight="semibold">
            {item.value}
          </AppText>
        </AppCard>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    marginBottom: 16,
  },
  card: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
