import {
  AccountStatementModal,
  AppFilterChipGroup,
  AppButton,
  AppChip,
  AppChipGroup,
  DateRangeBar,
  AppContentContainer,
  FilterBottomSheet,
  FilterTriggerChip,
  AppHeader,
  AppIcon,
  AppInsetDivider,
  AppScreen,
  AppSectionCard,
  AppText,
  ConfirmModal,
  EmptyState,
  MonthSelector,
  ProgressBar,
  showError,
  showSuccess,
  SiteExpenseModal,
  SiteFormModal,
  SiteIncomeModal,
  SortOptionList,
  StatTile,
  TransactionDetailModal,
  TransactionRow,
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
  SiteExpenseRepository,
  SiteIncomeRepository,
  SiteRepository,
  SiteTypeRepository,
  WorkerPaymentRepository,
  WorkerPaymentWithWorker,
} from "@/repositories";
import { AttendanceRepository } from "@/repositories/AttendanceRepository";
import { SiteSummaryBuilder } from "@/services";
import { useAppTheme } from "@/theme";
import {
  buildSiteExpenseStatement,
  buildSiteIncomeStatement,
  buildSitePaymentStatement,
  openWhatsAppWithMessage,
} from "@/utils/whatsapp";
import {
  addMonthsToMonthString,
  formatMonthLabel,
  getCurrentMonth,
} from "@/utils/date";
import { StackScreenProps } from "@react-navigation/stack";
import { format, parseISO } from "date-fns";
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  RefreshControl,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";

type SitesStackParamList = {
  SitesList: undefined;
  SiteDetail: { siteId: string };
};

