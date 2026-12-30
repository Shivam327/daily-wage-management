import {
  AppButton,
  AppCard,
  AppContentContainer,
  AppIcon,
  AppScreen,
  AppText,
  ErrorState,
  ListItem,
  PeriodPicker,
  ScreenHeader,
  SectionHeader,
  showError,
  Skeleton,
  SkeletonCard,
  StatusPill,
  SummaryCard,
} from "@/components";
import { ROOT_TAB_ROUTES } from "@/constants/routes";
import type { Site, SiteExpense, SiteIncome, WorkerPayment } from "@/models";
import {
  AttendanceRepository,
  SiteExpenseRepository,
  SiteIncomeRepository,
  SiteRepository,
  WorkerPaymentRepository,
  WorkerRepository,
} from "@/repositories";
import { useAppTheme } from "@/theme/ThemeProvider";
import { getCurrentMonth } from "@/utils/date";
import { formatDateLong, formatMoney } from "@/utils/formatters";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { format } from "date-fns";
import React from "react";
import { RefreshControl, View } from "react-native";

interface DashboardSummary {
  totalIncome: number;
  totalExpenses: number;
  totalWorkerPayments: number;
  activeSites: number;
  /** Sum over workers of max(earned - paid, 0) for the selected month. */
  owed: number;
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
  const navigation = useNavigation<any>();
  const [hasError, setHasError] = React.useState<boolean>(false);
  const [summary, setSummary] = React.useState<DashboardSummary>({
    totalIncome: 0,
    totalExpenses: 0,
    totalWorkerPayments: 0,
    activeSites: 0,
    owed: 0,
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
      const [sites, incomes, expenses, workerPayments, dailySummary, activeWorkers, workerStats] =
        await Promise.all([
          SiteRepository.list(),
          SiteIncomeRepository.listByMonth(selectedMonth),
          SiteExpenseRepository.listByMonth(selectedMonth),
          WorkerPaymentRepository.listByMonth(selectedMonth),
          AttendanceRepository.getDailySummary(today),
          WorkerRepository.list({ status: "active" }),
          AttendanceRepository.getWorkerMonthlyStats(selectedMonth),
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
      const paidByWorker = new Map<string, number>();
      workerPayments.forEach((p: WorkerPayment) =>
        paidByWorker.set(p.workerId, (paidByWorker.get(p.workerId) ?? 0) + p.amount),
      );
      const owed = workerStats.reduce(
        (sum, w) => sum + Math.max(w.totalEarned - (paidByWorker.get(w.workerId) ?? 0), 0),
        0,
      );
      setSummary({
        totalIncome,
        totalExpenses,
        totalWorkerPayments,
        activeSites: activeSites.length,
        owed,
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
        absent: Math.max(0, activeWorkers.length - dailySummary.present),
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

  useFocusEffect(
    React.useCallback(() => {
      setHasError(false);
      loadDashboardData().catch((error) => {
        console.error("Failed to refresh dashboard", error);
        setHasError(true);
        showError("Could not refresh dashboard.");
      });
    }, [loadDashboardData]),
  );

  const netAmount =
    summary.totalIncome - summary.totalExpenses - summary.totalWorkerPayments;
  const todayIso = format(new Date(), "yyyy-MM-dd");
  const { present, absent } = todayAttendance;
  const goAttendance = () => navigation.navigate(ROOT_TAB_ROUTES.attendance);
  const header = (
    <ScreenHeader
      title="Home"
      subtitle={formatDateLong(todayIso)}
      actions={[
        {
          icon: "insights",
          accessibilityLabel: "Insights",
          onPress: () =>
            navigation.navigate(ROOT_TAB_ROUTES.moreStack, { screen: "Insights" }),
        },
      ]}
    />
  );
  const gap = { marginTop: theme.spacing.lg };

  if (isLoading || hasError) {
    return (
      <AppScreen>
        {header}
        <AppContentContainer>
          {hasError ? (
            <ErrorState
              message="Could not load your dashboard."
              onRetry={() => {
                setHasError(false);
                setIsLoading(true);
                loadDashboardData().catch((error) => {
                  console.error(error);
                  setHasError(true);
                });
              }}
            />
          ) : (
            <View style={{ rowGap: theme.spacing.md }}>
              <Skeleton width="60%" height={44} />
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </View>
          )}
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
      {header}
      <AppContentContainer>
        <PeriodPicker mode="month" month={selectedMonth} onChange={setSelectedMonth} />
        <SummaryCard
          variant="hero"
          label="Net this month"
          value={formatMoney(netAmount)}
          tone={netAmount >= 0 ? "success" : "error"}
          stats={[
            { label: "Income", value: formatMoney(summary.totalIncome) },
            { label: "Expenses", value: formatMoney(summary.totalExpenses) },
            { label: "Labor paid", value: formatMoney(summary.totalWorkerPayments) },
          ]}
          style={{ marginTop: theme.spacing.sm }}
        />
        {netAmount < 0 ? (
          <StatusPill label="Loss this month" tone="error" style={{ marginTop: theme.spacing.sm, alignSelf: "flex-start" }} />
        ) : null}

        <SectionHeader title="Today" style={gap} />
        <AppCard style={{ rowGap: theme.spacing.md }}>
          {present === 0 ? (
            <AppText variant="title" weight="semibold">
              Not marked yet
            </AppText>
          ) : (
            <View style={{ rowGap: theme.spacing.xs }}>
              <AppText variant="title" weight="semibold" tone="success">
                {present} present
              </AppText>
              {absent > 0 ? (
                <AppText variant="body" tone="secondary">
                  {absent} not marked / absent
                </AppText>
              ) : null}
            </View>
          )}
          <AppButton
            title="Mark attendance"
            size="lg"
            fullWidth
            onPress={goAttendance}
            iconLeft={<AppIcon name="attendance" size={20} color={theme.colors.onPrimary} />}
          />
        </AppCard>

        {summary.owed > 0 ? (
          <>
            <SectionHeader title="Owed to workers" style={gap} />
            <AppCard
              style={{
                backgroundColor: theme.tones.warning.bg,
                borderColor: theme.tones.warning.border,
              }}
            >
              <AppText variant="display" weight="semibold" style={{ color: theme.tones.warning.fg }}>
                {formatMoney(summary.owed)}
              </AppText>
              <AppText variant="caption" style={{ color: theme.tones.warning.fg }}>
                Earned minus paid, this month
              </AppText>
            </AppCard>
          </>
        ) : null}

        <AppText variant="body" tone="secondary" style={gap}>
          {summary.activeSites} active {summary.activeSites === 1 ? "site" : "sites"}
        </AppText>

        <SectionHeader title="Highlights" style={{ marginTop: theme.spacing.sm }} />
        <AppCard style={{ paddingHorizontal: 0, paddingVertical: theme.spacing.xs, overflow: "hidden" }}>
          <ListItem
            title="Top income site"
            subtitle={highlights.topIncomeSiteName}
            value={formatMoney(highlights.topIncomeAmount)}
            valueTone="success"
          />
          <ListItem
            title="Top expense site"
            subtitle={highlights.topExpenseSiteName}
            value={formatMoney(highlights.topExpenseAmount)}
            valueTone="error"
          />
          <ListItem
            title="Latest worker payment"
            subtitle={
              highlights.latestPaymentDate
                ? formatDateLong(highlights.latestPaymentDate)
                : "No payment this month"
            }
            value={highlights.latestPaymentDate ? formatMoney(highlights.latestPaymentAmount) : undefined}
            valueTone="warning"
          />
        </AppCard>
      </AppContentContainer>
    </AppScreen>
  );
};
