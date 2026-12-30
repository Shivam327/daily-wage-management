import {
  AppContentContainer,
  AppHeader,
  AppIcon,
  AppInsetDivider,
  AppScreen,
  AppSectionCard,
  AppText,
  MonthSelector,
  showError,
  StatTile,
} from "@/components";
import type { Site, SiteExpense, SiteIncome, WorkerPayment } from "@/models";
import {
  AttendanceRepository,
  SiteExpenseRepository,
  SiteIncomeRepository,
  SiteRepository,
  WorkerPaymentRepository,
} from "@/repositories";
import { useAppTheme } from "@/theme/ThemeProvider";
import { formatDisplayDate, getCurrentMonth } from "@/utils/date";
import { useFocusEffect } from "@react-navigation/native";
import { format } from "date-fns";
import React from "react";
import {
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";

interface DashboardSummary {
  totalIncome: number;
  totalExpenses: number;
  totalWorkerPayments: number;
  activeSites: number;
}

interface DashboardHighlights {
  topIncomeSiteName: string;
  topIncomeAmount: number;
  topExpenseSiteName: string;
  topExpenseAmount: number;
  latestPaymentAmount: number;
  latestPaymentDate: string;
}

export const HomeScreen: React.FC = () => {
  const { theme } = useAppTheme();
  const [summary, setSummary] = React.useState<DashboardSummary>({
    totalIncome: 0,
    totalExpenses: 0,
    totalWorkerPayments: 0,
    activeSites: 0,
  });
  const [highlights, setHighlights] = React.useState<DashboardHighlights>({
    topIncomeSiteName: "-",
    topIncomeAmount: 0,
    topExpenseSiteName: "-",
    topExpenseAmount: 0,
    latestPaymentAmount: 0,
    latestPaymentDate: "",
  });
  const [todayAttendance, setTodayAttendance] = React.useState({
    present: 0,
    absent: 0,
  });
  const [selectedMonth, setSelectedMonth] =
    React.useState<string>(getCurrentMonth());
  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = React.useState<boolean>(false);

  const loadDashboardData = React.useCallback(async (): Promise<void> => {
    try {
      const today = format(new Date(), "yyyy-MM-dd");
      const [sites, incomes, expenses, workerPayments, dailySummary] =
        await Promise.all([
          SiteRepository.list(),
          SiteIncomeRepository.listByMonth(selectedMonth),
          SiteExpenseRepository.listByMonth(selectedMonth),
          WorkerPaymentRepository.listByMonth(selectedMonth),
          AttendanceRepository.getDailySummary(today),
        ]);
      const activeSites = sites.filter(
        (site: Site) => site.status === "active",
      );
      const totalIncome = incomes.reduce(
        (sum: number, row: SiteIncome) => sum + row.amount,
        0,
      );
      const totalExpenses = expenses.reduce(
        (sum: number, row: SiteExpense) => sum + row.amount,
        0,
      );
      const totalWorkerPayments = workerPayments.reduce(
        (sum: number, row: WorkerPayment) => sum + row.amount,
        0,
      );
      const siteNameById = new Map<string, string>(
        sites.map((site: Site) => [site.id, site.name]),
      );
      const incomeBySite = incomes.reduce(
        (acc: Record<string, number>, row: SiteIncome) => {
          acc[row.siteId] = (acc[row.siteId] ?? 0) + row.amount;
          return acc;
        },
        {},
      );
      const expenseBySite = expenses.reduce(
        (acc: Record<string, number>, row: SiteExpense) => {
          acc[row.siteId] = (acc[row.siteId] ?? 0) + row.amount;
          return acc;
        },
        {},
      );
      const [topIncomeSiteId = "", topIncomeAmount = 0] = Object.entries(
        incomeBySite,
      ).sort((a, b) => b[1] - a[1])[0] ?? ["", 0];
      const [topExpenseSiteId = "", topExpenseAmount = 0] = Object.entries(
        expenseBySite,
      ).sort((a, b) => b[1] - a[1])[0] ?? ["", 0];
      const latestPayment = [...workerPayments].sort((a, b) =>
        b.date.localeCompare(a.date),
      )[0];
      setSummary({
        totalIncome,
        totalExpenses,
        totalWorkerPayments,
        activeSites: activeSites.length,
      });
      setHighlights({
        topIncomeSiteName: siteNameById.get(topIncomeSiteId) ?? "-",
        topIncomeAmount,
        topExpenseSiteName: siteNameById.get(topExpenseSiteId) ?? "-",
        topExpenseAmount,
        latestPaymentAmount: latestPayment?.amount ?? 0,
        latestPaymentDate: latestPayment?.date ?? "",
      });
      setTodayAttendance({
        present: dailySummary.present,
        absent: dailySummary.absent,
      });
    } finally {
      setIsLoading(false);
    }
  }, [selectedMonth]);
  const handleRefresh = React.useCallback(async (): Promise<void> => {
    setIsRefreshing(true);
    try {
      await loadDashboardData();
    } finally {
      setIsRefreshing(false);
    }
  }, [loadDashboardData]);

  React.useEffect(() => {
    loadDashboardData().catch((error) => {
      console.error("Failed to load dashboard", error);
      showError("Could not load dashboard.");
    });
  }, [loadDashboardData]);
  useFocusEffect(
    React.useCallback(() => {
      loadDashboardData().catch((error) => {
        console.error("Failed to refresh dashboard", error);
        showError("Could not refresh dashboard.");
      });
    }, [loadDashboardData]),
  );

  const netAmount =
    summary.totalIncome - summary.totalExpenses - summary.totalWorkerPayments;
  const hour: number = new Date().getHours();
  const greetingText: string =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const todayLabel: string = formatDisplayDate(
    format(new Date(), "yyyy-MM-dd"),
  );
  if (isLoading) {
    return (
      <AppScreen>
        <AppContentContainer>
          <AppHeader title="Dashboard" subtitle={todayLabel} />
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
          </View>
        </AppContentContainer>
      </AppScreen>
    );
  }

  return (
    <AppScreen
      scroll
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={() => {
            handleRefresh().catch((error) => {
              console.error(error);
              showError("Could not refresh dashboard.");
            });
          }}
          tintColor={theme.colors.primary}
        />
      }
    >
      <AppContentContainer>
        <AppHeader title="Dashboard" subtitle={todayLabel} />
        <AppSectionCard>
          <AppText variant="subtitle" weight="semibold">
            {greetingText}
          </AppText>
          <AppText
            variant="caption"
            tone="secondary"
            style={styles.sectionHint}
          >
            Here is your business snapshot for today.
          </AppText>
        </AppSectionCard>
        <AppSectionCard title="Today attendance">
          <View style={styles.tileGrid}>
            <StatTile
              label="Present"
              value={String(todayAttendance.present)}
              icon="attendance"
              tint={theme.colors.success}
              style={styles.halfTile}
            />
            <StatTile
              label="Absent"
              value={String(todayAttendance.absent)}
              icon="workers"
              tint={theme.colors.error}
              style={styles.halfTile}
            />
          </View>
        </AppSectionCard>
        <AppSectionCard title="Monthly financials">
          <MonthSelector month={selectedMonth} onChange={setSelectedMonth} />
          <View style={styles.tileGrid}>
            <StatTile
              label="Income"
              value={`Rs ${summary.totalIncome}`}
              icon="money"
              tint={theme.colors.success}
              style={styles.halfTile}
            />
            <StatTile
              label="Expenses"
              value={`Rs ${summary.totalExpenses}`}
              icon="money"
              tint={theme.colors.error}
              style={styles.halfTile}
            />
            <StatTile
              label="Labor paid"
              value={`Rs ${summary.totalWorkerPayments}`}
              icon="workers"
              tint={theme.colors.warning}
              style={styles.halfTile}
            />
            <StatTile
              label="Net"
              value={`Rs ${netAmount}`}
              icon="insights"
              tint={netAmount >= 0 ? theme.colors.primary : theme.colors.error}
              style={styles.halfTile}
            />
          </View>
          <View style={styles.singleTile}>
            <StatTile
              label="Active sites"
              value={String(summary.activeSites)}
              icon="sites"
            />
          </View>
        </AppSectionCard>
        <AppSectionCard title="Monthly highlights">
          <View style={styles.highlightItem}>
            <View style={styles.highlightItemLeft}>
              <View
                style={[
                  styles.highlightIconWrap,
                  { backgroundColor: `${theme.colors.success}1A` },
                ]}
              >
                <AppIcon name="money" size={16} color={theme.colors.success} />
              </View>
              <View style={styles.highlightMeta}>
                <AppText variant="caption" tone="secondary">
                  Top income site
                </AppText>
                <AppText variant="body" weight="semibold">
                  {highlights.topIncomeSiteName}
                </AppText>
              </View>
            </View>
            <View
              style={[
                styles.highlightValuePill,
                {
                  borderColor: `${theme.colors.success}55`,
                  backgroundColor: `${theme.colors.success}14`,
                },
              ]}
            >
              <AppText
                variant="caption"
                weight="semibold"
                style={{ color: theme.colors.success }}
              >
                Rs {highlights.topIncomeAmount}
              </AppText>
            </View>
          </View>
          <AppInsetDivider inset={0} />
          <View style={styles.highlightItem}>
            <View style={styles.highlightItemLeft}>
              <View
                style={[
                  styles.highlightIconWrap,
                  { backgroundColor: `${theme.colors.error}1A` },
                ]}
              >
                <AppIcon name="money" size={16} color={theme.colors.error} />
              </View>
              <View style={styles.highlightMeta}>
                <AppText variant="caption" tone="secondary">
                  Top expense site
                </AppText>
                <AppText variant="body" weight="semibold">
                  {highlights.topExpenseSiteName}
                </AppText>
              </View>
            </View>
            <View
              style={[
                styles.highlightValuePill,
                {
                  borderColor: `${theme.colors.error}55`,
                  backgroundColor: `${theme.colors.error}14`,
                },
              ]}
            >
              <AppText
                variant="caption"
                weight="semibold"
                style={{ color: theme.colors.error }}
              >
                Rs {highlights.topExpenseAmount}
              </AppText>
            </View>
          </View>
          <AppInsetDivider inset={0} />
          <View style={styles.highlightItem}>
            <View style={styles.highlightItemLeft}>
              <View
                style={[
                  styles.highlightIconWrap,
                  { backgroundColor: `${theme.colors.warning}1A` },
                ]}
              >
                <AppIcon
                  name="workers"
                  size={16}
                  color={theme.colors.warning}
                />
              </View>
              <View style={styles.highlightMeta}>
                <AppText variant="caption" tone="secondary">
                  Latest worker payment
                </AppText>
                <AppText variant="body" weight="semibold">
                  {highlights.latestPaymentDate
                    ? formatDisplayDate(highlights.latestPaymentDate)
                    : "No payment this month"}
                </AppText>
              </View>
            </View>
            <View
              style={[
                styles.highlightValuePill,
                {
                  borderColor: `${theme.colors.warning}55`,
                  backgroundColor: `${theme.colors.warning}14`,
                },
              ]}
            >
              <AppText
                variant="caption"
                weight="semibold"
                style={{ color: theme.colors.warning }}
              >
                {highlights.latestPaymentDate
                  ? `Rs ${highlights.latestPaymentAmount}`
                  : "No amount"}
              </AppText>
            </View>
          </View>
        </AppSectionCard>
      </AppContentContainer>
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  sectionHint: {
    marginTop: 4,
  },
  tileGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  halfTile: {
    width: "48%",
  },
  singleTile: {
    marginTop: 8,
  },
  highlightItem: {
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  highlightItemLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  highlightIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  highlightMeta: {
    flex: 1,
  },
  highlightValuePill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: 5,
    paddingHorizontal: 9,
  },
  loadingWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
