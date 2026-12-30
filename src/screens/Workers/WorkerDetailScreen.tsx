import {
  AccountStatementModal,
  AppFilterChipGroup,
  AppButton,
  AppChip,
  AppContentContainer,
  DateRangeBar,
  FilterBottomSheet,
  FilterTriggerChip,
  AppHeader,
  AppIcon,
  AppInsetDivider,
  AppScreen,
  AppSectionCard,
  SortOptionList,
  AppText,
  ConfirmModal,
  EmptyState,
  MonthSelector,
  showError,
  showSuccess,
  StatTile,
  TransactionDetailModal,
  TransactionRow,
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
import { useAppTheme } from "@/theme";
import { getAvatarColor } from "@/utils";
import {
  addMonthsToMonthString,
  formatMonthLabel,
  getCurrentMonth,
} from "@/utils/date";
import {
  buildPaymentNotification,
  buildWorkerPaymentStatement,
  openWhatsAppChat,
  openWhatsAppWithMessage,
} from "@/utils/whatsapp";
import { StackScreenProps } from "@react-navigation/stack";
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  RefreshControl,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";

type WorkersStackParamList = {
  WorkersList: undefined;
  WorkerDetail: { workerId: string };
};

type Props = StackScreenProps<WorkersStackParamList, "WorkerDetail">;
type StatementScope = "current" | "previous" | "allTime";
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

  const loadWorkerData = React.useCallback(async (): Promise<void> => {
    if (!workerId) {
      return;
    }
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
    const presentDays = attendance.filter(
      (row) => row.status === "present",
    ).length;
    const wage = worker?.dailyWage ?? 0;
    const earnedAmount = presentDays * wage;
    return { presentDays, earnedAmount };
  }, [attendance, worker?.dailyWage]);

  const monthlyPaidAmount = useMemo(() => {
    return selectedMonthPayments
      .reduce((sum, row) => sum + row.amount, 0);
  }, [selectedMonthPayments]);
  const visiblePayments = useMemo(() => {
    return [...selectedMonthPayments]
      .filter((row) => row.date >= dateFrom && row.date <= dateTo)
      .filter((row) =>
        paymentModeFilter.length > 0
          ? paymentModeFilter.includes(row.paymentMode ?? "")
          : true,
      )
      .filter((row) =>
        paymentTypeFilter.length > 0
          ? paymentTypeFilter.includes(row.paymentType ?? "")
          : true,
      )
      .sort((rowA, rowB) => {
        if (paymentSortKey === "date-asc") {
          return rowA.date.localeCompare(rowB.date);
        }
        if (paymentSortKey === "amount-desc") {
          return rowB.amount - rowA.amount;
        }
        if (paymentSortKey === "amount-asc") {
          return rowA.amount - rowB.amount;
        }
        return rowB.date.localeCompare(rowA.date);
      });
  }, [
    dateFrom,
    dateTo,
    paymentModeFilter,
    paymentSortKey,
    paymentTypeFilter,
    selectedMonthPayments,
  ]);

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
        showError("Another worker already uses this phone number.");
        throw new Error("Duplicate worker phone.");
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
      showError("Could not update worker.");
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
  const handleEditPayment = (): void => {
    showError("Edit worker payments will be added soon.");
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
      const targetMonth =
        scope === "previous"
          ? addMonthsToMonthString(selectedMonth, -1)
          : selectedMonth;
      const period =
        scope === "allTime" ? "All time" : formatMonthLabel(targetMonth);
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

  if (isLoading) {
    return (
      <AppScreen>
        <AppContentContainer>
          <AppHeader
            title="Worker"
            onLeftPress={() => navigation.goBack()}
            leftIconName="back"
          />
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
          </View>
        </AppContentContainer>
      </AppScreen>
    );
  }
  if (!worker) {
    return (
      <AppScreen>
        <AppContentContainer>
          <AppHeader
            title="Worker"
            onLeftPress={() => navigation.goBack()}
            leftIconName="back"
          />
          <AppText>Worker not found.</AppText>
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
              showError("Could not refresh worker details.");
            });
          }}
          tintColor={theme.colors.primary}
        />
      }
    >
      <AppContentContainer>
        <AppHeader
          title={worker.name}
          onLeftPress={() => navigation.goBack()}
          leftIconName="back"
          rightActions={[
            {
              icon: "edit",
              onPress: () => setIsEditModalVisible(true),
            },
            {
              icon: "phone",
              onPress: () => {
                handleCallWorker().catch((error) => {
                  console.error(error);
                  showError("Could not open phone app.");
                });
              },
            },
            {
              icon: "whatsapp",
              onPress: () => {
                handleOpenWhatsApp().catch((error) => {
                  console.error(error);
                  showError("Could not open WhatsApp.");
                });
              },
            },
          ]}
        />
        <AppSectionCard title="Worker info">
          <View style={styles.workerInfoRow}>
            <View
              style={[
                styles.avatar,
                {
                  backgroundColor: `${getAvatarColor(worker.name)}26`,
                },
              ]}
            >
              <AppText
                variant="subtitle"
                weight="semibold"
                style={{ color: getAvatarColor(worker.name) }}
              >
                {worker.name.charAt(0).toUpperCase()}
              </AppText>
            </View>
            <View style={styles.workerTextGroup}>
              <AppText variant="subtitle" weight="semibold">
                {worker.name}
              </AppText>
              <TouchableOpacity
                style={styles.phoneRow}
                onPress={() => {
                  handleCallWorker().catch((error) => {
                    console.error(error);
                    showError("Could not open phone app.");
                  });
                }}
              >
                <AppIcon
                  name="phone"
                  size={14}
                  color={theme.colors.textSecondary}
                />
                <AppText variant="caption" tone="secondary">
                  {worker.phone}
                </AppText>
              </TouchableOpacity>
            </View>
            <AppChip
              label={worker.status === "active" ? "Active" : "Inactive"}
              variant="status"
              tone={worker.status === "active" ? "success" : "default"}
            />
          </View>
          <View style={styles.workerMeta}>
            <StatTile
              label="Daily wage"
              value={`Rs ${worker.dailyWage}`}
              icon="money"
              tint={theme.colors.primary}
            />
          </View>
        </AppSectionCard>
        <AppSectionCard
          title="Monthly summary"
          headerRight={
            <AppButton
              title="Add payment"
              size="sm"
              onPress={() => setIsPaymentModalVisible(true)}
            />
          }
        >
          <MonthSelector month={selectedMonth} onChange={setSelectedMonth} />
          <View style={styles.summaryGrid}>
            <StatTile
              label="Present days"
              value={String(monthlyAttendanceSummary.presentDays)}
              icon="attendance"
              tint={theme.colors.success}
              style={styles.summaryTile}
            />
            <StatTile
              label="Earned"
              value={`Rs ${monthlyAttendanceSummary.earnedAmount}`}
              icon="money"
              tint={theme.colors.primary}
              style={styles.summaryTile}
            />
            <StatTile
              label="Paid"
              value={`Rs ${monthlyPaidAmount}`}
              icon="money"
              tint={theme.colors.warning}
              style={styles.summaryTile}
            />
            <StatTile
              label="Balance"
              value={`Rs ${owedAmount}`}
              icon="insights"
              tint={owedAmount > 0 ? theme.colors.error : theme.colors.success}
              style={styles.summaryTile}
            />
            <StatTile
              label="Outstanding dues"
              value={`Rs ${outstandingDueAmount}`}
              icon="money"
              tint={
                outstandingDueAmount > 0
                  ? theme.colors.warning
                  : theme.colors.success
              }
              style={styles.summaryTileFull}
            />
          </View>
        </AppSectionCard>
        <AppSectionCard
          title="Recent payments"
          headerRight={
            <AppButton
              title="Send statement"
              variant="secondary"
              size="sm"
              iconLeft={
                <AppIcon name="statement" size={14} color={theme.colors.primary} />
              }
              onPress={() => setIsStatementModalVisible(true)}
            />
          }
        >
          <View style={styles.filterTriggerRow}>
            <FilterTriggerChip
              onPress={() => setIsFilterSheetVisible(true)}
              activeCount={activeFilterCount}
              label="Filters"
            />
          </View>
          {visiblePayments.length > 0 ? (
            visiblePayments.map((payment, index) => (
              <View key={payment.id}>
                <TransactionRow
                  type="payment"
                  amount={payment.amount}
                  date={payment.date}
                  badge={[payment.paymentMode, payment.paymentType]
                    .filter(Boolean)
                    .join(" · ")}
                  siteName={payment.siteName}
                  description={payment.description}
                  onPress={() => handleOpenPaymentDetails(payment)}
                  action={
                    <TouchableOpacity
                      onPress={(event) => {
                        event.stopPropagation();
                        handleNotifyPayment(payment).catch((error) => {
                          console.error(error);
                          showError("Could not open WhatsApp.");
                        });
                      }}
                      style={styles.paymentNotifyButton}
                    >
                      <AppIcon
                        name="whatsapp"
                        size={14}
                        color={theme.colors.success}
                      />
                      <AppText variant="caption" tone="secondary">
                        Notify worker
                      </AppText>
                    </TouchableOpacity>
                  }
                />
                {index < visiblePayments.length - 1 && (
                  <AppInsetDivider inset={0} />
                )}
              </View>
            ))
          ) : (
            <EmptyState
              title="No payments found"
              message="Try changing sort or filters, or add payment entries."
              iconName="money"
            />
          )}
        </AppSectionCard>
        <AppSectionCard title="Sites">
          {workedSites.length > 0 ? (
            workedSites.map((site, index) => (
              <View key={site.id}>
                <View style={styles.workedSiteRow}>
                  <View
                    style={[
                      styles.workedSiteAvatar,
                      {
                        backgroundColor: `${getAvatarColor(site.name)}20`,
                      },
                    ]}
                  >
                    <AppText
                      variant="caption"
                      weight="semibold"
                      style={{ color: getAvatarColor(site.name) }}
                    >
                      {site.name.charAt(0).toUpperCase()}
                    </AppText>
                  </View>
                  <View style={styles.workedSiteInfo}>
                    <AppText variant="body" weight="semibold">
                      {site.name}
                    </AppText>
                    <View style={styles.workedSiteDateRow}>
                      <AppIcon
                        name="calendar"
                        size={14}
                        color={theme.colors.textSecondary}
                      />
                      <AppText variant="caption" tone="secondary">
                        Last worked: {site.lastWorkedDate}
                      </AppText>
                    </View>
                  </View>
                  <View
                    style={[
                      styles.workedSiteDaysPill,
                      {
                        borderColor: theme.colors.border,
                        backgroundColor: theme.colors.cardBackground,
                      },
                    ]}
                  >
                    <AppText variant="caption" weight="semibold">
                      {site.attendanceDays} day
                      {site.attendanceDays === 1 ? "" : "s"}
                    </AppText>
                    <AppText variant="caption" tone="secondary">
                      worked
                    </AppText>
                  </View>
                </View>
                {index < workedSites.length - 1 && (
                  <AppInsetDivider inset={0} />
                )}
              </View>
            ))
          ) : (
            <EmptyState
              title="No worked sites"
              message="This worker has no attendance-marked sites yet."
              iconName="sites"
            />
          )}
        </AppSectionCard>
      </AppContentContainer>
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
        onEdit={handleEditPayment}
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
        <DateRangeBar
          fromDate={dateFrom}
          toDate={dateTo}
          minDate={selectedMonthRange.startDate}
          maxDate={selectedMonthRange.endDate}
          onChangeFrom={handleChangeDateFrom}
          onChangeTo={handleChangeDateTo}
          style={styles.dateRangeBar}
        />
        <AppFilterChipGroup
          label="Payment mode"
          selectedKeys={paymentModeFilter}
          onChange={setPaymentModeFilter}
          options={PAYMENT_MODES.map((item) => ({ key: item, label: item }))}
          chipLabelPrefix="Payment mode filter"
          style={styles.filterChipGroup}
        />
        <AppFilterChipGroup
          label="Payment type"
          selectedKeys={paymentTypeFilter}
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
  workerInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  workerTextGroup: {
    flex: 1,
  },
  phoneRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 4,
    minHeight: 44,
    paddingVertical: 6,
  },
  workerMeta: {
    marginTop: 12,
  },
  summaryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  summaryTile: {
    width: "48%",
  },
  summaryTileFull: {
    width: "100%",
  },
  paymentNotifyButton: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 44,
    paddingVertical: 6,
  },
  filterTriggerRow: {
    marginBottom: 12,
    alignItems: "flex-start",
  },
  dateRangeBar: {
    marginBottom: 0,
  },
  filterChipGroup: {
    marginBottom: 0,
  },
  workedSiteRow: {
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
  },
  workedSiteAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  workedSiteInfo: {
    flex: 1,
  },
  workedSiteDateRow: {
    marginTop: 4,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  workedSiteDaysPill: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: "center",
  },
  loadingWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});

const getMonthRange = (month: string): { startDate: string; endDate: string } => {
  const [yearString, monthString] = month.split("-");
  const year: number = Number(yearString);
  const monthNumber: number = Number(monthString);
  const endDay: number = new Date(year, monthNumber, 0).getDate();
  return {
    startDate: `${month}-01`,
    endDate: `${month}-${String(endDay).padStart(2, "0")}`,
  };
};
