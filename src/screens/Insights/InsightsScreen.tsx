import {
  AppCard,
  AppContentContainer,
  AppHeader,
  AppInsetDivider,
  AppScreen,
  AppSectionCard,
  AppTabs,
  AppText,
  BreakdownInsights,
  MonthlyTrendInsights,
  showError,
  TopListInsights,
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
import { StackScreenProps } from "@react-navigation/stack";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";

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
  useEffect(() => {
    loadData().catch((error) => {
      console.error(error);
      showError("Could not load insights.");
    });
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

  if (isLoading) {
    return (
      <AppScreen>
        <AppContentContainer>
          <AppHeader
            title="Insights"
            leftIconName="back"
            onLeftPress={() => navigation.goBack()}
          />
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
              showError("Could not refresh insights.");
            });
          }}
          tintColor={theme.colors.primary}
        />
      }
    >
      <AppContentContainer>
        <AppHeader
          title="Insights"
          leftIconName="back"
          onLeftPress={() => navigation.goBack()}
        />
        <AppTabs
          value={insightsTab}
          tabs={[
            { key: "overview", label: "Overview" },
            { key: "bySite", label: "By site" },
            { key: "byWorker", label: "By worker" },
          ]}
          onChange={(key) => setInsightsTab(key as InsightsTab)}
        />
        {insightsTab === "overview" && (
          <>
            <AppSectionCard title="Monthly income (last 6 months)">
              <MonthlyTrendInsights data={overviewIncomeSeries} />
            </AppSectionCard>
            <AppSectionCard title="Monthly expenses (last 6 months)">
              <MonthlyTrendInsights data={overviewExpenseSeries} />
            </AppSectionCard>
            <AppSectionCard title="Top sites by income">
              <TopListInsights data={overviewTopSitesByIncome} />
            </AppSectionCard>
            <AppSectionCard title="Top workers by attendance days">
              <TopListInsights data={overviewTopWorkersByAttendance} />
            </AppSectionCard>
          </>
        )}
        {insightsTab === "bySite" && (
          <>
            <AppSectionCard title="Select site">
              {allSites.length === 0 ? (
                <AppText variant="caption" style={styles.emptyText}>
                  No sites yet.
                </AppText>
              ) : (
                <View>
                  {allSites.map((site) => {
                    const isSelected = selectedSiteId === site.id;
                    return (
                      <View key={site.id}>
                        <AppInsetDivider inset={theme.spacing.md} />
                        <Pressable onPress={() => setSelectedSiteId(site.id)}>
                          <AppCard
                            style={[
                              styles.rowCard,
                              isSelected && {
                                borderColor: theme.colors.primary,
                              },
                            ]}
                          >
                            <AppText variant="body">{site.name}</AppText>
                            <AppText variant="caption" tone="muted">
                              {site.clientName}
                            </AppText>
                          </AppCard>
                        </Pressable>
                      </View>
                    );
                  })}
                </View>
              )}
            </AppSectionCard>
            {selectedSiteId ? (
              <>
                <AppSectionCard
                  title={`Monthly income for ${selectedSiteName}`}
                >
                  <MonthlyTrendInsights data={siteIncomeSeries} />
                </AppSectionCard>
                <AppSectionCard
                  title={`Income vs expense for ${selectedSiteName}`}
                >
                  <BreakdownInsights data={siteIncomeVsExpenseBreakdown} />
                </AppSectionCard>
                <AppSectionCard
                  title={`Worker payments for ${selectedSiteName}`}
                >
                  <TopListInsights data={siteWorkerPaymentBreakdown} />
                </AppSectionCard>
              </>
            ) : (
              <AppSectionCard title="Insights">
                <AppText variant="caption" style={styles.emptyText}>
                  Select a site to see insights.
                </AppText>
              </AppSectionCard>
            )}
          </>
        )}
        {insightsTab === "byWorker" && (
          <>
            <AppSectionCard title="Select worker">
              {allWorkers.length === 0 ? (
                <AppText variant="caption" style={styles.emptyText}>
                  No workers yet.
                </AppText>
              ) : (
                <View>
                  {allWorkers.map((worker) => {
                    const isSelected = selectedWorkerId === worker.id;
                    return (
                      <View key={worker.id}>
                        <AppInsetDivider inset={theme.spacing.md} />
                        <Pressable
                          onPress={() => setSelectedWorkerId(worker.id)}
                        >
                          <AppCard
                            style={[
                              styles.rowCard,
                              isSelected && {
                                borderColor: theme.colors.primary,
                              },
                            ]}
                          >
                            <AppText variant="body">{worker.name}</AppText>
                            <AppText variant="caption" tone="muted">
                              Daily wage: Rs{" "}
                              {worker.dailyWage.toLocaleString("en-IN")}
                            </AppText>
                          </AppCard>
                        </Pressable>
                      </View>
                    );
                  })}
                </View>
              )}
            </AppSectionCard>
            {selectedWorkerId ? (
              <>
                <AppSectionCard
                  title={`Attendance summary for ${selectedWorkerName}`}
                >
                  <MonthlyTrendInsights data={workerAttendanceSeries} />
                  <AppText
                    variant="caption"
                    tone="muted"
                    style={styles.metaText}
                  >
                    Total attendance days: {workerAttendanceTotal}
                  </AppText>
                </AppSectionCard>
                <AppSectionCard
                  title={`Payment history for ${selectedWorkerName}`}
                >
                  <MonthlyTrendInsights data={workerPaymentSeries} />
                  <AppText
                    variant="caption"
                    tone="muted"
                    style={styles.metaText}
                  >
                    Total paid: Rs {workerPaymentsTotal.toLocaleString("en-IN")}
                  </AppText>
                </AppSectionCard>
                <AppSectionCard
                  title={`Site breakdown for ${selectedWorkerName}`}
                >
                  <BreakdownInsights data={workerSitePaymentBreakdown} />
                </AppSectionCard>
              </>
            ) : (
              <AppSectionCard title="Insights">
                <AppText variant="caption" style={styles.emptyText}>
                  Select a worker to see insights.
                </AppText>
              </AppSectionCard>
            )}
          </>
        )}
      </AppContentContainer>
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  rowCard: { marginBottom: 8 },
  emptyText: { marginTop: 12 },
  metaText: { marginTop: 8 },
  loadingWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