type FinancialTab = "income" | "expenses" | "payments";
type OperationsTab = "attendance" | "workers";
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
type StatementScope = "current" | "previous" | "allTime";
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
  const [activeOperationsTab, setActiveOperationsTab] =
    useState<OperationsTab>("attendance");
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

  const loadSiteData = React.useCallback(async (): Promise<void> => {
    if (!siteId) {
      return;
    }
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
        loadedSummary,
      ] = await Promise.all([
        SiteRepository.getById(siteId),
        SiteTypeRepository.list(),
        SiteIncomeRepository.listBySite(siteId),
        SiteIncomeRepository.listBySiteAndMonth(siteId, selectedMonth),
        SiteExpenseRepository.listBySiteAndMonth(siteId, selectedMonth),
        WorkerPaymentRepository.listBySiteAndMonth(siteId, selectedMonth),
        AttendanceRepository.listBySiteAndMonth(siteId, selectedMonth),
        AttendanceRepository.listWorkersBySite(siteId),
        SiteSummaryBuilder.buildForMonth(siteId, selectedMonth),
      ]);
      setSite(loadedSite);
      setSiteTypes(loadedSiteTypes);
      setAllIncomeRows(allIncome);
      setIncomeRows(income);
      setExpenseRows(expenses);
      setWorkerPayments(payments);
      setAttendanceRows(siteAttendanceRows as AttendanceWithWorker[]);
      setSiteWorkers(workersForSite as SiteWorker[]);
      setSummary(loadedSummary);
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

  React.useEffect(() => {
    loadSiteData().catch((error) => {
      console.error(error);
      showError("Could not load site details.");
    });
  }, [loadSiteData]);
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
  const groupedAttendance = useMemo(() => {
    const grouped = new Map<
      string,
      {
        date: string;
        rows: AttendanceWithWorker[];
        counts: Record<AttendanceStatus, number>;
      }
    >();
    attendanceRows.forEach((row) => {
      if (row.status === "absent") {
        return;
      }
      if (!grouped.has(row.date)) {
        grouped.set(row.date, {
          date: row.date,
          rows: [],
          counts: { present: 0, absent: 0 },
        });
      }
      const day = grouped.get(row.date);
      if (!day) {
        return;
      }
      day.rows.push(row);
      day.counts[row.status] += 1;
    });
    return Array.from(grouped.values());
  }, [attendanceRows]);
  const visibleIncomeRows = useMemo(() => {
    return [...incomeRows]
      .filter((row) => row.date >= dateFrom && row.date <= dateTo)
      .filter((row) =>
        financialModeFilter.length > 0
          ? financialModeFilter.includes(row.paymentMode ?? "")
          : true,
      )
      .filter((row) =>
        financialTypeFilter.length > 0
          ? financialTypeFilter.includes(row.paymentType ?? "")
          : true,
      )
      .sort((rowA, rowB) => {
        if (financialSortKey === "date-asc") {
          return rowA.date.localeCompare(rowB.date);
        }
        if (financialSortKey === "amount-desc") {
          return rowB.amount - rowA.amount;
        }
        if (financialSortKey === "amount-asc") {
          return rowA.amount - rowB.amount;
        }
        return rowB.date.localeCompare(rowA.date);
      });
  }, [
    dateFrom,
    dateTo,
    financialModeFilter,
    financialSortKey,
    financialTypeFilter,
    incomeRows,
  ]);
  const visibleExpenseRows = useMemo(() => {
    return [...expenseRows]
      .filter((row) => row.date >= dateFrom && row.date <= dateTo)
      .filter((row) =>
        financialCategoryFilter.length > 0
          ? financialCategoryFilter.includes(row.category ?? "")
          : true,
      )
      .sort((rowA, rowB) => {
        if (financialSortKey === "date-asc") {
          return rowA.date.localeCompare(rowB.date);
        }
        if (financialSortKey === "amount-desc") {
          return rowB.amount - rowA.amount;
        }
        if (financialSortKey === "amount-asc") {
          return rowA.amount - rowB.amount;
        }
        return rowB.date.localeCompare(rowA.date);
      });
  }, [dateFrom, dateTo, expenseRows, financialCategoryFilter, financialSortKey]);
  const visibleWorkerPayments = useMemo(() => {
    return [...workerPayments]
      .filter((row) => row.date >= dateFrom && row.date <= dateTo)
      .filter((row) =>
        financialModeFilter.length > 0
          ? financialModeFilter.includes(row.paymentMode ?? "")
          : true,
      )
      .filter((row) =>
        financialTypeFilter.length > 0
          ? financialTypeFilter.includes(row.paymentType ?? "")
          : true,
      )
      .sort((rowA, rowB) => {
        if (financialSortKey === "date-asc") {
          return rowA.date.localeCompare(rowB.date);
        }
        if (financialSortKey === "amount-desc") {
          return rowB.amount - rowA.amount;
        }
        if (financialSortKey === "amount-asc") {
          return rowA.amount - rowB.amount;
        }
        return rowB.date.localeCompare(rowA.date);
      });
  }, [
    dateFrom,
    dateTo,
    financialModeFilter,
    financialSortKey,
    financialTypeFilter,
    workerPayments,
  ]);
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
          description: payload.description || null,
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
          description: payload.description || null,
          createdAt: now,
          updatedAt: now,
        });
        showSuccess("Income added.");
      }
      await loadSiteData();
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
    async (scope: StatementScope): Promise<string> => {
      if (!site) {
        return "Could not load statement.";
      }
      const targetMonth =
        scope === "previous"
          ? addMonthsToMonthString(selectedMonth, -1)
          : selectedMonth;
      const period =
        scope === "allTime" ? "All time" : formatMonthLabel(targetMonth);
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
          rows,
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
          rows,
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
        rows,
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

  if (isLoading) {
    return (
      <AppScreen>
        <AppContentContainer>
          <AppHeader
            title="Site"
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
  if (!site) {
    return (
      <AppScreen>
        <AppContentContainer>
          <AppHeader
            title="Site"
            leftIconName="back"
            onLeftPress={() => navigation.goBack()}
          />
          <AppText>Site not found.</AppText>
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
              showError("Could not refresh site details.");
            });
          }}
          tintColor={theme.colors.primary}
        />
      }
    >
      <AppContentContainer>
        <AppHeader
          title={site.name}
          leftIconName="back"
          onLeftPress={() => navigation.goBack()}
          rightActions={[
            {
              icon: "edit",
              onPress: () => setIsSiteEditModalVisible(true),
            },
            {
              icon: "phone",
              onPress: () => {
                handleCallClient().catch((error) => {
                  console.error(error);
                  showError("Could not open phone app.");
                });
              },
            },
          ]}
        />
        <AppSectionCard title="Summary">
          <View style={styles.summaryTopRow}>
            <View style={styles.contractBlock}>
              <AppText variant="caption" tone="secondary">
                Contract amount
              </AppText>
              <AppText variant="subtitle" weight="semibold">
                {site.contractAmount ? `Rs ${site.contractAmount}` : "Not set"}
              </AppText>
            </View>
            <AppChip
              label={getSiteStatusLabel(site.status)}
              variant="status"
              tone={getSiteStatusTone(site.status)}
            />
          </View>
          {site.contractAmount && site.contractAmount > 0 && (
            <View style={styles.progressWrap}>
              <ProgressBar
                label="Income collected"
                current={allTimeIncome}
                goal={site.contractAmount}
                tint={theme.colors.success}
              />
            </View>
          )}
          <MonthSelector month={selectedMonth} onChange={setSelectedMonth} />
          <View style={styles.clientRow}>
            <AppText variant="body" weight="semibold">
              {site.clientName}
            </AppText>
            {!!site.clientPhone && (
              <TouchableOpacity
                style={styles.clientPhoneRow}
                onPress={() => {
                  handleCallClient().catch((error) => {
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
                  {site.clientPhone}
                </AppText>
              </TouchableOpacity>
            )}
          </View>
          <View style={styles.summaryGrid}>
            <StatTile
              label="Income"
              value={`Rs ${summary.totalIncome}`}
              icon="money"
              tint={theme.colors.success}
              style={styles.summaryTile}
            />
            <StatTile
              label="Expenses"
              value={`Rs ${summary.totalExpenses}`}
              icon="money"
              tint={theme.colors.error}
              style={styles.summaryTile}
            />
            <StatTile
              label="Worker payments"
              value={`Rs ${summary.totalWorkerPayments}`}
              icon="workers"
              tint={theme.colors.warning}
              style={styles.summaryTile}
            />
            <StatTile
              label="Profit/Loss"
              value={`Rs ${summary.profitOrLoss}`}
              icon="insights"
              tint={
                summary.profitOrLoss < 0
                  ? theme.colors.error
                  : theme.colors.primary
              }
              style={styles.summaryTile}
            />
          </View>
        </AppSectionCard>
        <AppSectionCard title="Financials">
          <AppChipGroup
            value={activeFinancialTab}
            onChange={(key: string) =>
              setActiveFinancialTab(key as FinancialTab)
            }
            chipAccessibilityRole="tab"
            chipLabelPrefix="Financial tab"
            options={[
              { key: "income", label: "Income" },
              { key: "expenses", label: "Expenses" },
              { key: "payments", label: "Payments" },
            ]}
            style={styles.tabGroup}
          />
          <View style={styles.actions}>
            {activeFinancialTab === "income" && (
              <AppButton
                title="Add income"
                size="sm"
                onPress={handleOpenIncomeModal}
              />
            )}
            {activeFinancialTab === "expenses" && (
              <AppButton
                title="Add expense"
                size="sm"
                onPress={handleOpenExpenseModal}
              />
            )}
            {activeFinancialTab === "payments" && (
              <AppText variant="caption" tone="secondary">
                Add worker payments from each worker detail screen.
              </AppText>
            )}
          </View>
          <View style={styles.statementAction}>
            <AppButton
              title="Send statement"
              variant="secondary"
              size="sm"
              iconLeft={
                <AppIcon name="statement" size={14} color={theme.colors.primary} />
              }
              onPress={() => setIsStatementModalVisible(true)}
            />
            <FilterTriggerChip
              onPress={() => setIsFilterSheetVisible(true)}
              activeCount={activeFilterCount}
              label="Filters"
            />
          </View>
          {activeFinancialTab === "income" &&
            (visibleIncomeRows.length > 0 ? (
              visibleIncomeRows.map((row, index) => (
                <View key={row.id}>
                  <TransactionRow
                    type="income"
                    amount={row.amount}
                    date={row.date}
                    badge={[row.paymentMode, row.paymentType]
                      .filter(Boolean)
                      .join(" · ")}
                    description={row.description}
                    onPress={() =>
                      handleOpenTransactionDetails({ type: "income", row })
                    }
                  />
                  {index < visibleIncomeRows.length - 1 && (
                    <AppInsetDivider inset={0} />
                  )}
                </View>
              ))
            ) : (
              <EmptyState
                title="No income entries found"
                message="Try changing sort or filters, or add income entries."
                iconName="money"
              />
            ))}
          {activeFinancialTab === "expenses" &&
            (visibleExpenseRows.length > 0 ? (
              visibleExpenseRows.map((row, index) => (
                <View key={row.id}>
                  <TransactionRow
                    type="expense"
                    amount={row.amount}
                    date={row.date}
                    badge={row.category}
                    description={row.description}
                    onPress={() =>
                      handleOpenTransactionDetails({ type: "expense", row })
                    }
                  />
                  {index < visibleExpenseRows.length - 1 && (
                    <AppInsetDivider inset={0} />
                  )}
                </View>
              ))
            ) : (
              <EmptyState
                title="No expense entries found"
                message="Try changing sort or filters, or add expense entries."
                iconName="money"
              />
            ))}
          {activeFinancialTab === "payments" &&
            (visibleWorkerPayments.length > 0 ? (
              visibleWorkerPayments.map((row, index) => (
                <View key={row.id}>
                  <TransactionRow
                    type="payment"
                    amount={row.amount}
                    date={row.date}
                    badge={[row.paymentMode, row.paymentType]
                      .filter(Boolean)
                      .join(" · ")}
                    description={row.description}
                    workerName={row.workerName}
                    onPress={() =>
                      handleOpenTransactionDetails({ type: "payment", row })
                    }
                  />
                  {index < visibleWorkerPayments.length - 1 && (
                    <AppInsetDivider inset={0} />
                  )}
                </View>
              ))
            ) : (
              <EmptyState
                title="No payment entries found"
                message="Try changing sort or filters, or add worker payments."
                iconName="workers"
              />
            ))}
        </AppSectionCard>
        <AppSectionCard title="Operations">
          <AppChipGroup
            value={activeOperationsTab}
            onChange={(key: string) =>
              setActiveOperationsTab(key as OperationsTab)
            }
            chipAccessibilityRole="tab"
            chipLabelPrefix="Operations tab"
            options={[
              { key: "attendance", label: "Attendance" },
              { key: "workers", label: "Workers" },
            ]}
            style={styles.tabGroup}
          />
          {activeOperationsTab === "attendance" &&
            (groupedAttendance.length > 0 ? (
              groupedAttendance.map((group, groupIndex) => (
                <View key={group.date}>
                  <View style={styles.attendanceGroupHeader}>
                    <AppText variant="body" weight="semibold">
                      {format(parseISO(group.date), "EEE, dd MMM yyyy")}
                    </AppText>
                    {/* <AppText variant="caption" tone="secondary">
                      P {group.counts.present} | A {group.counts.absent}
                    </AppText> */}
                  </View>
                  {group.rows.map((row, index) => (
                    <View key={row.id} style={styles.attendanceItem}>
                      <AppText variant="caption">{row.workerName}</AppText>
                      <AppChip
                        label={getAttendanceStatusLabel(row.status)}
                        variant="status"
                        tone={getAttendanceStatusTone(row.status)}
                      />
                      {index < group.rows.length - 1 && (
                        <AppInsetDivider inset={0} />
                      )}
                    </View>
                  ))}
                  {groupIndex < groupedAttendance.length - 1 && (
                    <AppInsetDivider inset={0} />
                  )}
                </View>
              ))
            ) : (
              <EmptyState
                title="No attendance entries"
                message="No attendance records for this month."
                iconName="attendance"
              />
            ))}
          {activeOperationsTab === "workers" &&
            (siteWorkers.length > 0 ? (
              siteWorkers.map((worker, index) => (
                <View key={worker.id}>
                  <View style={styles.siteWorkerRow}>
                    <View style={styles.siteWorkerAvatar}>
                      <AppText variant="caption" weight="semibold">
                        {worker.name.charAt(0).toUpperCase()}
                      </AppText>
                    </View>
                    <View style={styles.siteWorkerInfo}>
                      <AppText variant="body" weight="semibold">
                        {worker.name}
                      </AppText>
                      <AppText variant="caption" tone="secondary">
                        {worker.phone}
                      </AppText>
                    </View>
                    <AppText variant="caption" tone="secondary">
                      Rs {worker.dailyWage}
                    </AppText>
                  </View>
                  {index < siteWorkers.length - 1 && (
                    <AppInsetDivider inset={0} />
                  )}
                </View>
              ))
            ) : (
              <EmptyState
                title="No workers found"
                message="No workers have attendance records for this site yet."
                iconName="workers"
              />
            ))}
        </AppSectionCard>
      </AppContentContainer>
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
              }
            : null
        }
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
      <AccountStatementModal
        visible={isStatementModalVisible}
        onClose={() => setIsStatementModalVisible(false)}
        defaultPhone={site.clientPhone ?? ""}
        recipientLabel="Client phone"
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
        <DateRangeBar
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
            <AppFilterChipGroup
              label="Payment mode"
              selectedKeys={financialModeFilter}
              onChange={setFinancialModeFilter}
              options={PAYMENT_MODES.map((item) => ({ key: item, label: item }))}
              chipLabelPrefix="Payment mode filter"
              style={styles.filterChipGroup}
            />
            <AppFilterChipGroup
              label="Payment type"
              selectedKeys={financialTypeFilter}
              onChange={setFinancialTypeFilter}
              options={PAYMENT_TYPES.map((item) => ({ key: item, label: item }))}
              chipLabelPrefix="Payment type filter"
              style={styles.filterChipGroup}
            />
          </>
        )}
        {activeFinancialTab === "expenses" && (
          <AppFilterChipGroup
            label="Expense category"
            selectedKeys={financialCategoryFilter}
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
  summaryTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  contractBlock: {
    flex: 1,
    marginRight: 10,
  },
  progressWrap: {
    marginTop: 10,
  },
  clientRow: {
    marginTop: 10,
    marginBottom: 10,
  },
  clientPhoneRow: {
    marginTop: 4,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  summaryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  summaryTile: {
    width: "48%",
  },
  tabGroup: {
    marginBottom: 12,
    justifyContent: "center",
  },
  actions: {
    marginBottom: 12,
    alignItems: "center",
  },
  statementAction: {
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  dateRangeBar: {
    marginBottom: 0,
  },
  filterChipGroup: {
    marginBottom: 0,
  },
  attendanceGroupHeader: {
    paddingVertical: 10,
  },
  attendanceItem: {
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  siteWorkerRow: {
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
  },
  siteWorkerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  siteWorkerInfo: {
    flex: 1,
  },
  loadingWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});

const getSiteStatusTone = (
  status: SiteStatus,
): "default" | "primary" | "success" | "warning" | "danger" => {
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

const getAttendanceStatusTone = (
  status: AttendanceStatus,
): "default" | "primary" | "success" | "warning" | "danger" => {
  if (status === "present") {
    return "success";
  }
  return "danger";
};

const getAttendanceStatusLabel = (status: AttendanceStatus): string => {
  if (status === "present") {
    return "Present";
  }
  return "Absent";
};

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
