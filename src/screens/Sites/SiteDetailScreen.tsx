import {
  AccountStatementModal,
  ActionSheet,
  AppButton,
  AppCard,
  AppIcon,
  AppScreen,
  AppText,
  Avatar,
  Chip,
  ChipGroup,
  ConfirmModal,
  EmptyState,
  ErrorState,
  FAB,
  FilterBar,
  FilterBottomSheet,
  ListItem,
  PeriodPicker,
  ProgressBar,
  ScreenHeader,
  showError,
  showSuccess,
  Skeleton,
  SkeletonCard,
  SkeletonRow,
  SiteExpenseModal,
  SiteFormModal,
  SiteIncomeModal,
  SortOptionList,
  StatusPill,
  SummaryCard,
  TransactionDetailModal,
} from "@/components";
import {
  EXPENSE_CATEGORIES,
  PAYMENT_MODES,
  PAYMENT_TYPES,
} from "@/constants/financial";
import type {
  AttendanceStatus,
  Site,
  SiteExpense,
  SiteIncome,
  SiteStatus,
  SiteType,
} from "@/models";
import {
  BillRepository,
  SiteExpenseRepository,
  SiteIncomeRepository,
  SiteRepository,
  SiteTypeRepository,
  WorkerPaymentRepository,
  WorkerPaymentWithWorker,
} from "@/repositories";
import { AttendanceRepository } from "@/repositories/AttendanceRepository";
import { SiteSummaryBuilder } from "@/services";
import {
  filterSortRows,
  getMonthRange,
  applyCustomRange,
  getStatementPeriod,
  type StatementPeriod,
} from "@/utils/statement";
import { RowIcon } from "@/screens/Settings/RowGroup";
import { useAppTheme } from "@/theme";
import {
  buildSiteExpenseStatement,
  buildSiteIncomeStatement,
  buildSitePaymentStatement,
  openWhatsAppWithMessage,
} from "@/utils/whatsapp";
import { formatMoney } from "@/utils/formatters";
import { NewBillFab, payableBillOptions, SiteBillsTab } from "@/components/domain/bills/SiteBillsTab";
import { BillService } from "@/services/BillService";
import { formatMonthLabel, getCurrentMonth } from "@/utils/date";
import type { ToneName } from "@/theme/theme";
import { useFocusEffect } from "@react-navigation/native";
import { NativeStackScreenProps as StackScreenProps } from "@react-navigation/native-stack";
import { format, parseISO } from "date-fns";
import React, { useMemo, useState } from "react";
import {
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

type SitesStackParamList = {
  SitesList: undefined;
  SiteDetail: { siteId: string };
};

type FinancialTab = "income" | "expenses" | "payments";
type SectionTab = FinancialTab | "bills" | "attendance" | "workers";
const SECTION_OPTIONS: { key: SectionTab; label: string }[] = [
  { key: "income", label: "Income" },
  { key: "expenses", label: "Expenses" },
  { key: "payments", label: "Payments" },
  { key: "bills", label: "Bills" },
  { key: "attendance", label: "Attendance" },
  { key: "workers", label: "Workers" },
];
type AttendanceWithWorker = {
  id: string;
  workerId: string;
  date: string;
  status: AttendanceStatus;
  workerName: string;
  workerDailyWage: number;
};
type SiteWorker = {
  id: string;
  name: string;
  phone: string;
  dailyWage: number;
};
type IncomePayload = {
  amount: number;
  date: string;
  paymentMode: string | null;
  paymentType: string | null;
  description: string;
  billId: string | null;
};
type ExpensePayload = {
  amount: number;
  date: string;
  category: string | null;
  description: string;
};
type SelectedTransaction =
  | { type: "income"; row: SiteIncome }
  | { type: "expense"; row: SiteExpense }
  | { type: "payment"; row: WorkerPaymentWithWorker };
type FinancialSortKey = "date-desc" | "date-asc" | "amount-desc" | "amount-asc";
const FINANCIAL_SORT_OPTIONS: { key: FinancialSortKey; label: string }[] = [
  { key: "date-desc", label: "Newest first" },
  { key: "date-asc", label: "Oldest first" },
  { key: "amount-desc", label: "Amount high to low" },
  { key: "amount-asc", label: "Amount low to high" },
];

type Props = StackScreenProps<SitesStackParamList, "SiteDetail">;

export const SiteDetailScreen: React.FC<Props> = ({ route, navigation }) => {
  const { theme } = useAppTheme();
  const siteId = route.params?.siteId ?? "";
  React.useEffect(() => {
    if (siteId) {
      return;
    }
    showError("Invalid site.");
    navigation.goBack();
  }, [navigation, siteId]);
  const [site, setSite] = useState<Site | null>(null);
  const [siteTypes, setSiteTypes] = useState<SiteType[]>([]);
  const [allIncomeRows, setAllIncomeRows] = useState<SiteIncome[]>([]);
  const [incomeRows, setIncomeRows] = useState<SiteIncome[]>([]);
  const [payableBills, setPayableBills] = useState<{ key: string; label: string; number: string }[]>([]);
  const [defaultBillId, setDefaultBillId] = useState<string | null>(null);
  const [expenseRows, setExpenseRows] = useState<SiteExpense[]>([]);
  const [workerPayments, setWorkerPayments] = useState<
    WorkerPaymentWithWorker[]
  >([]);
  const [attendanceRows, setAttendanceRows] = useState<AttendanceWithWorker[]>(
    [],
  );
  const [siteWorkers, setSiteWorkers] = useState<SiteWorker[]>([]);
  const [activeFinancialTab, setActiveFinancialTab] =
    useState<FinancialTab>("income");
  const [activeTab, setActiveTab] = useState<SectionTab>("income");
  const [loadError, setLoadError] = useState<boolean>(false);
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonth());
  const [financialSortKey, setFinancialSortKey] =
    useState<FinancialSortKey>("date-desc");
  const [financialModeFilter, setFinancialModeFilter] = useState<string[]>([]);
  const [financialTypeFilter, setFinancialTypeFilter] = useState<string[]>([]);
  const [financialCategoryFilter, setFinancialCategoryFilter] = useState<
    string[]
  >([]);
  const [dateFrom, setDateFrom] = useState<string>(
    getMonthRange(selectedMonth).startDate,
  );
  const [dateTo, setDateTo] = useState<string>(getMonthRange(selectedMonth).endDate);
  const [isSiteEditModalVisible, setIsSiteEditModalVisible] = useState(false);
  const [isIncomeModalVisible, setIsIncomeModalVisible] = useState(false);
  const [isExpenseModalVisible, setIsExpenseModalVisible] = useState(false);
  const [editingIncome, setEditingIncome] = useState<SiteIncome | null>(null);
  const [editingExpense, setEditingExpense] = useState<SiteExpense | null>(
    null,
  );
  const [selectedTransaction, setSelectedTransaction] =
    useState<SelectedTransaction | null>(null);
  const [isTransactionDetailsVisible, setIsTransactionDetailsVisible] =
    useState<boolean>(false);
  const [isStatementModalVisible, setIsStatementModalVisible] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isFilterSheetVisible, setIsFilterSheetVisible] = useState<boolean>(false);
  const [isDeletingTransaction, setIsDeletingTransaction] =
    useState<boolean>(false);
  const [isDeleteConfirmVisible, setIsDeleteConfirmVisible] =
    useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [summary, setSummary] = useState({
    totalIncome: 0,
    totalExpenses: 0,
    totalWorkerPayments: 0,
    estimatedLaborCost: 0,
    profitOrLoss: 0,
  });
  const selectedMonthRange = useMemo(
    () => getMonthRange(selectedMonth),
    [selectedMonth],
  );

  const loadRequestRef = React.useRef(0);
  const loadSiteData = React.useCallback(async (): Promise<void> => {
    if (!siteId) {
      return;
    }
    const requestId = ++loadRequestRef.current;
    try {
      const [
        loadedSite,
        loadedSiteTypes,
        allIncome,
        income,
        expenses,
        payments,
        siteAttendanceRows,
        workersForSite,
        siteBills,
      ] = await Promise.all([
        SiteRepository.getById(siteId),
        SiteTypeRepository.list(),
        SiteIncomeRepository.listBySite(siteId),
        SiteIncomeRepository.listBySiteAndMonth(siteId, selectedMonth),
        SiteExpenseRepository.listBySiteAndMonth(siteId, selectedMonth),
        WorkerPaymentRepository.listBySiteAndMonth(siteId, selectedMonth),
        AttendanceRepository.listBySiteAndMonth(siteId, selectedMonth),
        AttendanceRepository.listWorkersBySite(siteId),
        BillRepository.listBySite(siteId),
      ]);
      if (requestId !== loadRequestRef.current) {
        return; // a newer month load superseded this one
      }
      const payable = await payableBillOptions(siteBills);
      if (requestId !== loadRequestRef.current) {
        return;
      }
      setPayableBills(payable.options);
      setDefaultBillId(payable.defaultBillId);
      setSite(loadedSite);
      setSiteTypes(loadedSiteTypes);
      setAllIncomeRows(allIncome);
      setIncomeRows(income);
      setExpenseRows(expenses);
      setWorkerPayments(payments);
      setAttendanceRows(siteAttendanceRows as AttendanceWithWorker[]);
      setSiteWorkers(workersForSite as SiteWorker[]);
      setSummary(
        SiteSummaryBuilder.fromRows(income, expenses, payments, siteAttendanceRows),
      );
    } finally {
      setIsLoading(false);
    }
  }, [selectedMonth, siteId]);
  const handleRefresh = React.useCallback(async (): Promise<void> => {
    setIsRefreshing(true);
    try {
      await loadSiteData();
    } finally {
      setIsRefreshing(false);
    }
  }, [loadSiteData]);

  // Reload on focus so payments recorded from a bill show up when coming back.
  useFocusEffect(
    React.useCallback(() => {
      loadSiteData().catch((error) => {
        console.error(error);
        setLoadError(true);
        showError("Could not load site details.");
      });
    }, [loadSiteData]),
  );
  React.useEffect(() => {
    setFinancialModeFilter([]);
    setFinancialTypeFilter([]);
    setFinancialCategoryFilter([]);
    setDateFrom(selectedMonthRange.startDate);
    setDateTo(selectedMonthRange.endDate);
  }, [activeFinancialTab, selectedMonthRange.endDate, selectedMonthRange.startDate]);

  const allTimeIncome = useMemo(
    () => allIncomeRows.reduce((sum, row) => sum + row.amount, 0),
    [allIncomeRows],
  );
  const attendanceByWorker = useMemo(() => {
    const byWorker = new Map<string, { name: string; present: number; absent: number }>();
    attendanceRows.forEach((row) => {
      const entry = byWorker.get(row.workerId) ?? { name: row.workerName, present: 0, absent: 0 };
      if (row.status === "absent") {
        entry.absent += 1;
      } else {
        entry.present += 1;
      }
      byWorker.set(row.workerId, entry);
    });
    return Array.from(byWorker.entries()).map(([id, v]) => ({ id, ...v }));
  }, [attendanceRows]);
  const filterOpts = {
    dateFrom,
    dateTo,
    sortKey: financialSortKey,
    modes: financialModeFilter,
    types: financialTypeFilter,
  };
  const visibleIncomeRows = useMemo(
    () => filterSortRows(incomeRows, filterOpts),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [incomeRows, dateFrom, dateTo, financialSortKey, financialModeFilter, financialTypeFilter],
  );
  const visibleExpenseRows = useMemo(
    () =>
      filterSortRows(expenseRows, {
        dateFrom,
        dateTo,
        sortKey: financialSortKey,
        categories: financialCategoryFilter,
      }),
    [expenseRows, dateFrom, dateTo, financialSortKey, financialCategoryFilter],
  );
  const visibleWorkerPayments = useMemo(
    () => filterSortRows(workerPayments, filterOpts),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [workerPayments, dateFrom, dateTo, financialSortKey, financialModeFilter, financialTypeFilter],
  );
  const activeFilterCount: number = useMemo(() => {
    const activeSortCount: number = financialSortKey === "date-desc" ? 0 : 1;
    const activeDateCount: number =
      dateFrom === selectedMonthRange.startDate &&
      dateTo === selectedMonthRange.endDate
        ? 0
        : 1;
    if (activeFinancialTab === "expenses") {
      return activeSortCount + activeDateCount + (financialCategoryFilter.length > 0 ? 1 : 0);
    }
    return (
      activeSortCount +
      activeDateCount +
      (financialModeFilter.length > 0 ? 1 : 0) +
      (financialTypeFilter.length > 0 ? 1 : 0)
    );
  }, [
    activeFinancialTab,
    dateFrom,
    dateTo,
    financialCategoryFilter.length,
    financialModeFilter.length,
    financialSortKey,
    financialTypeFilter.length,
    selectedMonthRange.endDate,
    selectedMonthRange.startDate,
  ]);

  // A tied bill shows up in the note ("Payment for B-2026-002"), same as payments recorded from the bill.
  const incomeNote = (p: IncomePayload): string | null => {
    const bill = payableBills.find((b) => b.key === p.billId)?.number;
    return [bill && `Payment for ${bill}`, p.description].filter(Boolean).join(" · ") || null;
  };

  const handleSaveIncome = async (payload: IncomePayload): Promise<void> => {
    try {
      const now = new Date().toISOString();
      if (editingIncome) {
        await SiteIncomeRepository.update(editingIncome.id, {
          amount: payload.amount,
          date: payload.date,
          month: payload.date.slice(0, 7),
          paymentMode: payload.paymentMode,
          paymentType: payload.paymentType,
          description: incomeNote(payload),
          billId: payload.billId,
          updatedAt: now,
        });
        showSuccess("Income updated.");
      } else {
        await SiteIncomeRepository.create({
          id: `site-income-${Date.now()}`,
          siteId,
          amount: payload.amount,
          date: payload.date,
          month: payload.date.slice(0, 7),
          paymentMode: payload.paymentMode,
          paymentType: payload.paymentType,
          description: incomeNote(payload),
          billId: payload.billId,
          createdAt: now,
          updatedAt: now,
        });
        showSuccess("Income added.");
      }
      await loadSiteData();
      if (payload.billId) {
        const { due } = await BillService.getBillSummary(payload.billId);
        if (due < 0) showError("Payment is more than the balance due");
      }
    } catch (error) {
      console.error(error);
      showError(
        editingIncome ? "Could not update income." : "Could not add income.",
      );
      throw error;
    }
  };
  const handleSaveExpense = async (payload: ExpensePayload): Promise<void> => {
    try {
      const now = new Date().toISOString();
      if (editingExpense) {
        await SiteExpenseRepository.update(editingExpense.id, {
          amount: payload.amount,
          date: payload.date,
          month: payload.date.slice(0, 7),
          category: payload.category,
          description: payload.description || null,
          updatedAt: now,
        });
        showSuccess("Expense updated.");
      } else {
        await SiteExpenseRepository.create({
          id: `site-expense-${Date.now()}`,
          siteId,
          amount: payload.amount,
          date: payload.date,
          month: payload.date.slice(0, 7),
          category: payload.category,
          description: payload.description || null,
          createdAt: now,
          updatedAt: now,
        });
        showSuccess("Expense added.");
      }
      await loadSiteData();
    } catch (error) {
      console.error(error);
      showError(
        editingExpense ? "Could not update expense." : "Could not add expense.",
      );
      throw error;
    }
  };
  const handleOpenIncomeModal = (): void => {
    setEditingIncome(null);
    setIsIncomeModalVisible(true);
  };
  const handleCloseIncomeModal = (): void => {
    setIsIncomeModalVisible(false);
    setEditingIncome(null);
  };
  const handleOpenExpenseModal = (): void => {
    setEditingExpense(null);
    setIsExpenseModalVisible(true);
  };
  const handleCloseExpenseModal = (): void => {
    setIsExpenseModalVisible(false);
    setEditingExpense(null);
  };
  const handleOpenTransactionDetails = (
    transaction: SelectedTransaction,
  ): void => {
    setSelectedTransaction(transaction);
    setIsTransactionDetailsVisible(true);
  };
  const handleCloseTransactionDetails = (): void => {
    setIsTransactionDetailsVisible(false);
    setIsDeleteConfirmVisible(false);
    setSelectedTransaction(null);
  };
  const handleDeleteTransaction = async (): Promise<void> => {
    if (!selectedTransaction) {
      return;
    }
    setIsDeletingTransaction(true);
    try {
      if (selectedTransaction.type === "income") {
        await SiteIncomeRepository.delete(selectedTransaction.row.id);
        showSuccess("Income deleted.");
      } else if (selectedTransaction.type === "expense") {
        await SiteExpenseRepository.delete(selectedTransaction.row.id);
        showSuccess("Expense deleted.");
      } else {
        await WorkerPaymentRepository.delete(selectedTransaction.row.id);
        showSuccess("Payment deleted.");
      }
      setIsDeleteConfirmVisible(false);
      handleCloseTransactionDetails();
      await loadSiteData();
    } catch (error) {
      console.error(error);
      showError("Could not delete transaction.");
    } finally {
      setIsDeletingTransaction(false);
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
  const handleResetFinancialFilters = (): void => {
    setFinancialSortKey("date-desc");
    setFinancialModeFilter([]);
    setFinancialTypeFilter([]);
    setFinancialCategoryFilter([]);
    setDateFrom(selectedMonthRange.startDate);
    setDateTo(selectedMonthRange.endDate);
  };
  const handleEditTransaction = (): void => {
    if (!selectedTransaction) {
      return;
    }
    if (selectedTransaction.type === "income") {
      setEditingIncome(selectedTransaction.row);
      setIsIncomeModalVisible(true);
      handleCloseTransactionDetails();
      return;
    }
    if (selectedTransaction.type === "expense") {
      setEditingExpense(selectedTransaction.row);
      setIsExpenseModalVisible(true);
      handleCloseTransactionDetails();
      return;
    }
    showError("Edit worker payments from worker detail screen.");
  };

  const handleUpdateSite = async (payload: {
    name: string;
    clientName: string;
    clientPhone: string;
    address: string;
    siteTypeId: string;
    status: SiteStatus;
    description: string;
    contractAmount: number | null;
  }): Promise<void> => {
    try {
      const now = new Date().toISOString();
      await SiteRepository.update(siteId, {
        name: payload.name,
        clientName: payload.clientName,
        clientPhone: payload.clientPhone || null,
        address: payload.address || null,
        siteTypeId: payload.siteTypeId,
        status: payload.status,
        description: payload.description || null,
        contractAmount: payload.contractAmount,
        updatedAt: now,
      });
      await loadSiteData();
      showSuccess("Site updated.");
    } catch (error) {
      console.error(error);
      showError("Could not update site.");
      throw error;
    }
  };

  const handleCallClient = async (): Promise<void> => {
    const clientPhone = site?.clientPhone;
    if (!clientPhone) {
      showError("Client phone is not available.");
      return;
    }
    const phoneUrl: string = `tel:${clientPhone}`;
    const canOpen = await Linking.canOpenURL(phoneUrl);
    if (!canOpen) {
      showError("Could not open phone app.");
      return;
    }
    await Linking.openURL(phoneUrl);
  };
  const buildStatementMessage = React.useCallback(
    async (statementPeriod: StatementPeriod): Promise<string> => {
      if (!site) {
        return "Could not load statement.";
      }
      const { scope } = statementPeriod;
      const { targetMonth, period } = getStatementPeriod(statementPeriod, selectedMonth);
      if (activeFinancialTab === "income") {
        const rows =
          scope === "current"
            ? incomeRows
            : scope === "previous"
              ? await SiteIncomeRepository.listBySiteAndMonth(
                  siteId,
                  targetMonth,
                )
              : await SiteIncomeRepository.listBySite(siteId);
        return buildSiteIncomeStatement({
          siteName: site.name,
          period,
          rows: applyCustomRange(rows, statementPeriod),
        });
      }
      if (activeFinancialTab === "expenses") {
        const rows =
          scope === "current"
            ? expenseRows
            : scope === "previous"
              ? await SiteExpenseRepository.listBySiteAndMonth(
                  siteId,
                targetMonth,
                )
              : await SiteExpenseRepository.listBySite(siteId);
        return buildSiteExpenseStatement({
          siteName: site.name,
          period,
          rows: applyCustomRange(rows, statementPeriod),
        });
      }
      const rows =
        scope === "current"
          ? workerPayments
          : scope === "previous"
            ? await WorkerPaymentRepository.listBySiteAndMonth(
                siteId,
                targetMonth,
              )
            : await WorkerPaymentRepository.listBySite(siteId);
      return buildSitePaymentStatement({
        siteName: site.name,
        period,
        rows: applyCustomRange(rows, statementPeriod),
      });
    },
    [
      activeFinancialTab,
      expenseRows,
      incomeRows,
      selectedMonth,
      site,
      siteId,
      workerPayments,
    ],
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

  const handleRetry = (): void => {
    setLoadError(false);
    setIsLoading(true);
    loadSiteData().catch((error) => {
      console.error(error);
      setLoadError(true);
      setIsLoading(false);
      showError("Could not load site details.");
    });
  };
  const handleBack = (): void => navigation.goBack();
  const handleCall = (): void => {
    handleCallClient().catch((error) => {
      console.error(error);
      showError("Could not open phone app.");
    });
  };
  const handleOverflow = (): void => setMenuOpen(true);

  if (isLoading) {
    return (
      <AppScreen>
        <ScreenHeader title="Site" onBack={handleBack} />
        <View style={{ padding: theme.spacing.lg, rowGap: theme.spacing.lg }}>
          <SkeletonCard />
          <Skeleton height={40} radius={theme.radius.pill} />
          {[0, 1, 2, 3].map((key) => (
            <SkeletonRow key={key} />
          ))}
        </View>
      </AppScreen>
    );
  }
  if (!site) {
    return (
      <AppScreen>
        <ScreenHeader title="Site" onBack={handleBack} />
        <ErrorState
          title={loadError ? "Could not load site" : "Site not found"}
          message={
            loadError
              ? "Check your connection and try again."
              : "This site may have been deleted."
          }
          onRetry={loadError ? handleRetry : undefined}
        />
        {loadError ? null : (
          <AppButton
            title="Go back"
            variant="secondary"
            onPress={handleBack}
            style={{ alignSelf: "center" }}
          />
        )}
      </AppScreen>
    );
  }

  const isTransactionTab =
    activeTab === "income" || activeTab === "expenses" || activeTab === "payments";
  const sortLabel =
    FINANCIAL_SORT_OPTIONS.find((option) => option.key === financialSortKey)?.label ?? "";
  const profitTone = summary.profitOrLoss >= 0 ? "success" : "error";
  const hasContract = site.contractAmount != null && site.contractAmount > 0;
  const rowDate = (iso: string): string => format(parseISO(iso), "dd MMM");
  const monthName = formatMonthLabel(selectedMonth);
  const emptyFor = (
    totalRows: number,
    title: string,
    message: string,
    icon: "money" | "workers",
  ): React.ReactNode =>
    totalRows === 0 ? (
      <EmptyState variant="no-data" iconName={icon} title={title} message={message} />
    ) : (
      <EmptyState
        variant="no-results"
        title="No entries match"
        message="Try a different date range or clear the filters."
        onClearFilters={handleResetFinancialFilters}
      />
    );
  const card = (tone: "success" | "error" | "warning" | "neutral") => ({
    borderWidth: 1.5,
    borderRadius: theme.radius.lg,
    borderColor: theme.tones[tone].border,
    overflow: "hidden" as const,
    marginHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
  });

  return (
    <AppScreen>
      <ScreenHeader
        title={site.name}
        onBack={handleBack}
        actions={[
          { icon: "phone", onPress: handleCall, accessibilityLabel: "Call client" },
          {
            icon: "edit",
            onPress: () => setIsSiteEditModalVisible(true),
            accessibilityLabel: "Edit site",
          },
        ]}
        onOverflowPress={handleOverflow}
      />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: theme.spacing.xxxl * 2 }}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => {
              handleRefresh().catch((error) => {
                console.error(error);
                showError("Could not refresh site details.");
              });
            }}
            tintColor={theme.colors.primary}
          />
        }
      >
        <View style={{ paddingHorizontal: theme.spacing.lg, rowGap: theme.spacing.md }}>
          <SummaryCard
            variant="hero"
            label={
              selectedMonth === getCurrentMonth()
                ? "Profit / Loss this month"
                : `Profit / Loss, ${monthName}`
            }
            value={formatMoney(summary.profitOrLoss)}
            tone={profitTone}
            stats={[
              { label: "Income", value: formatMoney(summary.totalIncome) },
              { label: "Expenses", value: formatMoney(summary.totalExpenses) },
              { label: "Worker payments", value: formatMoney(summary.totalWorkerPayments) },
            ]}
          />
          {hasContract ? (
            <AppCard>
              <ProgressBar
                label={`Received ${formatMoney(allTimeIncome)} of ${formatMoney(site.contractAmount)}`}
                current={allTimeIncome}
                goal={site.contractAmount ?? 0}
                formatValue={formatMoney}
                tint={theme.colors.success}
              />
            </AppCard>
          ) : null}
          <View style={{ rowGap: theme.spacing.xs }}>
            <AppCard style={{ paddingHorizontal: 0, paddingVertical: 0, overflow: "hidden" }}>
              <ListItem
                leading={<RowIcon name={site.clientPhone ? "phone" : "workers"} />}
                title={site.clientName}
                subtitle={site.clientPhone ? `Client · ${site.clientPhone}` : "Client"}
                status={{ label: getSiteStatusLabel(site.status), tone: getSiteStatusTone(site.status) }}
                onPress={site.clientPhone ? handleCall : undefined}
                accessibilityLabel={`Client: ${site.clientName}${site.clientPhone ? ", tap to call" : ""}`}
              />
            </AppCard>
            {site.address ? (
              <AppText variant="caption" tone="secondary" numberOfLines={2}>
                {site.address}
              </AppText>
            ) : null}
          </View>
          {activeTab === "bills" ? (
            <AppText variant="caption" tone="secondary">
              Bills are not filtered by month.
            </AppText>
          ) : (
            <PeriodPicker mode="month" month={selectedMonth} onChange={setSelectedMonth} />
          )}
        </View>
        <View style={{ paddingHorizontal: theme.spacing.lg, marginTop: theme.spacing.md, rowGap: theme.spacing.sm }}>
          {[SECTION_OPTIONS.slice(0, 3), SECTION_OPTIONS.slice(3)].map((tabs, rowIndex) => (
            <View key={rowIndex} style={{ flexDirection: "row", columnGap: theme.spacing.sm }}>
              {tabs.map((o) => (
                <Chip
                  key={o.key}
                  label={o.label}
                  selected={activeTab === o.key}
                  accessibilityRole="tab"
                  accessibilityLabel={`Section: ${o.label}`}
                  style={{ flex: 1, justifyContent: "center" }}
                  onPress={() => {
                    setActiveTab(o.key);
                    if (o.key === "income" || o.key === "expenses" || o.key === "payments") {
                      setActiveFinancialTab(o.key);
                    }
                  }}
                />
              ))}
            </View>
          ))}
        </View>
        {isTransactionTab ? (
          <FilterBar
            style={{ marginTop: theme.spacing.md }}
            contentStyle={{ paddingHorizontal: theme.spacing.lg }}
            sortLabel={sortLabel}
            onPress={() => setIsFilterSheetVisible(true)}
            filterCount={activeFilterCount}
          />
        ) : null}
        <View style={{ marginTop: theme.spacing.md }}>
          {activeTab === "bills" ? (
            <SiteBillsTab siteId={siteId} navigation={navigation} />
          ) : null}
          {activeTab === "payments" ? (
            <AppText
              variant="caption"
              tone="secondary"
              style={{ paddingHorizontal: theme.spacing.lg, paddingBottom: theme.spacing.sm }}
            >
              Add worker payments from each worker&apos;s page.
            </AppText>
          ) : null}
          {activeTab === "income" &&
            (visibleIncomeRows.length > 0
              ? visibleIncomeRows.map((row) => (
                  <React.Fragment key={row.id}>
                    <ListItem
                      style={card("success")}
                      leading={<RowIcon name="income" tone="success" />}
                      title={row.description || "Income"}
                      subtitle={[rowDate(row.date), row.paymentMode, row.paymentType]
                        .filter(Boolean)
                        .join(" · ")}
                      value={formatMoney(row.amount)}
                      valueTone="success"
                      onPress={() => handleOpenTransactionDetails({ type: "income", row })}
                    />
                  </React.Fragment>
                ))
              : emptyFor(
                  incomeRows.length,
                  "No income yet",
                  `No income recorded for ${monthName}. Tap + Income to add the first one.`,
                  "money",
                ))}
          {activeTab === "expenses" &&
            (visibleExpenseRows.length > 0
              ? visibleExpenseRows.map((row) => (
                  <React.Fragment key={row.id}>
                    <ListItem
                      style={card("error")}
                      leading={<RowIcon name="expense" tone="error" />}
                      title={row.description || row.category || "Expense"}
                      subtitle={[rowDate(row.date), row.category].filter(Boolean).join(" · ")}
                      value={formatMoney(row.amount)}
                      valueTone="error"
                      onPress={() => handleOpenTransactionDetails({ type: "expense", row })}
                    />
                  </React.Fragment>
                ))
              : emptyFor(
                  expenseRows.length,
                  "No expenses yet",
                  `No expenses recorded for ${monthName}. Tap + Expense to add the first one.`,
                  "money",
                ))}
          {activeTab === "payments" &&
            (visibleWorkerPayments.length > 0
              ? visibleWorkerPayments.map((row) => (
                  <React.Fragment key={row.id}>
                    <ListItem
                      title={row.workerName}
                      subtitle={[rowDate(row.date), row.paymentMode, row.paymentType, row.description]
                        .filter(Boolean)
                        .join(" · ")}
                      style={card("warning")}
                      leading={<Avatar name={row.workerName} />}
                      value={formatMoney(row.amount)}
                      valueTone="warning"
                      onPress={() => handleOpenTransactionDetails({ type: "payment", row })}
                    />
                  </React.Fragment>
                ))
              : emptyFor(
                  workerPayments.length,
                  "No worker payments",
                  `No payments to workers on this site in ${monthName}.`,
                  "workers",
                ))}
          {activeTab === "attendance" &&
            (attendanceByWorker.length > 0 ? (
              attendanceByWorker.map((w) => (
                <React.Fragment key={w.id}>
                  <ListItem
                    title={w.name}
                    style={card("neutral")}
                    leading={<Avatar name={w.name} />}
                    subtitle={`${w.present} ${w.present === 1 ? "day" : "days"} present${
                      w.absent > 0 ? `, ${w.absent} absent` : ""
                    }`}
                  />
                </React.Fragment>
              ))
            ) : (
              <EmptyState
                variant="no-data"
                iconName="attendance"
                title="No attendance yet"
                message={`No attendance marked on this site in ${monthName}.`}
              />
            ))}
          {activeTab === "workers" &&
            (siteWorkers.length > 0 ? (
              siteWorkers.map((worker) => (
                <React.Fragment key={worker.id}>
                  <ListItem
                    title={worker.name}
                    subtitle={worker.phone}
                    style={card("neutral")}
                    leading={<Avatar name={worker.name} />}
                    value={`${formatMoney(worker.dailyWage)} / day`}
                  />
                </React.Fragment>
              ))
            ) : (
              <EmptyState
                variant="no-data"
                iconName="workers"
                title="No workers yet"
                message="Workers appear here once attendance is marked for this site."
              />
            ))}
        </View>
      </ScrollView>
      {activeTab === "income" ? (
        <FAB
          label="Income"
          extended
          icon={<AppIcon name="add" size={22} color={theme.colors.onPrimary} />}
          onPress={handleOpenIncomeModal}
        />
      ) : null}
      {activeTab === "bills" ? <NewBillFab siteId={siteId} navigation={navigation} /> : null}
      {activeTab === "expenses" ? (
        <FAB
          label="Expense"
          extended
          icon={<AppIcon name="add" size={22} color={theme.colors.onPrimary} />}
          onPress={handleOpenExpenseModal}
        />
      ) : null}
      <SiteFormModal
        visible={isSiteEditModalVisible}
        site={site}
        siteTypes={siteTypes}
        onClose={() => setIsSiteEditModalVisible(false)}
        onSave={handleUpdateSite}
      />
      <SiteIncomeModal
        visible={isIncomeModalVisible}
        onClose={handleCloseIncomeModal}
        initialValues={
          editingIncome
            ? {
                amount: editingIncome.amount,
                date: editingIncome.date,
                paymentMode: editingIncome.paymentMode ?? null,
                paymentType: editingIncome.paymentType ?? null,
                description: editingIncome.description ?? null,
                billId: editingIncome.billId ?? null,
              }
            : null
        }
        billOptions={payableBills}
        defaultBillId={defaultBillId}
        onSave={handleSaveIncome}
      />
      <SiteExpenseModal
        visible={isExpenseModalVisible}
        onClose={handleCloseExpenseModal}
        initialValues={
          editingExpense
            ? {
                amount: editingExpense.amount,
                date: editingExpense.date,
                category: editingExpense.category ?? null,
                description: editingExpense.description ?? null,
              }
            : null
        }
        onSave={handleSaveExpense}
      />
      <TransactionDetailModal
        visible={isTransactionDetailsVisible}
        transaction={selectedTransaction}
        onClose={handleCloseTransactionDetails}
        onEdit={handleEditTransaction}
        onDelete={() => setIsDeleteConfirmVisible(true)}
        isDeleting={isDeletingTransaction}
      />
      <ConfirmModal
        visible={isDeleteConfirmVisible}
        title="Delete transaction?"
        message="This action cannot be undone."
        confirmLabel={isDeletingTransaction ? "Deleting..." : "Delete"}
        cancelLabel="Cancel"
        onConfirm={() => {
          handleDeleteTransaction().catch((error) => {
            console.error(error);
            showError("Could not delete transaction.");
          });
        }}
        onCancel={() => setIsDeleteConfirmVisible(false)}
        variant="destructive"
      />
      <ActionSheet
        visible={menuOpen}
        title="Site options"
        onClose={() => setMenuOpen(false)}
        options={[{ label: "Send statement", hint: "Income, expenses and payments for a period", onPress: () => setIsStatementModalVisible(true) }]}
      />
      <AccountStatementModal
        visible={isStatementModalVisible}
        onClose={() => setIsStatementModalVisible(false)}
        defaultPhone={site.clientPhone ?? ""}
        recipientLabel="Client phone"
        subjectName={site.name}
        currentMonth={selectedMonth}
        buildMessage={buildStatementMessage}
        onSendMessage={handleSendStatement}
      />
      <FilterBottomSheet
        visible={isFilterSheetVisible}
        onClose={() => setIsFilterSheetVisible(false)}
        title="Financial filters"
        hasActiveFilters={activeFilterCount > 0}
        onReset={handleResetFinancialFilters}
      >
        <SortOptionList
          value={financialSortKey}
          options={FINANCIAL_SORT_OPTIONS}
          onChange={(key: string) => setFinancialSortKey(key as FinancialSortKey)}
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
        {(activeFinancialTab === "income" || activeFinancialTab === "payments") && (
          <>
            <ChipGroup
              mode="multi"
              wrap
              label="Payment mode"
              value={financialModeFilter}
              onChange={setFinancialModeFilter}
              options={PAYMENT_MODES.map((item) => ({ key: item, label: item }))}
              chipLabelPrefix="Payment mode filter"
              style={styles.filterChipGroup}
            />
            <ChipGroup
              mode="multi"
              wrap
              label="Payment type"
              value={financialTypeFilter}
              onChange={setFinancialTypeFilter}
              options={PAYMENT_TYPES.map((item) => ({ key: item, label: item }))}
              chipLabelPrefix="Payment type filter"
              style={styles.filterChipGroup}
            />
          </>
        )}
        {activeFinancialTab === "expenses" && (
          <ChipGroup
            mode="multi"
            wrap
            label="Expense category"
            value={financialCategoryFilter}
            onChange={setFinancialCategoryFilter}
            options={EXPENSE_CATEGORIES.map((item) => ({ key: item, label: item }))}
            chipLabelPrefix="Expense category filter"
            style={styles.filterChipGroup}
          />
        )}
      </FilterBottomSheet>
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  clientPress: {
    flex: 1,
    paddingVertical: 4,
    flexDirection: "row",
    alignItems: "center",
    columnGap: 8,
  },
  dateRangeBar: {
    marginBottom: 0,
  },
  filterChipGroup: {
    marginBottom: 0,
  },
});

const getSiteStatusTone = (
  status: SiteStatus,
): ToneName => {
  if (status === "active") {
    return "success";
  }
  if (status === "completed") {
    return "primary";
  }
  return "warning";
};

const getSiteStatusLabel = (status: SiteStatus): string => {
  if (status === "on_hold") {
    return "On hold";
  }
  if (status === "active") {
    return "Active";
  }
  return "Completed";
};
