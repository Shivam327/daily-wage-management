import {
  AccountStatementModal,
  AppIcon,
  AppScreen,
  AppText,
  Avatar,
  BottomActionBar,
  ConfirmModal,
  EmptyState,
  ErrorState,
  FilterBar,
  FilterBottomSheet,
  ListItem,
  ChipGroup,
  PeriodPicker,
  ProfileHeader,
  ScreenHeader,
  SectionHeader,
  showError,
  showSuccess,
  SkeletonCard,
  SkeletonRow,
  SortOptionList,
  SummaryCard,
  TransactionDetailModal,
  WorkerFormModal,
  WorkerPaymentModal,
} from "@/components";
import { PAYMENT_MODES, PAYMENT_TYPES } from "@/constants/financial";
import type { Attendance, Site, Worker, WorkerStatus } from "@/models";
import {
  AttendanceRepository,
  SiteRepository,
  WorkerPaymentRepository,
  WorkerRepository,
  type WorkerPaymentWithSite,
  type WorkerWorkedSite,
} from "@/repositories";
import { WorkerSummaryBuilder } from "@/services";
import {
  filterSortRows,
  getMonthRange,
  getStatementPeriod,
  type StatementScope,
} from "@/utils/statement";
import { useAppTheme } from "@/theme";
import { formatDateLong, formatMoney } from "@/utils/formatters";
import { getCurrentMonth } from "@/utils/date";
import {
  buildPaymentNotification,
  buildWorkerPaymentStatement,
  openWhatsAppChat,
  openWhatsAppWithMessage,
} from "@/utils/whatsapp";
import { NativeStackScreenProps as StackScreenProps } from "@react-navigation/native-stack";
import React, { useMemo, useState } from "react";
import {
  Alert,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

type WorkersStackParamList = {
  WorkersList: undefined;
  WorkerDetail: { workerId: string };
};

type Props = StackScreenProps<WorkersStackParamList, "WorkerDetail">;
type PaymentSortKey = "date-desc" | "date-asc" | "amount-desc" | "amount-asc";
const PAYMENT_SORT_OPTIONS: { key: PaymentSortKey; label: string }[] = [
  { key: "date-desc", label: "Newest first" },
  { key: "date-asc", label: "Oldest first" },
  { key: "amount-desc", label: "Amount high to low" },
  { key: "amount-asc", label: "Amount low to high" },
];

export const WorkerDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const { theme } = useAppTheme();
  const workerId = route.params?.workerId ?? "";
  React.useEffect(() => {
    if (workerId) {
      return;
    }
    showError("Invalid worker.");
    navigation.goBack();
  }, [navigation, workerId]);
  const [worker, setWorker] = useState<Worker | null>(null);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [payments, setPayments] = useState<WorkerPaymentWithSite[]>([]);
  const [paymentSites, setPaymentSites] = useState<Site[]>([]);
  const [workedSites, setWorkedSites] = useState<WorkerWorkedSite[]>([]);
  const [isPaymentModalVisible, setIsPaymentModalVisible] = useState(false);
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [selectedPayment, setSelectedPayment] =
    useState<WorkerPaymentWithSite | null>(null);
  const [isPaymentDetailsVisible, setIsPaymentDetailsVisible] =
    useState<boolean>(false);
  const [isDeleteConfirmVisible, setIsDeleteConfirmVisible] =
    useState<boolean>(false);
  const [isStatementModalVisible, setIsStatementModalVisible] = useState(false);
  const [isFilterSheetVisible, setIsFilterSheetVisible] = useState<boolean>(false);
  const [isDeletingPayment, setIsDeletingPayment] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonth());
  const [paymentSortKey, setPaymentSortKey] =
    useState<PaymentSortKey>("date-desc");
  const [paymentModeFilter, setPaymentModeFilter] = useState<string[]>([]);
  const [paymentTypeFilter, setPaymentTypeFilter] = useState<string[]>([]);
  const [dateFrom, setDateFrom] = useState<string>(
    getMonthRange(selectedMonth).startDate,
  );
  const [dateTo, setDateTo] = useState<string>(getMonthRange(selectedMonth).endDate);
  const selectedMonthRange = useMemo(
    () => getMonthRange(selectedMonth),
    [selectedMonth],
  );

  const loadRequestRef = React.useRef(0);
  const loadWorkerData = React.useCallback(async (): Promise<void> => {
    if (!workerId) {
      return;
    }
    const requestId = ++loadRequestRef.current;
    try {
      const [
        loadedWorker,
        attendanceRows,
        paymentRows,
        activeSites,
        workerWorkedSites,
      ] = await Promise.all([
        WorkerRepository.getById(workerId),
        AttendanceRepository.listByWorkerAndMonth(workerId, selectedMonth),
        WorkerPaymentRepository.listByWorker(workerId),
        SiteRepository.list({ status: "active" }),
        AttendanceRepository.listWorkedSitesByWorker(workerId),
      ]);
      if (requestId !== loadRequestRef.current) {
        return; // a newer month load superseded this one
      }
      setWorker(loadedWorker);
      setAttendance(attendanceRows);
      setPayments(paymentRows);
      setPaymentSites(activeSites);
      setWorkedSites(workerWorkedSites);
    } finally {
      setIsLoading(false);
    }
  }, [selectedMonth, workerId]);
  const handleRefresh = React.useCallback(async (): Promise<void> => {
    setIsRefreshing(true);
    try {
      await loadWorkerData();
    } finally {
      setIsRefreshing(false);
    }
  }, [loadWorkerData]);

  React.useEffect(() => {
    loadWorkerData().catch((error) => {
      console.error(error);
      showError("Could not load worker details.");
    });
  }, [loadWorkerData]);
  React.useEffect(() => {
    setPaymentModeFilter([]);
    setPaymentTypeFilter([]);
    setDateFrom(selectedMonthRange.startDate);
    setDateTo(selectedMonthRange.endDate);
  }, [selectedMonthRange.endDate, selectedMonthRange.startDate]);

  const selectedMonthPayments = useMemo(() => {
    return payments.filter((row) => row.month === selectedMonth);
  }, [payments, selectedMonth]);
  const monthlyAttendanceSummary = useMemo(() => {
    const present = attendance.filter((row) => row.status === "present");
    const earnedAmount = present.reduce(
      (sum, row) => sum + (row.wage ?? worker?.dailyWage ?? 0),
      0,
    );
    return { presentDays: present.length, earnedAmount };
  }, [attendance, worker?.dailyWage]);

  const monthlyPaidAmount = useMemo(() => {
    return selectedMonthPayments
      .reduce((sum, row) => sum + row.amount, 0);
  }, [selectedMonthPayments]);
  const visiblePayments = useMemo(
    () =>
      filterSortRows(selectedMonthPayments, {
        dateFrom,
        dateTo,
        sortKey: paymentSortKey,
        modes: paymentModeFilter,
        types: paymentTypeFilter,
      }),
    [dateFrom, dateTo, paymentModeFilter, paymentSortKey, paymentTypeFilter, selectedMonthPayments],
  );

  const owedAmount = monthlyAttendanceSummary.earnedAmount - monthlyPaidAmount;
  const outstandingDueAmount = Math.max(owedAmount, 0);
  const activeFilterCount: number =
    (paymentSortKey === "date-desc" ? 0 : 1) +
    (dateFrom === selectedMonthRange.startDate &&
    dateTo === selectedMonthRange.endDate
      ? 0
      : 1) +
    (paymentModeFilter.length > 0 ? 1 : 0) +
    (paymentTypeFilter.length > 0 ? 1 : 0);

  // Sort is shown on its own chip, so the Filters badge counts only real filters.
  const realFilterCount: number = activeFilterCount - (paymentSortKey === "date-desc" ? 0 : 1);
  const sortLabel =
    PAYMENT_SORT_OPTIONS.find((option) => option.key === paymentSortKey)?.label ?? "";

  const handleSavePayment = async (payload: {
    amount: number;
    date: string;
    paymentMode: string | null;
    paymentType: string | null;
    description: string;
    siteId: string | null;
  }): Promise<void> => {
    try {
      const now = new Date().toISOString();
      await WorkerPaymentRepository.create({
        id: `worker-payment-${Date.now()}`,
        workerId,
        siteId: payload.siteId,
        amount: payload.amount,
        date: payload.date,
        month: payload.date.slice(0, 7),
        paymentMode: payload.paymentMode,
        paymentType: payload.paymentType,
        description: payload.description || null,
        createdAt: now,
        updatedAt: now,
      });
      await loadWorkerData();
      showSuccess("Worker payment added.");
    } catch (error) {
      console.error(error);
      showError("Could not add worker payment.");
      throw error;
    }
  };

  const handleUpdateWorker = async (payload: {
    name: string;
    phone: string;
    dailyWage: number;
    notes: string;
    status: WorkerStatus;
  }): Promise<void> => {
    try {
      const normalizedPhone = payload.phone.trim();
      const existingWorker = await WorkerRepository.getByPhone(normalizedPhone);
      if (existingWorker && existingWorker.id !== workerId) {
        throw new Error("Another worker already uses this phone number.");
      }
      const now = new Date().toISOString();
      await WorkerRepository.update(workerId, {
        name: payload.name,
        phone: normalizedPhone,
        dailyWage: payload.dailyWage,
        notes: payload.notes || null,
        status: payload.status,
        updatedAt: now,
      });
      await loadWorkerData();
      showSuccess("Worker updated.");
    } catch (error) {
      console.error(error);
      showError(
        error instanceof Error && error.message.startsWith("Another worker")
          ? error.message
          : "Could not update worker.",
      );
      throw error;
    }
  };

  const handleCallWorker = async (): Promise<void> => {
    if (!worker?.phone) {
      showError("Phone number not available.");
      return;
    }
    const phoneLink: string = `tel:${worker.phone}`;
    const canOpen = await Linking.canOpenURL(phoneLink);
    if (!canOpen) {
      showError("Could not open phone app.");
      return;
    }
    await Linking.openURL(phoneLink);
  };

  const handleOpenWhatsApp = async (): Promise<void> => {
    if (!worker?.phone) {
      showError("Phone number not available.");
      return;
    }
    await openWhatsAppChat(worker.phone);
  };

  const handleNotifyPayment = async (
    payment: WorkerPaymentWithSite,
  ): Promise<void> => {
    if (!worker?.phone) {
      showError("Phone number not available.");
      return;
    }
    const message = buildPaymentNotification({
      workerName: worker.name,
      amount: payment.amount,
      date: payment.date,
      paymentMode: payment.paymentMode ?? "Cash",
      paymentType: payment.paymentType ?? null,
    });
    await openWhatsAppWithMessage({
      phone: worker.phone,
      message,
    });
  };
  const handleOpenPaymentDetails = (payment: WorkerPaymentWithSite): void => {
    setSelectedPayment(payment);
    setIsPaymentDetailsVisible(true);
  };
  const handleClosePaymentDetails = (): void => {
    setIsPaymentDetailsVisible(false);
    setIsDeleteConfirmVisible(false);
    setSelectedPayment(null);
  };
  const handleDeletePayment = async (): Promise<void> => {
    if (!selectedPayment) {
      return;
    }
    setIsDeletingPayment(true);
    try {
      await WorkerPaymentRepository.delete(selectedPayment.id);
      showSuccess("Payment deleted.");
      setIsDeleteConfirmVisible(false);
      handleClosePaymentDetails();
      await loadWorkerData();
    } catch (error) {
      console.error(error);
      showError("Could not delete payment.");
    } finally {
      setIsDeletingPayment(false);
    }
  };
  const handleChangeDateFrom = (value: string): void => {
    setDateFrom(value);
    if (value > dateTo) {
      setDateTo(value);
    }
  };
  const handleChangeDateTo = (value: string): void => {
    setDateTo(value);
    if (value < dateFrom) {
      setDateFrom(value);
    }
  };
  const handleResetPaymentFilters = (): void => {
    setPaymentSortKey("date-desc");
    setPaymentModeFilter([]);
    setPaymentTypeFilter([]);
    setDateFrom(selectedMonthRange.startDate);
    setDateTo(selectedMonthRange.endDate);
  };
  const buildStatementMessage = React.useCallback(
    async (scope: StatementScope): Promise<string> => {
      if (!worker) {
        return "Could not load statement.";
      }
      const { targetMonth, period } = getStatementPeriod(scope, selectedMonth);
      const paymentRows =
        scope === "current"
          ? selectedMonthPayments
          : scope === "previous"
            ? await WorkerPaymentRepository.listByWorkerAndMonth(
                workerId,
                targetMonth,
              )
            : await WorkerPaymentRepository.listByWorker(workerId);
      const summary =
        scope === "allTime"
          ? await WorkerSummaryBuilder.buildAllTime(workerId, worker.dailyWage)
          : await WorkerSummaryBuilder.buildForMonth(
              workerId,
              targetMonth,
              worker.dailyWage,
            );
      return buildWorkerPaymentStatement({
        workerName: worker.name,
        period,
        rows: paymentRows,
        summary,
      });
    },
    [selectedMonth, selectedMonthPayments, worker, workerId],
  );
  const handleSendStatement = async (payload: {
    phone: string;
    message: string;
  }): Promise<void> => {
    try {
      await openWhatsAppWithMessage(payload);
    } catch (error) {
      console.error(error);
      showError(
        error instanceof Error ? error.message : "Could not open WhatsApp.",
      );
      throw error;
    }
  };

  const header = (title: string, withActions = false): React.ReactElement => (
    <ScreenHeader
      title={title}
      onBack={() => navigation.goBack()}
      actions={
        withActions
          ? [
              {
                icon: "phone",
                accessibilityLabel: "Call worker",
                onPress: () => {
                  handleCallWorker().catch((error) => {
                    console.error(error);
                    showError("Could not open phone app.");
                  });
                },
              },
              {
                icon: "whatsapp",
                accessibilityLabel: "WhatsApp worker",
                onPress: () => {
                  handleOpenWhatsApp().catch((error) => {
                    console.error(error);
                    showError("Could not open WhatsApp.");
                  });
                },
              },
            ]
          : undefined
      }
      // ScreenHeader shows only 2 actions, so Edit lives behind the overflow button.
      onOverflowPress={
        withActions
          ? () =>
              Alert.alert(worker?.name ?? "Worker", undefined, [
                { text: "Edit worker", onPress: () => setIsEditModalVisible(true) },
                { text: "Cancel", style: "cancel" },
              ])
          : undefined
      }
    />
  );
  const padH = { paddingHorizontal: theme.spacing.lg };

  if (isLoading) {
    return (
      <AppScreen>
        {header("Worker")}
        <View style={[padH, { rowGap: theme.spacing.lg }]}>
          <SkeletonRow />
          <SkeletonCard />
          <SkeletonRow />
          <SkeletonRow />
        </View>
      </AppScreen>
    );
  }
  if (!worker) {
    return (
      <AppScreen>
        {header("Worker")}
        <ErrorState
          title="Could not load worker"
          message="Check that this worker still exists, then try again."
          onRetry={() => {
            setIsLoading(true);
            loadWorkerData().catch((error) => {
              console.error(error);
              showError("Could not load worker details.");
            });
          }}
        />
      </AppScreen>
    );
  }

  const isActive = worker.status === "active";
  const heroLabel = owedAmount < 0 ? "Paid ahead" : "Owed to worker";
  const heroTone = owedAmount > 0 ? "warning" : "success";
  const listCard = {
    backgroundColor: theme.colors.surface1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.lg,
  };

  return (
    <AppScreen>
      {header("Worker", true)}
      <ScrollView
        contentContainerStyle={[
          padH,
          { paddingBottom: theme.spacing.xl, rowGap: theme.spacing.lg },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => {
              handleRefresh().catch((error) => {
                console.error(error);
                showError("Could not refresh worker details.");
              });
            }}
            tintColor={theme.colors.primary}
          />
        }
      >
        <ProfileHeader
          name={worker.name}
          phone={worker.phone}
          status={{
            label: isActive ? "Active" : "Inactive",
            tone: isActive ? "success" : "neutral",
          }}
          subtext={`${formatMoney(worker.dailyWage)} per day`}
        />
        <PeriodPicker mode="month" month={selectedMonth} onChange={setSelectedMonth} />
        <SummaryCard
          label={heroLabel}
          value={formatMoney(Math.abs(owedAmount))}
          tone={heroTone}
          stats={[
            { label: "Days present", value: String(monthlyAttendanceSummary.presentDays) },
            { label: "Earned", value: formatMoney(monthlyAttendanceSummary.earnedAmount) },
            { label: "Paid", value: formatMoney(monthlyPaidAmount) },
          ]}
        />
        <View>
          <SectionHeader title="Payments" />
          <FilterBar
            sortLabel={sortLabel}
            onSortPress={() => setIsFilterSheetVisible(true)}
            filterCount={realFilterCount}
            onFiltersPress={() => setIsFilterSheetVisible(true)}
          />
          {visiblePayments.length > 0 ? (
            <View style={[styles.listCard, listCard]}>
              {visiblePayments.map((payment, index) => (
                <View
                  key={payment.id}
                  style={
                    index < visiblePayments.length - 1
                      ? [styles.rowDivider, { borderBottomColor: theme.colors.border }]
                      : undefined
                  }
                >
                  <ListItem
                    title={payment.paymentType ?? "Payment"}
                    subtitle={[
                      formatDateLong(payment.date),
                      payment.paymentMode,
                      payment.siteName,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                    value={formatMoney(payment.amount)}
                    onPress={() => handleOpenPaymentDetails(payment)}
                  />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Notify worker about ${formatMoney(payment.amount)} payment`}
                    onPress={() => {
                      handleNotifyPayment(payment).catch((error) => {
                        console.error(error);
                        showError("Could not open WhatsApp.");
                      });
                    }}
                    style={[
                      styles.notifyButton,
                      {
                        paddingHorizontal: theme.spacing.lg,
                        columnGap: theme.spacing.sm,
                        backgroundColor: theme.colors.surface1,
                      },
                    ]}
                  >
                    <AppIcon name="whatsapp" size={16} color={theme.tones.success.fg} />
                    <AppText variant="caption" weight="semibold" tone="link">
                      Notify worker
                    </AppText>
                  </Pressable>
                </View>
              ))}
            </View>
          ) : selectedMonthPayments.length === 0 ? (
            <EmptyState
              title="No payments this month"
              message={`Payments you give ${worker.name} will show up here. Tap Add payment to record one.`}
              iconName="money"
            />
          ) : (
            <EmptyState
              variant="no-results"
              title="No payments match"
              message="Your filters are hiding every payment this month."
              onClearFilters={handleResetPaymentFilters}
            />
          )}
        </View>
        <View>
          <SectionHeader title="Sites worked" />
          {workedSites.length > 0 ? (
            <View style={[styles.listCard, listCard]}>
              {workedSites.map((site, index) => (
                <View
                  key={site.id}
                  style={
                    index < workedSites.length - 1
                      ? [styles.rowDivider, { borderBottomColor: theme.colors.border }]
                      : undefined
                  }
                >
                  <ListItem
                    leading={<Avatar name={site.name} />}
                    title={site.name}
                    subtitle={`Last worked ${formatDateLong(site.lastWorkedDate)}`}
                    value={`${site.attendanceDays} ${site.attendanceDays === 1 ? "day" : "days"} present`}
                  />
                </View>
              ))}
            </View>
          ) : (
            <EmptyState
              title="No sites yet"
              message="Sites appear here once you mark this worker present."
              iconName="sites"
            />
          )}
        </View>
      </ScrollView>
      <BottomActionBar
        aboveTabBar
        primaryLabel="Add payment"
        onPrimaryPress={() => setIsPaymentModalVisible(true)}
        secondaryLabel="Send statement"
        onSecondaryPress={() => setIsStatementModalVisible(true)}
      />
      <WorkerFormModal
        visible={isEditModalVisible}
        worker={worker}
        onClose={() => setIsEditModalVisible(false)}
        onSave={handleUpdateWorker}
      />
      <WorkerPaymentModal
        visible={isPaymentModalVisible}
        onClose={() => setIsPaymentModalVisible(false)}
        onSave={handleSavePayment}
        sites={paymentSites}
      />
      <TransactionDetailModal
        visible={isPaymentDetailsVisible}
        transaction={
          selectedPayment
            ? {
                type: "payment",
                row: selectedPayment,
              }
            : null
        }
        onClose={handleClosePaymentDetails}
        onDelete={() => setIsDeleteConfirmVisible(true)}
        isDeleting={isDeletingPayment}
      />
      <ConfirmModal
        visible={isDeleteConfirmVisible}
        title="Delete payment?"
        message="This action cannot be undone."
        confirmLabel={isDeletingPayment ? "Deleting..." : "Delete"}
        cancelLabel="Cancel"
        onConfirm={() => {
          handleDeletePayment().catch((error) => {
            console.error(error);
            showError("Could not delete payment.");
          });
        }}
        onCancel={() => setIsDeleteConfirmVisible(false)}
        variant="destructive"
      />
      <AccountStatementModal
        visible={isStatementModalVisible}
        onClose={() => setIsStatementModalVisible(false)}
        defaultPhone={worker.phone}
        recipientLabel="Worker phone"
        currentMonth={selectedMonth}
        buildMessage={buildStatementMessage}
        onSendMessage={handleSendStatement}
      />
      <FilterBottomSheet
        visible={isFilterSheetVisible}
        onClose={() => setIsFilterSheetVisible(false)}
        title="Payment filters"
        hasActiveFilters={activeFilterCount > 0}
        onReset={handleResetPaymentFilters}
      >
        <SortOptionList
          value={paymentSortKey}
          options={PAYMENT_SORT_OPTIONS}
          onChange={(key: string) => setPaymentSortKey(key as PaymentSortKey)}
          label="Sort by"
        />
        <PeriodPicker
          mode="range"
          fromDate={dateFrom}
          toDate={dateTo}
          minDate={selectedMonthRange.startDate}
          maxDate={selectedMonthRange.endDate}
          onChangeFrom={handleChangeDateFrom}
          onChangeTo={handleChangeDateTo}
          style={styles.dateRangeBar}
        />
        <ChipGroup
          mode="multi"
          wrap
          label="Payment mode"
          value={paymentModeFilter}
          onChange={setPaymentModeFilter}
          options={PAYMENT_MODES.map((item) => ({ key: item, label: item }))}
          chipLabelPrefix="Payment mode filter"
          style={styles.filterChipGroup}
        />
        <ChipGroup
          mode="multi"
          wrap
          label="Payment type"
          value={paymentTypeFilter}
          onChange={setPaymentTypeFilter}
          options={PAYMENT_TYPES.map((item) => ({ key: item, label: item }))}
          chipLabelPrefix="Payment type filter"
          style={styles.filterChipGroup}
        />
      </FilterBottomSheet>
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  listCard: { borderWidth: StyleSheet.hairlineWidth, overflow: "hidden" },
  rowDivider: { borderBottomWidth: StyleSheet.hairlineWidth },
  notifyButton: { minHeight: 44, flexDirection: "row", alignItems: "center" },
  dateRangeBar: { marginBottom: 0 },
  filterChipGroup: { marginBottom: 0 },
});
