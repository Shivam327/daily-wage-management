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

// Thin share bar under a row; width is value relative to the largest row.
const Bar: React.FC<{ ratio: number; tone?: "primary" | "error" }> = ({ ratio, tone = "primary" }) => {
  const { theme } = useAppTheme();
  return (
    <View
      style={{
        height: 4,
        borderRadius: 2,
        marginHorizontal: theme.spacing.lg,
        marginBottom: theme.spacing.sm,
        backgroundColor: theme.colors.surface2,
      }}
    >
      <View
        style={{
          height: 4,
          borderRadius: 2,
          width: `${Math.max(0, Math.min(1, ratio)) * 100}%`,
          backgroundColor: theme.colors[tone],
        }}
      />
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
  // Only tag a month that is the single highest/lowest, not every tied month.
  const maxCount = data.filter((month) => month.value === max).length;
  const minCount = data.filter((month) => month.value === min).length;
  return (
    <>
      <ListItem
        title="Total"
        subtitle={`Average ${format(Math.round(total / data.length))} a month`}
        value={format(total)}
      />
      {[...data].reverse().map((month) => (
        <View key={month.monthKey ?? month.label} style={divider}>
          <ListItem
            title={month.label}
            value={format(month.value)}
            status={
              max === min
                ? undefined
                : month.value === max && maxCount === 1
                  ? { label: "Highest", tone: "success" }
                  : month.value === min && minCount === 1
                    ? { label: "Lowest", tone: "neutral" }
                    : undefined
            }
            statusInline
          />
          <Bar ratio={max > 0 ? month.value / max : 0} />
        </View>
      ))}
    </>
  );
};

// One row per month, newest first: net as the value, income and expenses underneath.
export const IncomeExpenseBlock: React.FC<{
  income: MonthlyValue[];
  expenses: MonthlyValue[];
  /** Optional worker payments; subtracted from the row net when given. */
  wages?: MonthlyValue[];
  format: ValueFormat;
  emptyText: string;
}> = ({ income, expenses, wages, format, emptyText }) => {
  const divider = useDivider();
  if (income.every((m) => m.value === 0) && expenses.every((m) => m.value === 0)) {
    return <NoData text={emptyText} />;
  }
  const top = Math.max(...income.map((m) => m.value), ...expenses.map((m) => m.value));
  return (
    <>
      {income
        .map((m, i) => ({ month: m, spent: expenses[i]?.value ?? 0, wage: wages?.[i]?.value ?? 0 }))
        .reverse()
        .map(({ month, spent, wage }, index) => (
          <View key={month.monthKey ?? month.label} style={index > 0 ? divider : undefined}>
            <ListItem
              title={month.label}
              subtitle={`Income ${format(month.value)} · Expenses ${format(spent)}${wages ? ` · Wages ${format(wage)}` : ""}`}
              value={format(month.value - spent - wage)}
              valueTone={month.value - spent - wage < 0 ? "error" : "primary"}
            />
            <Bar ratio={top > 0 ? month.value / top : 0} />
            <Bar ratio={top > 0 ? spent / top : 0} tone="error" />
          </View>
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
  const top = Math.max(...sorted.map((item) => item.value));
  return (
    <>
      {sorted.map((item, index) => (
        <View key={`${item.label}-${index}`} style={index > 0 ? divider : undefined}>
          <ListItem
            title={item.label}
            subtitle={
              showShare && total > 0
                ? `${Math.round((item.value / total) * 100)}% of total`
                : undefined
            }
            value={format(item.value)}
            valueTone={item.value < 0 ? "error" : "primary"}
          />
          {showShare && top > 0 ? <Bar ratio={item.value / top} /> : null}
        </View>
      ))}
    </>
  );
};

const styles = StyleSheet.create({
  card: { padding: 0, overflow: "hidden" },
});
