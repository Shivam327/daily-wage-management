import { AppCard, AppText, ListItem, SectionHeader } from "@/components";
import type { MonthlyValue, NamedValue } from "@/components";
import { useAppTheme } from "@/theme";
import React from "react";
import { StyleSheet, View } from "react-native";

export type ValueFormat = (value: number) => string;

// Hairline between rows inside a card.
const useDivider = (): object => {
  const { theme } = useAppTheme();
  return {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.border,
  };
};

// Every block says which period it covers, in plain words.
export const InsightSection: React.FC<{
  title: string;
  period: string;
  children: React.ReactNode;
}> = ({ title, period, children }) => {
  const { theme } = useAppTheme();
  return (
    <View style={{ marginTop: theme.spacing.lg }}>
      <SectionHeader title={title} />
      <AppText
        variant="caption"
        tone="secondary"
        style={{ marginBottom: theme.spacing.sm }}
      >
        {period}
      </AppText>
      <AppCard style={styles.card}>{children}</AppCard>
    </View>
  );
};

const NoData: React.FC<{ text: string }> = ({ text }) => {
  const { theme } = useAppTheme();
  return (
    <AppText
      variant="body"
      tone="secondary"
      style={{ padding: theme.spacing.lg }}
    >
      {text}
    </AppText>
  );
};

// One row per month, newest first. Highest/lowest tags only when months actually differ.
export const MonthlyBlock: React.FC<{
  data: MonthlyValue[];
  format: ValueFormat;
  emptyText: string;
}> = ({ data, format, emptyText }) => {
  const divider = useDivider();
  const total = data.reduce((sum, month) => sum + month.value, 0);
  if (total === 0) {
    return <NoData text={emptyText} />;
  }
  const max = Math.max(...data.map((month) => month.value));
  const min = Math.min(...data.map((month) => month.value));
  return (
    <>
      <ListItem
        title="Total"
        subtitle={`Average ${format(Math.round(total / data.length))} a month`}
        value={format(total)}
      />
      {[...data].reverse().map((month) => (
        <ListItem
          style={divider}
          key={month.monthKey ?? month.label}
          title={month.label}
          value={format(month.value)}
          status={
            max === min
              ? undefined
              : month.value === max
                ? { label: "Highest", tone: "success" }
                : month.value === min
                  ? { label: "Lowest", tone: "neutral" }
                  : undefined
          }
          statusInline
        />
      ))}
    </>
  );
};

export const RankedBlock: React.FC<{
  data: NamedValue[];
  format: ValueFormat;
  emptyText: string;
  maxItems?: number;
  showShare?: boolean;
}> = ({ data, format, emptyText, maxItems = 5, showShare = true }) => {
  const divider = useDivider();
  if (data.length === 0) {
    return <NoData text={emptyText} />;
  }
  // Share lists rank by value; plain breakdowns keep their given order.
  const sorted = (showShare ? [...data].sort((a, b) => b.value - a.value) : data).slice(0, maxItems);
  const total = sorted.reduce((sum, item) => sum + item.value, 0);
  return (
    <>
      {sorted.map((item, index) => (
        <ListItem
          key={`${item.label}-${index}`}
          style={index > 0 ? divider : undefined}
          title={item.label}
          subtitle={
            showShare && total > 0
              ? `${Math.round((item.value / total) * 100)}% of total`
              : undefined
          }
          value={format(item.value)}
          valueTone={item.value < 0 ? "error" : "primary"}
        />
      ))}
    </>
  );
};

const styles = StyleSheet.create({
  card: { padding: 0, overflow: "hidden" },
});
