import {
  AppScreen,
  SelectField,
  EmptyState,
  ScreenHeader,
  SegmentedControl,
  showError,
  Skeleton,
  SummaryCard,
} from "@/components";
import type {
  Attendance,
  Site,
  SiteExpense,
  SiteIncome,
  Worker,
  WorkerPayment,
} from "@/models";
import {
  AttendanceRepository,
  SiteExpenseRepository,
  SiteIncomeRepository,
  SiteRepository,
  WorkerPaymentRepository,
  WorkerRepository,
} from "@/repositories";
import {
  buildMonthlyExpenseSeries,
  buildMonthlyIncomeSeries,
  buildMonthlyWorkerPaymentSeries,
  buildTopSitesByIncome,
  buildTopWorkersByAttendance,
  buildTopWorkersByPayments,
  buildWorkerAttendanceBreakdown,
} from "@/services";
import { useAppTheme } from "@/theme";
import { useFocusEffect } from "@react-navigation/native";
import { NativeStackScreenProps as StackScreenProps } from "@react-navigation/native-stack";
import { formatMoney } from "@/utils/formatters";
import { addMonthsToMonthString, getCurrentMonth } from "@/utils/date";
import React, { useMemo, useState } from "react";
import { RefreshControl, View } from "react-native";
import {
  InsightSection,
  IncomeExpenseBlock,
  MonthlyBlock,
  RankedBlock,
  type ValueFormat,
} from "./InsightBlocks";

const formatDays: ValueFormat = (value) =>
  `${value} ${value === 1 ? "day" : "days"}`;
const PERIODS = [
  { value: "3", label: "3M" },
  { value: "6", label: "6M" },
  { value: "12", label: "12M" },
  { value: "all", label: "All" },
];
// shortcut: "All" charts show at most the last 24 months, lists cover everything; add paging if that is not enough.
const ALL_CHART_MONTHS = 24;

type MoreStackParamList = {
  MoreHome: undefined;
  Insights: undefined;
  Settings: undefined;
  Export: undefined;
  SiteTypes: undefined;
};

type Props = StackScreenProps<MoreStackParamList, "Insights">;

const inWindow = <T extends { month: string }>(since: string | null, rows: T[]): T[] =>
  since ? rows.filter((r) => r.month >= since) : rows;

type InsightsTab = "overview" | "bySite" | "byWorker";

