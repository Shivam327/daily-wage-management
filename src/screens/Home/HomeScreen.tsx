import {
  AppButton,
  AppCard,
  AppContentContainer,
  AppIcon,
  AppScreen,
  AppText,
  ErrorState,
  Avatar,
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
import { BillsSummary, loadBillRows, type BillRow } from "@/components/domain/bills/SiteBillsTab";
import { MORE_STACK_ROUTES, ROOT_TAB_ROUTES, SITE_STACK_ROUTES, WORKER_STACK_ROUTES } from "@/constants/routes";
import type { Site, Worker } from "@/models";
import {
  AttendanceRepository,
  BillRepository,
  SiteExpenseRepository,
  SiteIncomeRepository,
  SiteRepository,
  WorkerPaymentRepository,
  WorkerRepository,
} from "@/repositories";
import { PresentAbsentStat } from "@/components/domain/attendance/PresentAbsentStat";
import { RowIcon } from "@/screens/Settings/RowGroup";
import { useAppTheme } from "@/theme/ThemeProvider";
import { getCurrentMonth } from "@/utils/date";
import { workersOwed, type WorkerOwed } from "@/utils/owed";
import { formatDateLong, formatMoney } from "@/utils/formatters";
import { HomeQuickAdd, type Flow, type HomeQuickAddHandle } from "./HomeQuickAdd";
import { useFocusEffect, useNavigation, useRoute, type RouteProp } from "@react-navigation/native";
import { format } from "date-fns";
import React from "react";
import { Pressable, RefreshControl, View } from "react-native";

interface DashboardSummary {
  totalIncome: number;
  totalExpenses: number;
  totalWorkerPayments: number;
  activeSites: number;
  /** Sum over workers of max(earned - paid, 0), all time. */
  owed: number;
}

const STALE_BILL_DAYS = 30;

export const HomeScreen: React.FC = () => {
  const { theme } = useAppTheme();
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<{ Home: { quickAdd?: Flow } | undefined }, "Home">>();
  const quickAddRef = React.useRef<HomeQuickAddHandle>(null);
  const linkedAdd = route.params?.quickAdd;
  const [hasError, setHasError] = React.useState<boolean>(false);
  const [summary, setSummary] = React.useState<DashboardSummary>({
    totalIncome: 0,
    totalExpenses: 0,
    totalWorkerPayments: 0,
    activeSites: 0,
    owed: 0,
  });
  const [owedTop, setOwedTop] = React.useState<WorkerOwed[]>([]);
  const [billRows, setBillRows] = React.useState<BillRow[]>([]);
  const [draftBills, setDraftBills] = React.useState(0);
  const [staleBills, setStaleBills] = React.useState(0);
  const [activeSiteList, setActiveSiteList] = React.useState<Site[]>([]);
  const [activeWorkerList, setActiveWorkerList] = React.useState<Worker[]>([]);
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
      const [sites, incomes, expenses, workerPayments, dailySummary, activeWorkers, workerTotals, paidByWorker, bills] =
        await Promise.all([
          SiteRepository.list(),
          SiteIncomeRepository.listByMonth(selectedMonth),
          SiteExpenseRepository.listByMonth(selectedMonth),
          WorkerPaymentRepository.listByMonth(selectedMonth),
          AttendanceRepository.getDailySummary(today),
          WorkerRepository.list({ status: "active" }),
          AttendanceRepository.getWorkerTotals(),
          WorkerPaymentRepository.getPaidByWorker(),
          BillRepository.listAll(),
        ]);
      const activeSites = sites.filter((site: Site) => site.status === "active");
      const sum = (rows: { amount: number }[]): number => rows.reduce((t, r) => t + r.amount, 0);
      const owed = workersOwed(workerTotals, paidByWorker);
      // ponytail: loadBillRows is one getFull + income query per bill (same as All bills); fine for tens of bills, move to bulk queries past ~200.
      const sent = await loadBillRows(bills.filter((b) => b.docType === "bill" && b.status !== "draft"));
      const staleBefore = Date.now() - STALE_BILL_DAYS * 86400000;
      setBillRows(sent);
      setDraftBills(bills.filter((b) => b.status === "draft").length);
      setStaleBills(sent.filter((r) => r.due > 0 && r.bill.sentAt && new Date(r.bill.sentAt).getTime() < staleBefore).length);
      setActiveSiteList(activeSites);
      setActiveWorkerList(activeWorkers as Worker[]);
      setOwedTop(owed.top);
      setSummary({
        totalIncome: sum(incomes),
        totalExpenses: sum(expenses),
        totalWorkerPayments: sum(workerPayments),
        activeSites: activeSites.length,
        owed: owed.total,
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

  // Tab roots never unmount: if the month rolled over while away, jump to the new one; else keep the pick.
  const seenMonth = React.useRef(getCurrentMonth());
  useFocusEffect(
    React.useCallback(() => {
      const nowMonth = getCurrentMonth();
      if (nowMonth !== seenMonth.current) {
        seenMonth.current = nowMonth;
        setSelectedMonth(nowMonth);
      }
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
  const goAllBills = () =>
    navigation.navigate(ROOT_TAB_ROUTES.moreStack, { screen: MORE_STACK_ROUTES.allBills });
  // Attendance not marked is already said by the Today card below, so it is not repeated here.
  const attention = [
    draftBills > 0 && { key: "draft", title: `${draftBills} draft ${draftBills === 1 ? "bill" : "bills"} not sent` },
    staleBills > 0 && {
      key: "stale",
      title: `${staleBills} ${staleBills === 1 ? "bill" : "bills"} unpaid for ${STALE_BILL_DAYS}+ days`,
    },
  ].filter((x): x is { key: string; title: string } => Boolean(x));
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

  // Deep link (widget "Payment in"): open that quick-add once the lists are loaded, then clear the param.
  React.useEffect(() => {
    if (!linkedAdd || isLoading) return;
    quickAddRef.current?.start(linkedAdd);
    navigation.setParams({ quickAdd: undefined });
  }, [linkedAdd, isLoading, navigation]);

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
            { label: "Worker payments", value: formatMoney(summary.totalWorkerPayments) },
          ]}
          style={{ marginTop: theme.spacing.sm }}
        />
        {netAmount < 0 ? (
          <StatusPill label="Loss this month" tone="error" style={{ marginTop: theme.spacing.sm, alignSelf: "flex-start" }} />
        ) : null}

        <HomeQuickAdd
          ref={quickAddRef}
          sites={activeSiteList}
          workers={activeWorkerList}
          onSaved={() => void loadDashboardData().catch(console.error)}
        />

        {attention.length > 0 ? (
          <>
            <SectionHeader title="Needs attention" style={gap} />
            <AppCard style={{ paddingHorizontal: 0, paddingVertical: 0, overflow: "hidden" }}>
              {attention.map((item) => (
                <ListItem
                  key={item.key}
                  leading={<RowIcon name="bill" tone="warning" />}
                  title={item.title}
                  chevron
                  onPress={goAllBills}
                />
              ))}
            </AppCard>
          </>
        ) : null}

        <SectionHeader title="Today" style={gap} />
        <AppCard style={{ rowGap: theme.spacing.md }}>
          <PresentAbsentStat
            present={present}
            absent={absent}
            marked={present > 0}
            onPress={(side) => navigation.navigate(ROOT_TAB_ROUTES.attendance, { view: "worker", filter: side })}
            hint="See by worker"
            accessibilityLabel="See today's attendance by worker"
          />
          <AppButton
            title="Mark attendance"
            size="lg"
            fullWidth
            onPress={goAttendance}
            iconLeft={<AppIcon name="attendance" size={20} color={theme.colors.onPrimary} />}
          />
        </AppCard>

        {billRows.length > 0 ? (
          <>
            <SectionHeader title="Clients owe you" style={gap} />
            <Pressable onPress={goAllBills} accessibilityRole="button" accessibilityLabel="Open all bills">
              <BillsSummary rows={billRows} />
            </Pressable>
          </>
        ) : null}

        {summary.owed > 0 ? (
          <>
            <SectionHeader title="Owed to workers" style={gap} />
            <AppCard
              style={{
                backgroundColor: theme.tones.warning.bg,
                borderColor: theme.tones.warning.border,
                paddingHorizontal: 0,
                paddingVertical: 0,
                overflow: "hidden",
              }}
            >
              <View style={{ paddingHorizontal: theme.spacing.lg, paddingVertical: theme.spacing.lg }}>
                <AppText variant="display" weight="semibold" style={{ color: theme.tones.warning.fg }}>
                  {formatMoney(summary.owed)}
                </AppText>
                <AppText variant="caption" style={{ color: theme.tones.warning.fg }}>
                  Earned minus paid, all time
                </AppText>
              </View>
              {owedTop.map((w) => (
                <ListItem
                  key={w.workerId}
                  leading={<Avatar name={w.workerName} size={40} />}
                  title={w.workerName}
                  value={formatMoney(w.owed)}
                  valueTone="warning"
                  chevron
                  onPress={() =>
                    navigation.navigate(ROOT_TAB_ROUTES.workersStack, {
                      screen: WORKER_STACK_ROUTES.detail,
                      params: { workerId: w.workerId },
                    })
                  }
                />
              ))}
            </AppCard>
          </>
        ) : null}

        <AppCard style={[gap, { paddingHorizontal: 0, paddingVertical: 0, overflow: "hidden" }]}>
          <ListItem
            leading={<RowIcon name="sites" />}
            title="Active sites"
            subtitle="Tap to see all sites"
            value={String(summary.activeSites)}
            chevron
            onPress={() =>
              navigation.navigate(ROOT_TAB_ROUTES.sitesStack, {
                screen: SITE_STACK_ROUTES.list,
                params: { status: "active" },
              })
            }
          />
        </AppCard>
      </AppContentContainer>
    </AppScreen>
  );
};
