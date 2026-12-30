import {
  AppScreen,
  AppText,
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
  buildSiteIncomeVsExpenseBreakdown,
  buildTopSitesByIncome,
  buildTopWorkersByAttendance,
  buildTopWorkersByPayments,
  buildWorkerAttendanceBreakdown,
} from "@/services";
import { useAppTheme } from "@/theme";
import { useFocusEffect } from "@react-navigation/native";
import { NativeStackScreenProps as StackScreenProps } from "@react-navigation/native-stack";
import { formatMoney } from "@/utils/formatters";
import React, { useMemo, useState } from "react";
import { RefreshControl, View } from "react-native";
import {
  InsightSection,
  MonthlyBlock,
  RankedBlock,
  type ValueFormat,
} from "./InsightBlocks";

const formatDays: ValueFormat = (value) =>
  `${value} ${value === 1 ? "day" : "days"}`;
const LAST_MONTHS = "Last 6 months";
const ALL_TIME = "All time, not limited to 6 months";

type MoreStackParamList = {
  MoreHome: undefined;
  Insights: undefined;
  Settings: undefined;
  Export: undefined;
  SiteTypes: undefined;
};

type Props = StackScreenProps<MoreStackParamList, "Insights">;

type InsightsTab = "overview" | "bySite" | "byWorker";

export const InsightsScreen: React.FC<Props> = ({ navigation }) => {
  const { theme } = useAppTheme();
  const [insightsTab, setInsightsTab] = useState<InsightsTab>("overview");
  const [rangeMonths] = useState<number>(6);
  const [allIncomes, setAllIncomes] = useState<SiteIncome[]>([]);
  const [allExpenses, setAllExpenses] = useState<SiteExpense[]>([]);
  const [allWorkerPayments, setAllWorkerPayments] = useState<WorkerPayment[]>(
    [],
  );
  const [allSites, setAllSites] = useState<Site[]>([]);
  const [allWorkers, setAllWorkers] = useState<Worker[]>([]);
  const [allAttendanceRows, setAllAttendanceRows] = useState<Attendance[]>([]);
  const [selectedSiteId, setSelectedSiteId] = useState<string | null>(null);
  const [selectedWorkerId, setSelectedWorkerId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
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
        SiteIncomeRepository.listAll(),
        SiteExpenseRepository.listAll(),
        WorkerPaymentRepository.listAll(),
        SiteRepository.list(),
        WorkerRepository.list(),
        AttendanceRepository.listAll(),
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
  }, []);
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

  const siteIncomeSeries = useMemo(
    () => buildMonthlyIncomeSeries(siteIncomes, rangeMonths),
    [siteIncomes, rangeMonths],
  );
  const siteIncomeVsExpenseBreakdown = useMemo(() => {
    if (!selectedSiteId) {
      return [];
    }
    return buildSiteIncomeVsExpenseBreakdown(
      allIncomes,
      allExpenses,
      selectedSiteId,
    );
  }, [allIncomes, allExpenses, selectedSiteId]);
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
    return buildWorkerAttendanceBreakdown(allAttendanceRows, selectedWorkerId);
  }, [allAttendanceRows, selectedWorkerId]);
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
  const incomeLast6 = sumOf(overviewIncomeSeries);
  const expenseLast6 = sumOf(overviewExpenseSeries);
  const hasAnyData =
    allIncomes.length +
      allExpenses.length +
      allWorkerPayments.length +
      allAttendanceRows.length >
    0;
  const pad = { paddingHorizontal: theme.spacing.lg };
  const siteOptions = allSites.map((site) => ({
    key: site.id,
    label: site.name,
  }));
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
                  label="Income minus expenses, last 6 months"
                  value={formatMoney(incomeLast6 - expenseLast6)}
                  tone={incomeLast6 - expenseLast6 < 0 ? "error" : "success"}
                  stats={[
                    { label: "Income", value: formatMoney(incomeLast6) },
                    { label: "Expenses", value: formatMoney(expenseLast6) },
                  ]}
                />
                <InsightSection title="Monthly income" period={LAST_MONTHS}>
                  <MonthlyBlock
                    data={overviewIncomeSeries}
                    format={formatMoney}
                    emptyText="No income recorded in the last 6 months."
                  />
                </InsightSection>
                <InsightSection title="Monthly expenses" period={LAST_MONTHS}>
                  <MonthlyBlock
                    data={overviewExpenseSeries}
                    format={formatMoney}
                    emptyText="No expenses recorded in the last 6 months."
                  />
                </InsightSection>
                <InsightSection title="Top sites by income" period={ALL_TIME}>
                  <RankedBlock
                    data={overviewTopSitesByIncome}
                    format={formatMoney}
                    emptyText="No site income recorded yet."
                  />
                </InsightSection>
                <InsightSection
                  title="Top workers by days present"
                  period={ALL_TIME}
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
                  <SelectField
                    label="Site"
                    options={siteOptions}
                    value={selectedSiteId}
                    onChange={setSelectedSiteId}
                  />
                </View>
                <InsightSection
                  title={`Monthly income for ${selectedSiteName}`}
                  period={LAST_MONTHS}
                >
                  <MonthlyBlock
                    data={siteIncomeSeries}
                    format={formatMoney}
                    emptyText="No income for this site in the last 6 months."
                  />
                </InsightSection>
                <InsightSection
                  title={`Income vs expense for ${selectedSiteName}`}
                  period={ALL_TIME}
                >
                  <RankedBlock
                    data={siteIncomeVsExpenseBreakdown}
                    format={formatMoney}
                    emptyText="No income or expenses for this site yet."
                    showShare={false}
                  />
                </InsightSection>
                <InsightSection
                  title={`Worker payments for ${selectedSiteName}`}
                  period={ALL_TIME}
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
                  <SelectField
                    label="Worker"
                    options={workerOptions}
                    value={selectedWorkerId}
                    onChange={setSelectedWorkerId}
                  />
                </View>
                <SummaryCard
                  style={{ marginTop: theme.spacing.lg }}
                  label={`Total paid to ${selectedWorkerName}, all time`}
                  value={formatMoney(workerPaymentsTotal)}
                  stats={[
                    {
                      label: "Days present, all time",
                      value: formatDays(workerAttendanceTotal),
                    },
                  ]}
                />
                <InsightSection
                  title="Days present each month"
                  period={LAST_MONTHS}
                >
                  <MonthlyBlock
                    data={workerAttendanceSeries}
                    format={formatDays}
                    emptyText="No days present in the last 6 months."
                  />
                </InsightSection>
                <InsightSection
                  title="Payments each month"
                  period={LAST_MONTHS}
                >
                  <MonthlyBlock
                    data={workerPaymentSeries}
                    format={formatMoney}
                    emptyText="No payments in the last 6 months."
                  />
                </InsightSection>
                <InsightSection title="Payments by site" period={ALL_TIME}>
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