export const InsightsScreen: React.FC<Props> = ({ navigation }) => {
  const { theme } = useAppTheme();
  const [insightsTab, setInsightsTab] = useState<InsightsTab>("overview");
  const [period, setPeriod] = useState<string>("6");
  const [rawAllIncomes, setAllIncomes] = useState<SiteIncome[]>([]);
  const [rawAllExpenses, setAllExpenses] = useState<SiteExpense[]>([]);
  const [rawAllWorkerPayments, setAllWorkerPayments] = useState<WorkerPayment[]>(
    [],
  );
  const [allSites, setAllSites] = useState<Site[]>([]);
  const [allWorkers, setAllWorkers] = useState<Worker[]>([]);
  const [rawAllAttendanceRows, setAllAttendanceRows] = useState<Attendance[]>([]);
  const [selectedSiteId, setSelectedSiteId] = useState<string | null>(null);
  const [selectedWorkerId, setSelectedWorkerId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  // Every block reads the same window: "All" has no start month, a number keeps that many months up to now.
  const since = period === "all" ? null : addMonthsToMonthString(getCurrentMonth(), 1 - Number(period));
  const loadData = React.useCallback(async (): Promise<void> => {
    try {
      const [
        siteIncome,
        siteExpenses,
        workerPayments,
        sites,
        workers,
        attendanceRows,
      ] = await Promise.all([
        since ? SiteIncomeRepository.listSince(since) : SiteIncomeRepository.listAll(),
        since ? SiteExpenseRepository.listSince(since) : SiteExpenseRepository.listAll(),
        since ? WorkerPaymentRepository.listSince(since) : WorkerPaymentRepository.listAll(),
        SiteRepository.list(),
        WorkerRepository.list(),
        since ? AttendanceRepository.listSince(`${since}-01`) : AttendanceRepository.listAll(),
      ]);
      setAllIncomes(siteIncome);
      setAllExpenses(siteExpenses);
      setAllWorkerPayments(workerPayments);
      setAllSites(sites);
      setAllWorkers(workers);
      setAllAttendanceRows(attendanceRows);
      if (sites.length > 0) {
        setSelectedSiteId((previousSiteId) => previousSiteId ?? sites[0].id);
      }
      if (workers.length > 0) {
        setSelectedWorkerId(
          (previousWorkerId) => previousWorkerId ?? workers[0].id,
        );
      }
    } catch (error) {
      console.error(error);
      showError("Could not load insights.");
    } finally {
      setIsLoading(false);
    }
  }, [since]);
  const handleRefresh = React.useCallback(async (): Promise<void> => {
    setIsRefreshing(true);
    try {
      await loadData();
    } finally {
      setIsRefreshing(false);
    }
  }, [loadData]);
  useFocusEffect(
    React.useCallback(() => {
      loadData().catch((error) => {
        console.error(error);
        showError("Could not refresh insights.");
      });
    }, [loadData]),
  );

  const allIncomes = useMemo(() => inWindow(since, rawAllIncomes), [rawAllIncomes, since]);
  const allExpenses = useMemo(() => inWindow(since, rawAllExpenses), [rawAllExpenses, since]);
  const allWorkerPayments = useMemo(() => inWindow(since, rawAllWorkerPayments), [rawAllWorkerPayments, since]);
  const allAttendanceRows = useMemo(
    () => (since ? rawAllAttendanceRows.filter((r) => r.date.slice(0, 7) >= since) : rawAllAttendanceRows),
    [rawAllAttendanceRows, since],
  );
  const rangeMonths = useMemo(() => {
    if (period !== "all") return Number(period);
    const months = [...rawAllIncomes, ...rawAllExpenses, ...rawAllWorkerPayments].map((r) => r.month);
    months.push(...rawAllAttendanceRows.map((r) => r.date.slice(0, 7)));
    if (months.length === 0) return 1;
    const [y, m] = months.reduce((a, b) => (a < b ? a : b)).split("-").map(Number);
    const [cy, cm] = getCurrentMonth().split("-").map(Number);
    return Math.min(ALL_CHART_MONTHS, Math.max(1, (cy - y) * 12 + (cm - m) + 1));
  }, [period, rawAllIncomes, rawAllExpenses, rawAllWorkerPayments, rawAllAttendanceRows]);
  const periodLabel = period === "all" ? "All time" : `Last ${period} months`;

  const selectedSiteName =
    allSites.find((site) => site.id === selectedSiteId)?.name ??
    "Selected site";
  const selectedWorkerName =
    allWorkers.find((worker) => worker.id === selectedWorkerId)?.name ??
    "Selected worker";

  const overviewIncomeSeries = useMemo(
    () => buildMonthlyIncomeSeries(allIncomes, rangeMonths),
    [allIncomes, rangeMonths],
  );
  const overviewExpenseSeries = useMemo(
    () => buildMonthlyExpenseSeries(allExpenses, rangeMonths),
    [allExpenses, rangeMonths],
  );
  const overviewWageSeries = useMemo(
    () => buildMonthlyWorkerPaymentSeries(allWorkerPayments, rangeMonths),
    [allWorkerPayments, rangeMonths],
  );
  const overviewTopSitesByIncome = useMemo(
    () => buildTopSitesByIncome(allIncomes, allSites, 5),
    [allIncomes, allSites],
  );
  const overviewTopWorkersByAttendance = useMemo(
    () => buildTopWorkersByAttendance(allAttendanceRows, allWorkers, 5),
    [allAttendanceRows, allWorkers],
  );

  const siteIncomes = useMemo(
    () =>
      selectedSiteId
        ? allIncomes.filter((income) => income.siteId === selectedSiteId)
        : [],
    [allIncomes, selectedSiteId],
  );
  const sitePayments = useMemo(
    () =>
      selectedSiteId
        ? allWorkerPayments.filter(
            (payment) => payment.siteId === selectedSiteId,
          )
        : [],
    [allWorkerPayments, selectedSiteId],
  );

  const siteExpenses = useMemo(
    () => (selectedSiteId ? allExpenses.filter((e) => e.siteId === selectedSiteId) : []),
    [allExpenses, selectedSiteId],
  );
  const siteIncomeSeries = useMemo(
    () => buildMonthlyIncomeSeries(siteIncomes, rangeMonths),
    [siteIncomes, rangeMonths],
  );
  const siteExpenseSeries = useMemo(
    () => buildMonthlyExpenseSeries(siteExpenses, rangeMonths),
    [siteExpenses, rangeMonths],
  );
  const siteWorkerPaymentBreakdown = useMemo(
    () => buildTopWorkersByPayments(sitePayments, allWorkers, 10),
    [sitePayments, allWorkers],
  );

  const workerAttendanceRows = useMemo(
    () =>
      selectedWorkerId
        ? allAttendanceRows.filter((row) => row.workerId === selectedWorkerId)
        : [],
    [allAttendanceRows, selectedWorkerId],
  );
  const workerPayments = useMemo(
    () =>
      selectedWorkerId
        ? allWorkerPayments.filter(
            (payment) => payment.workerId === selectedWorkerId,
          )
        : [],
    [allWorkerPayments, selectedWorkerId],
  );

  const workerAttendanceSeries = useMemo(() => {
    if (!selectedWorkerId) {
      return [];
    }
    return buildWorkerAttendanceBreakdown(allAttendanceRows, selectedWorkerId, rangeMonths);
  }, [allAttendanceRows, selectedWorkerId, rangeMonths]);
  const workerPaymentSeries = useMemo(
    () => buildMonthlyWorkerPaymentSeries(workerPayments, rangeMonths),
    [workerPayments, rangeMonths],
  );
  const workerSitePaymentBreakdown = useMemo(() => {
    const siteNameById = new Map<string, string>(
      allSites.map((site) => [site.id, site.name]),
    );
    const totals = new Map<string, number>();
    for (const payment of workerPayments) {
      const siteId = payment.siteId ?? "unassigned";
      const previousValue = totals.get(siteId) ?? 0;
      totals.set(siteId, previousValue + payment.amount);
    }
    return Array.from(totals.entries())
      .map(([siteId, value]) => ({
        label:
          siteId === "unassigned"
            ? "Unassigned"
            : (siteNameById.get(siteId) ?? "Unknown site"),
        value,
      }))
      .sort((firstItem, secondItem) => secondItem.value - firstItem.value);
  }, [allSites, workerPayments]);

  const workerAttendanceTotal = useMemo(
    () =>
      workerAttendanceRows.reduce((sum, row) => {
        return row.status === "present" ? sum + 1 : sum;
      }, 0),
    [workerAttendanceRows],
  );

  const workerPaymentsTotal = useMemo(
    () => workerPayments.reduce((sum, payment) => sum + payment.amount, 0),
    [workerPayments],
  );

  const sumOf = (series: { value: number }[]): number =>
    series.reduce((sum, month) => sum + month.value, 0);
  const incomeTotal = sumOf(overviewIncomeSeries);
  const expenseTotal = sumOf(overviewExpenseSeries);
  const wageTotal = sumOf(overviewWageSeries);
  const netTotal = incomeTotal - expenseTotal - wageTotal; // same rule as Home
  const siteIncomeTotal = sumOf(siteIncomeSeries);
  const siteExpenseTotal = sumOf(siteExpenseSeries);
  const siteWagesTotal = sitePayments.reduce((sum, p) => sum + p.amount, 0);
  const hasAnyData =
    rawAllIncomes.length +
      rawAllExpenses.length +
      rawAllWorkerPayments.length +
      rawAllAttendanceRows.length >
    0;
  const pad = { paddingHorizontal: theme.spacing.lg };
  const siteOptions = allSites.map((site) => ({ key: site.id, label: site.name }));
  const workerOptions = allWorkers.map((worker) => ({
    key: worker.id,
    label: worker.name,
  }));

  return (
    <AppScreen
      scroll
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={() => {
            handleRefresh().catch((error) => {
              console.error(error);
              showError("Could not refresh insights.");
            });
          }}
          tintColor={theme.colors.primary}
        />
      }
    >
      <ScreenHeader title="Insights" onBack={() => navigation.goBack()} />
      {isLoading ? (
        <View style={[pad, { rowGap: theme.spacing.md }]}>
          <Skeleton height={44} />
          <Skeleton height={140} />
          <Skeleton height={200} />
        </View>
      ) : (
        <View style={[pad, { paddingBottom: theme.spacing.xxxl }]}>
          <SegmentedControl
            options={[
              { value: "overview", label: "Overview" },
              { value: "bySite", label: "By site" },
              { value: "byWorker", label: "By worker" },
            ]}
            value={insightsTab}
            onChange={(key) => setInsightsTab(key as InsightsTab)}
          />
          <SegmentedControl
            style={{ marginTop: theme.spacing.md }}
            options={PERIODS}
            value={period}
            onChange={setPeriod}
          />
          {insightsTab === "overview" &&
            (!hasAnyData ? (
              <EmptyState
                iconName="insights"
                title="Nothing to show yet"
                message="Mark attendance, add site income or expenses, or pay a worker. Your charts and totals will appear here."
              />
            ) : (
              <>
                <SummaryCard
                  variant="hero"
                  style={{ marginTop: theme.spacing.lg }}
                  label={`Net after wages, ${periodLabel.toLowerCase()}`}
                  value={formatMoney(netTotal)}
                  tone={netTotal < 0 ? "error" : "success"}
                  stats={[
                    { label: "Income", value: formatMoney(incomeTotal) },
                    { label: "Expenses", value: formatMoney(expenseTotal) },
                    { label: "Worker payments", value: formatMoney(wageTotal) },
                  ]}
                />
                <InsightSection title="Income vs expenses by month" period={periodLabel}>
                  <IncomeExpenseBlock
                    income={overviewIncomeSeries}
                    expenses={overviewExpenseSeries}
                    wages={overviewWageSeries}
                    format={formatMoney}
                    emptyText="No income or expenses in this period."
                  />
                </InsightSection>
                <InsightSection title="Top sites by income" period={periodLabel}>
                  <RankedBlock
                    data={overviewTopSitesByIncome}
                    format={formatMoney}
                    emptyText="No site income recorded yet."
                  />
                </InsightSection>
                <InsightSection
                  title="Top workers by days present"
                  period={periodLabel}
                >
                  <RankedBlock
                    data={overviewTopWorkersByAttendance}
                    format={formatDays}
                    emptyText="No attendance marked yet."
                  />
                </InsightSection>
              </>
            ))}
          {insightsTab === "bySite" &&
            (allSites.length === 0 ? (
              <EmptyState
                iconName="sites"
                title="No sites yet"
                message="Add a site to see its income, expenses and worker payments."
              />
            ) : (
              <>
                <View style={{ marginTop: theme.spacing.lg }}>
                  <SelectField label="Site" options={siteOptions} value={selectedSiteId} onChange={setSelectedSiteId} />
                </View>
                <SummaryCard
                  style={{ marginTop: theme.spacing.lg }}
                  label={`Net before wages, ${periodLabel.toLowerCase()}`}
                  value={formatMoney(siteIncomeTotal - siteExpenseTotal)}
                  tone={siteIncomeTotal - siteExpenseTotal < 0 ? "error" : "success"}
                  stats={[
                    { label: "Income", value: formatMoney(siteIncomeTotal) },
                    { label: "Expenses", value: formatMoney(siteExpenseTotal) },
                    { label: "Wages paid", value: formatMoney(siteWagesTotal) },
                  ]}
                />
                <InsightSection title={`Income vs expenses for ${selectedSiteName}`} period={periodLabel}>
                  <IncomeExpenseBlock
                    income={siteIncomeSeries}
                    expenses={siteExpenseSeries}
                    format={formatMoney}
                    emptyText="No income or expenses for this site in this period."
                  />
                </InsightSection>
                <InsightSection
                  title={`Worker payments for ${selectedSiteName}`}
                  period={periodLabel}
                >
                  <RankedBlock
                    data={siteWorkerPaymentBreakdown}
                    format={formatMoney}
                    emptyText="No worker payments for this site yet."
                    maxItems={10}
                  />
                </InsightSection>
              </>
            ))}
          {insightsTab === "byWorker" &&
            (allWorkers.length === 0 ? (
              <EmptyState
                iconName="workers"
                title="No workers yet"
                message="Add a worker to see their attendance and payments."
              />
            ) : (
              <>
                <View style={{ marginTop: theme.spacing.lg }}>
                  <SelectField label="Worker" options={workerOptions} value={selectedWorkerId} onChange={setSelectedWorkerId} />
                </View>
                <SummaryCard
                  style={{ marginTop: theme.spacing.lg }}
                  label={`Paid to ${selectedWorkerName}, ${periodLabel.toLowerCase()}`}
                  value={formatMoney(workerPaymentsTotal)}
                  stats={[
                    {
                      label: "Days present",
                      value: formatDays(workerAttendanceTotal),
                    },
                  ]}
                />
                <InsightSection title="Days present each month" period={periodLabel}>
                  <MonthlyBlock
                    data={workerAttendanceSeries}
                    format={formatDays}
                    emptyText="No days present in this period."
                  />
                </InsightSection>
                <InsightSection title="Payments each month" period={periodLabel}>
                  <MonthlyBlock
                    data={workerPaymentSeries}
                    format={formatMoney}
                    emptyText="No payments in this period."
                  />
                </InsightSection>
                <InsightSection title="Payments by site" period={periodLabel}>
                  <RankedBlock
                    data={workerSitePaymentBreakdown}
                    format={formatMoney}
                    emptyText="No payments yet."
                  />
                </InsightSection>
              </>
            ))}
        </View>
      )}
    </AppScreen>
  );
};
