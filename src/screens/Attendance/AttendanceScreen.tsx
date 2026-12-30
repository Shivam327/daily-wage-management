import {
  AppButton,
  AppChip,
  AppChipGroup,
  AppContentContainer,
  AppHeader,
  AppIcon,
  AppInput,
  AppInsetDivider,
  AppModal,
  AppScreen,
  AppSectionCard,
  AppText,
  AttendanceRow,
  ConfirmModal,
  EmptyState,
  MonthSelector,
  showError,
  showSuccess,
  StatTile,
} from "@/components";
import type { Attendance, AttendanceStatus, Site, Worker } from "@/models";
import {
  AttendanceRepository,
  SiteRepository,
  WorkerRepository,
  type DailySummary,
  type SiteDailyCount,
  type SiteMonthlyCount,
  type WorkerDailyCount,
  type WorkerDailySite,
  type WorkerMonthlySite,
  type WorkerMonthlyStat,
} from "@/repositories";
import { useAppTheme } from "@/theme";
import { getCurrentMonth } from "@/utils/date";
import { useFocusEffect } from "@react-navigation/native";
import { addDays, format, isAfter, parseISO, startOfDay } from "date-fns";
import React from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";

const createDefaultStatusMap = (
  workers: Worker[],
): Record<string, AttendanceStatus> => {
  const statusMap: Record<string, AttendanceStatus> = {};
  workers.forEach((worker) => {
    statusMap[worker.id] = "absent";
  });
  return statusMap;
};

const getTodayDateString = (): string => format(new Date(), "yyyy-MM-dd");

const formatAttendanceDateLabel = (date: string): string => {
  try {
    return format(parseISO(date), "EEE, dd MMM yyyy");
  } catch {
    return date;
  }
};

type AttendanceTab = "site" | "worker";

type WorkerMonthDetailMap = Record<string, WorkerMonthlySite[]>;
type SiteMonthDetailMap = Record<string, WorkerMonthlyStat[]>;

export const AttendanceScreen: React.FC = () => {
  const { theme } = useAppTheme();
  const { height: screenHeight } = useWindowDimensions();
  const todayDate = React.useMemo(() => getTodayDateString(), []);
  const currentMonth = React.useMemo(() => getCurrentMonth(), []);
  const [activeTab, setActiveTab] = React.useState<AttendanceTab>("site");
  const [sites, setSites] = React.useState<Site[]>([]);
  const [workers, setWorkers] = React.useState<Worker[]>([]);
  const [todaySummary, setTodaySummary] = React.useState<DailySummary>({
    present: 0,
    absent: 0,
    totalCost: 0,
  });
  const [siteDayCounts, setSiteDayCounts] = React.useState<SiteDailyCount[]>(
    [],
  );
  const [siteMonthlyCounts, setSiteMonthlyCounts] = React.useState<
    SiteMonthlyCount[]
  >([]);
  const [workerDailyCounts, setWorkerDailyCounts] = React.useState<
    WorkerDailyCount[]
  >([]);
  const [selectedMonth, setSelectedMonth] =
    React.useState<string>(currentMonth);
  const [workerMonthlyStats, setWorkerMonthlyStats] = React.useState<
    WorkerMonthlyStat[]
  >([]);
  const [expandedSiteTodayId, setExpandedSiteTodayId] =
    React.useState<string>("");
  const [expandedSiteMonthId, setExpandedSiteMonthId] =
    React.useState<string>("");
  const [expandedWorkerTodayId, setExpandedWorkerTodayId] =
    React.useState<string>("");
  const [expandedWorkerMonthId, setExpandedWorkerMonthId] =
    React.useState<string>("");
  const [loadingSiteTodayId, setLoadingSiteTodayId] =
    React.useState<string>("");
  const [loadingSiteMonthId, setLoadingSiteMonthId] =
    React.useState<string>("");
  const [loadingWorkerTodayId, setLoadingWorkerTodayId] =
    React.useState<string>("");
  const [loadingWorkerMonthId, setLoadingWorkerMonthId] =
    React.useState<string>("");
  const [siteTodayDetailsBySiteId, setSiteTodayDetailsBySiteId] =
    React.useState<Record<string, Attendance[]>>({});
  const [siteMonthDetailsByKey, setSiteMonthDetailsByKey] =
    React.useState<SiteMonthDetailMap>({});
  const [workerTodayDetailsByWorkerId, setWorkerTodayDetailsByWorkerId] =
    React.useState<Record<string, WorkerDailySite[]>>({});
  const [workerMonthDetailsByKey, setWorkerMonthDetailsByKey] =
    React.useState<WorkerMonthDetailMap>({});
  const [isAttendanceModalVisible, setIsAttendanceModalVisible] =
    React.useState(false);
  const [modalSiteId, setModalSiteId] = React.useState<string>("");
  const [modalDate, setModalDate] = React.useState<string>(todayDate);
  const [statusByWorkerId, setStatusByWorkerId] = React.useState<
    Record<string, AttendanceStatus>
  >({});
  const [initialStatusByWorkerId, setInitialStatusByWorkerId] = React.useState<
    Record<string, AttendanceStatus>
  >({});
  const [workerSearchQuery, setWorkerSearchQuery] =
    React.useState<string>("");
  const [isDiscardConfirmVisible, setIsDiscardConfirmVisible] =
    React.useState<boolean>(false);
  const [isSavingAttendance, setIsSavingAttendance] =
    React.useState<boolean>(false);
  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = React.useState<boolean>(false);
  const modalDateLabel = React.useMemo(
    () => formatAttendanceDateLabel(modalDate),
    [modalDate],
  );
  const todayLabel = React.useMemo(
    () => formatAttendanceDateLabel(todayDate),
    [todayDate],
  );
  const isModalDateToday = modalDate === todayDate;
  const modalBodyMaxHeight = React.useMemo(() => {
    return Math.min(Math.max(screenHeight * 0.4, 240), 460);
  }, [screenHeight]);
  const hasUnsavedChanges = React.useMemo(() => {
    if (!isAttendanceModalVisible) {
      return false;
    }
    return workers.some((worker) => {
      const currentStatus = statusByWorkerId[worker.id] ?? "absent";
      const initialStatus = initialStatusByWorkerId[worker.id] ?? "absent";
      return currentStatus !== initialStatus;
    });
  }, [
    initialStatusByWorkerId,
    isAttendanceModalVisible,
    statusByWorkerId,
    workers,
  ]);
  const presentCount = React.useMemo(() => {
    return Object.values(statusByWorkerId).filter(
      (status) => status === "present",
    ).length;
  }, [statusByWorkerId]);
  const filteredWorkers = React.useMemo(() => {
    const query = workerSearchQuery.toLowerCase().trim();
    if (!query) {
      return workers;
    }
    return workers.filter((worker) =>
      worker.name.toLowerCase().includes(query),
    );
  }, [workers, workerSearchQuery]);
  const presentWorkers = React.useMemo(() => {
    return filteredWorkers.filter(
      (worker) => statusByWorkerId[worker.id] === "present",
    );
  }, [filteredWorkers, statusByWorkerId]);
  const availableWorkers = React.useMemo(() => {
    return filteredWorkers.filter(
      (worker) => statusByWorkerId[worker.id] !== "present",
    );
  }, [filteredWorkers, statusByWorkerId]);
  const workerNameById = React.useMemo(() => {
    const mapped = new Map<string, string>();
    workers.forEach((worker) => {
      mapped.set(worker.id, worker.name);
    });
    return mapped;
  }, [workers]);
  const siteCountMap = React.useMemo(() => {
    const mapped = new Map<string, SiteDailyCount>();
    siteDayCounts.forEach((row) => {
      mapped.set(row.siteId, row);
    });
    return mapped;
  }, [siteDayCounts]);
  const siteMonthlyCountMap = React.useMemo(() => {
    const mapped = new Map<string, SiteMonthlyCount>();
    siteMonthlyCounts.forEach((row) => {
      mapped.set(row.siteId, row);
    });
    return mapped;
  }, [siteMonthlyCounts]);
  const siteRows = React.useMemo(() => {
    return sites.map((site) => {
      const row = siteCountMap.get(site.id);
      return {
        siteId: site.id,
        siteName: site.name,
        present: row?.present ?? 0,
        absent: row?.absent ?? 0,
        wageCost: row?.wageCost ?? 0,
      };
    });
  }, [siteCountMap, sites]);
  const siteMonthlyRows = React.useMemo(() => {
    return sites.map((site) => {
      const row = siteMonthlyCountMap.get(site.id);
      return {
        siteId: site.id,
        siteName: site.name,
        present: row?.present ?? 0,
        absent: row?.absent ?? 0,
        wageCost: row?.wageCost ?? 0,
      };
    });
  }, [siteMonthlyCountMap, sites]);
  const attendedSiteRows = React.useMemo(() => {
    return siteRows.filter((row) => row.present + row.absent > 0);
  }, [siteRows]);
  const unmarkedSiteRows = React.useMemo(() => {
    return siteRows.filter((row) => row.present + row.absent === 0);
  }, [siteRows]);
  const hasAnySiteAttendanceToday = React.useMemo(() => {
    return siteRows.some((row) => row.present + row.absent > 0);
  }, [siteRows]);
  const hasAnyWorkerAttendanceToday = React.useMemo(() => {
    return workerDailyCounts.length > 0;
  }, [workerDailyCounts.length]);
  const hasAnyMonthlySiteAttendance = React.useMemo(() => {
    return siteMonthlyRows.some((row) => row.present + row.absent > 0);
  }, [siteMonthlyRows]);
  const hasAnyMonthlyWorkerAttendance = React.useMemo(() => {
    return workerMonthlyStats.length > 0;
  }, [workerMonthlyStats.length]);
  const loadScreenData = React.useCallback(async (): Promise<void> => {
    try {
      const [
        loadedSites,
        loadedWorkers,
        loadedSummary,
        loadedSiteCounts,
        loadedWorkerDailyCounts,
        loadedSiteMonthlyCounts,
        loadedWorkerStats,
      ] = await Promise.all([
        SiteRepository.list({ status: "active" }),
        WorkerRepository.list({ status: "active" }),
        AttendanceRepository.getDailySummary(todayDate),
        AttendanceRepository.getSiteDailyCounts(todayDate),
        AttendanceRepository.getWorkerDailyCounts(todayDate),
        AttendanceRepository.getSiteMonthlyCounts(selectedMonth),
        AttendanceRepository.getWorkerMonthlyStats(selectedMonth),
      ]);
      setSites(loadedSites);
      setWorkers(loadedWorkers);
      setTodaySummary(loadedSummary);
      setSiteDayCounts(loadedSiteCounts);
      setWorkerDailyCounts(loadedWorkerDailyCounts);
      setSiteMonthlyCounts(loadedSiteMonthlyCounts);
      setWorkerMonthlyStats(loadedWorkerStats);
      const fallbackSiteId = loadedSites[0]?.id ?? "";
      setModalSiteId((previous) => {
        if (!previous) {
          return fallbackSiteId;
        }
        const hasPrevious = loadedSites.some((site) => site.id === previous);
        return hasPrevious ? previous : fallbackSiteId;
      });
    } finally {
      setIsLoading(false);
    }
  }, [selectedMonth, todayDate]);
  const handleRefresh = React.useCallback(async (): Promise<void> => {
    setIsRefreshing(true);
    try {
      await loadScreenData();
    } finally {
      setIsRefreshing(false);
    }
  }, [loadScreenData]);
  useFocusEffect(
    React.useCallback(() => {
      loadScreenData().catch((error) => {
        console.error(error);
        showError("Could not load attendance data.");
      });
    }, [loadScreenData]),
  );
  React.useEffect(() => {
    setExpandedSiteMonthId("");
    setExpandedWorkerMonthId("");
  }, [selectedMonth]);
  React.useEffect(() => {
    if (!isAttendanceModalVisible || !modalSiteId) {
      return;
    }
    const loadModalAttendance = async (): Promise<void> => {
      const loadedRecords = await AttendanceRepository.listBySiteAndDate(
        modalSiteId,
        modalDate,
      );
      const defaultStatusMap = createDefaultStatusMap(workers);
      loadedRecords.forEach((record) => {
        defaultStatusMap[record.workerId] = record.status;
      });
      setStatusByWorkerId(defaultStatusMap);
      setInitialStatusByWorkerId(defaultStatusMap);
    };
    loadModalAttendance().catch((error) => {
      console.error(error);
      showError("Could not load existing attendance.");
    });
  }, [isAttendanceModalVisible, modalDate, modalSiteId, workers]);
  const handleOpenAttendanceModal = (siteId?: string): void => {
    if (workers.length === 0) {
      showError("Add workers to mark attendance.");
      return;
    }
    if (sites.length === 0) {
      showError("Add an active site to mark attendance.");
      return;
    }
    setModalDate(todayDate);
    setModalSiteId(siteId ?? modalSiteId ?? sites[0].id);
    setStatusByWorkerId(createDefaultStatusMap(workers));
    setInitialStatusByWorkerId(createDefaultStatusMap(workers));
    setWorkerSearchQuery("");
    setIsDiscardConfirmVisible(false);
    setIsAttendanceModalVisible(true);
  };
  const handleCloseModalImmediately = (): void => {
    setIsDiscardConfirmVisible(false);
    setIsAttendanceModalVisible(false);
  };
  const handleRequestCloseAttendanceModal = (): void => {
    if (!hasUnsavedChanges) {
      handleCloseModalImmediately();
      return;
    }
    setIsDiscardConfirmVisible(true);
  };
  const handleToggleWorkerPresence = (workerId: string): void => {
    setStatusByWorkerId((previous) => ({
      ...previous,
      [workerId]: previous[workerId] === "present" ? "absent" : "present",
    }));
  };
  const handleShiftModalDate = (dayStep: number): void => {
    if (dayStep > 0 && isModalDateToday) {
      return;
    }
    try {
      const shiftedDate = addDays(parseISO(modalDate), dayStep);
      if (isAfter(startOfDay(shiftedDate), startOfDay(new Date()))) {
        return;
      }
      setModalDate(format(shiftedDate, "yyyy-MM-dd"));
    } catch (error) {
      console.error(error);
      showError("Invalid date format.");
    }
  };
  const executeSaveAttendance = async (): Promise<void> => {
    if (isSavingAttendance) {
      return;
    }
    if (!modalSiteId) {
      showError("Please select a site.");
      return;
    }
    setIsSavingAttendance(true);
    try {
      const now = new Date().toISOString();
      await Promise.all(
        workers.map((worker) =>
          AttendanceRepository.upsert({
            id: `attendance-${worker.id}-${modalSiteId}-${modalDate}`,
            workerId: worker.id,
            siteId: modalSiteId,
            date: modalDate,
            status: statusByWorkerId[worker.id] ?? "absent",
            createdAt: now,
            updatedAt: now,
          }),
        ),
      );
      handleCloseModalImmediately();
      showSuccess("Attendance saved.");
      await loadScreenData();
    } catch (error) {
      console.error(error);
      showError("Could not save attendance.");
    } finally {
      setIsSavingAttendance(false);
    }
  };
  const handleSaveAttendance = async (): Promise<void> => {
    if (workers.length === 0) {
      showError("No workers available to save attendance.");
      return;
    }
    await executeSaveAttendance();
  };
  const getMonthDetailKey = (entityId: string): string =>
    `${selectedMonth}:${entityId}`;
  const handleToggleSiteTodayRow = async (siteId: string): Promise<void> => {
    if (expandedSiteTodayId === siteId) {
      setExpandedSiteTodayId("");
      return;
    }
    setExpandedSiteTodayId(siteId);
    if (siteTodayDetailsBySiteId[siteId]) {
      return;
    }
    setLoadingSiteTodayId(siteId);
    try {
      const details = await AttendanceRepository.listBySiteAndDate(
        siteId,
        todayDate,
      );
      setSiteTodayDetailsBySiteId((previous) => ({
        ...previous,
        [siteId]: details,
      }));
    } catch (error) {
      console.error(error);
      showError("Could not load site attendance details.");
    } finally {
      setLoadingSiteTodayId("");
    }
  };
  const handleToggleSiteMonthRow = async (siteId: string): Promise<void> => {
    if (expandedSiteMonthId === siteId) {
      setExpandedSiteMonthId("");
      return;
    }
    setExpandedSiteMonthId(siteId);
    const detailKey = getMonthDetailKey(siteId);
    if (siteMonthDetailsByKey[detailKey]) {
      return;
    }
    setLoadingSiteMonthId(siteId);
    try {
      const details = await AttendanceRepository.getSiteMonthlySummary(
        siteId,
        selectedMonth,
      );
      setSiteMonthDetailsByKey((previous) => ({
        ...previous,
        [detailKey]: details,
      }));
    } catch (error) {
      console.error(error);
      showError("Could not load monthly site details.");
    } finally {
      setLoadingSiteMonthId("");
    }
  };
  const handleToggleWorkerTodayRow = async (
    workerId: string,
  ): Promise<void> => {
    if (expandedWorkerTodayId === workerId) {
      setExpandedWorkerTodayId("");
      return;
    }
    setExpandedWorkerTodayId(workerId);
    if (workerTodayDetailsByWorkerId[workerId]) {
      return;
    }
    setLoadingWorkerTodayId(workerId);
    try {
      const details = await AttendanceRepository.getWorkerDailySites(
        workerId,
        todayDate,
      );
      setWorkerTodayDetailsByWorkerId((previous) => ({
        ...previous,
        [workerId]: details,
      }));
    } catch (error) {
      console.error(error);
      showError("Could not load worker site details.");
    } finally {
      setLoadingWorkerTodayId("");
    }
  };
  const handleToggleWorkerMonthRow = async (
    workerId: string,
  ): Promise<void> => {
    if (expandedWorkerMonthId === workerId) {
      setExpandedWorkerMonthId("");
      return;
    }
    setExpandedWorkerMonthId(workerId);
    const detailKey = getMonthDetailKey(workerId);
    if (workerMonthDetailsByKey[detailKey]) {
      return;
    }
    setLoadingWorkerMonthId(workerId);
    try {
      const details = await AttendanceRepository.getWorkerMonthlySites(
        workerId,
        selectedMonth,
      );
      setWorkerMonthDetailsByKey((previous) => ({
        ...previous,
        [detailKey]: details,
      }));
    } catch (error) {
      console.error(error);
      showError("Could not load monthly worker details.");
    } finally {
      setLoadingWorkerMonthId("");
    }
  };
  if (isLoading) {
    return (
      <AppScreen>
        <AppContentContainer>
          <AppHeader title="Attendance" subtitle={todayLabel} />
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
          </View>
        </AppContentContainer>
      </AppScreen>
    );
  }
  return (
    <AppScreen>
      <AppContentContainer>
        <AppHeader
          title="Attendance"
          subtitle={todayLabel}
          rightActions={[
            { icon: "add", onPress: () => handleOpenAttendanceModal() },
          ]}
        />
        <ScrollView
          style={styles.scrollContainer}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => {
                handleRefresh().catch((error) => {
                  console.error(error);
                  showError("Could not refresh attendance data.");
                });
              }}
              tintColor={theme.colors.primary}
            />
          }
        >
          <AppSectionCard title="Today's overview">
            <View style={styles.summaryGrid}>
              <StatTile
                label="Present"
                value={String(todaySummary.present)}
                icon="attendance"
                tint={theme.colors.success}
                style={styles.summaryTile}
              />
              <StatTile
                label="Absent"
                value={String(todaySummary.absent)}
                icon="close"
                tint={theme.colors.error}
                style={styles.summaryTile}
              />
            </View>
            <AppText
              variant="body"
              weight="semibold"
              style={styles.totalCostLabel}
            >
              Today wage cost: Rs {todaySummary.totalCost}
            </AppText>
          </AppSectionCard>
          <AppSectionCard
            title="Attendance view"
            headerRight={
              <AppButton
                title="Mark attendance"
                size="sm"
                onPress={() => handleOpenAttendanceModal()}
              />
            }
          >
            <AppChipGroup
              value={activeTab}
              onChange={(key: string) => setActiveTab(key as "site" | "worker")}
              chipAccessibilityRole="tab"
              chipLabelPrefix="Attendance view tab"
              options={[
                { key: "site", label: "By Site" },
                { key: "worker", label: "By Worker" },
              ]}
            />
          </AppSectionCard>
          <AppSectionCard
            title="Monthly period"
            headerRight={
              <MonthSelector
                month={selectedMonth}
                onChange={setSelectedMonth}
              />
            }
          >
            <AppText variant="caption" tone="secondary">
              Selected month applies to all monthly breakdown sections.
            </AppText>
          </AppSectionCard>
          {activeTab === "site" ? (
            <View>
              <AppSectionCard title="Site-wise today">
                {sites.length === 0 ? (
                  <EmptyState
                    title="No active sites"
                    message="Create an active site to mark attendance."
                    iconName="sites"
                  />
                ) : !hasAnySiteAttendanceToday ? (
                  <EmptyState
                    title="No attendance marked today"
                    message="Open attendance modal and save records."
                    iconName="attendance"
                    actionLabel="Mark attendance"
                    onActionPress={() => handleOpenAttendanceModal()}
                  />
                ) : (
                  <View>
                    {attendedSiteRows.map((row, rowIndex) => {
                      const details =
                        siteTodayDetailsBySiteId[row.siteId] ?? [];
                      return (
                        <View key={row.siteId}>
                          <TouchableOpacity
                            style={styles.siteRow}
                            onPress={() => {
                              handleToggleSiteTodayRow(row.siteId).catch(
                                (error) => {
                                  console.error(error);
                                  showError("Could not open site details.");
                                },
                              );
                            }}
                          >
                            <View style={styles.siteRowLeft}>
                              <AppText variant="body" weight="semibold">
                                {row.siteName}
                              </AppText>
                              <View style={styles.siteRowChips}>
                                <AppChip
                                  label={`P ${row.present}`}
                                  variant="status"
                                  tone="success"
                                />
                                <AppChip
                                  label={`A ${row.absent}`}
                                  variant="status"
                                  tone="danger"
                                />
                              </View>
                            </View>
                            <View style={styles.siteRowRight}>
                              <AppText variant="caption" tone="secondary">
                                Wage cost
                              </AppText>
                              <AppText variant="body" weight="semibold">
                                Rs {row.wageCost}
                              </AppText>
                            </View>
                          </TouchableOpacity>
                          {expandedSiteTodayId === row.siteId && (
                            <View style={styles.expandedContainer}>
                              {loadingSiteTodayId === row.siteId ? (
                                <ActivityIndicator
                                  size="small"
                                  color={theme.colors.primary}
                                />
                              ) : details.length === 0 ? (
                                <AppText variant="caption" tone="secondary">
                                  No worker records found for today.
                                </AppText>
                              ) : (
                                details.map((item) => (
                                  <View style={styles.detailRow} key={item.id}>
                                    <AppText variant="body">
                                      {workerNameById.get(item.workerId) ??
                                        "Unknown worker"}
                                    </AppText>
                                    <AppChip
                                      label={
                                        item.status === "present"
                                          ? "Present"
                                          : "Absent"
                                      }
                                      variant="status"
                                      tone={
                                        item.status === "present"
                                          ? "success"
                                          : "danger"
                                      }
                                    />
                                  </View>
                                ))
                              )}
                            </View>
                          )}
                          {rowIndex < attendedSiteRows.length - 1 && (
                            <AppInsetDivider inset={0} />
                          )}
                        </View>
                      );
                    })}
                    {unmarkedSiteRows.length > 0 && (
                      <View style={styles.unmarkedSection}>
                        <AppText
                          variant="caption"
                          tone="secondary"
                          style={styles.unmarkedLabel}
                        >
                          Not yet marked
                        </AppText>
                        {unmarkedSiteRows.map((row, rowIndex) => (
                          <View key={row.siteId}>
                            <TouchableOpacity
                              style={[styles.siteRow, styles.dimmedRow]}
                              onPress={() =>
                                handleOpenAttendanceModal(row.siteId)
                              }
                            >
                              <View style={styles.siteRowLeft}>
                                <AppText variant="body" weight="semibold">
                                  {row.siteName}
                                </AppText>
                                <AppText variant="caption" tone="secondary">
                                  No attendance saved today.
                                </AppText>
                              </View>
                              <View style={styles.siteRowRight}>
                                <AppButton
                                  title="Mark"
                                  size="sm"
                                  variant="secondary"
                                  onPress={() =>
                                    handleOpenAttendanceModal(row.siteId)
                                  }
                                />
                              </View>
                            </TouchableOpacity>
                            {rowIndex < unmarkedSiteRows.length - 1 && (
                              <AppInsetDivider inset={0} />
                            )}
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                )}
              </AppSectionCard>
              <AppSectionCard title="Monthly site breakdown">
                {!hasAnyMonthlySiteAttendance ? (
                  <EmptyState
                    title="No site stats"
                    message="No attendance records found for this month."
                    iconName="sites"
                  />
                ) : (
                  siteMonthlyRows
                    .filter((row) => row.present + row.absent > 0)
                    .map((row, rowIndex, filteredRows) => {
                      const detailKey = getMonthDetailKey(row.siteId);
                      const details = siteMonthDetailsByKey[detailKey] ?? [];
                      return (
                        <View key={row.siteId}>
                          <TouchableOpacity
                            style={styles.siteRow}
                            onPress={() => {
                              handleToggleSiteMonthRow(row.siteId).catch(
                                (error) => {
                                  console.error(error);
                                  showError(
                                    "Could not open monthly site details.",
                                  );
                                },
                              );
                            }}
                          >
                            <View style={styles.siteRowLeft}>
                              <AppText variant="body" weight="semibold">
                                {row.siteName}
                              </AppText>
                              <View style={styles.siteRowChips}>
                                <AppChip
                                  label={`P ${row.present}`}
                                  variant="status"
                                  tone="success"
                                />
                                <AppChip
                                  label={`A ${row.absent}`}
                                  variant="status"
                                  tone="danger"
                                />
                              </View>
                            </View>
                            <View style={styles.siteRowRight}>
                              <AppText variant="caption" tone="secondary">
                                Wage cost
                              </AppText>
                              <AppText variant="body" weight="semibold">
                                Rs {row.wageCost}
                              </AppText>
                            </View>
                          </TouchableOpacity>
                          {expandedSiteMonthId === row.siteId && (
                            <View style={styles.expandedContainer}>
                              {loadingSiteMonthId === row.siteId ? (
                                <ActivityIndicator
                                  size="small"
                                  color={theme.colors.primary}
                                />
                              ) : details.length === 0 ? (
                                <AppText variant="caption" tone="secondary">
                                  No worker records found for this month.
                                </AppText>
                              ) : (
                                details.map((item) => (
                                  <View
                                    style={styles.detailRow}
                                    key={item.workerId}
                                  >
                                    <View style={styles.detailRowLeft}>
                                      <AppText variant="body">
                                        {item.workerName}
                                      </AppText>
                                      <View style={styles.inlineChips}>
                                        <AppChip
                                          label={`P ${item.presentDays}`}
                                          variant="status"
                                          tone="success"
                                        />
                                        <AppChip
                                          label={`A ${item.absentDays}`}
                                          variant="status"
                                          tone="danger"
                                        />
                                      </View>
                                    </View>
                                    <AppText variant="caption" tone="secondary">
                                      Rs {item.totalEarned}
                                    </AppText>
                                  </View>
                                ))
                              )}
                            </View>
                          )}
                          {rowIndex < filteredRows.length - 1 && (
                            <AppInsetDivider inset={0} />
                          )}
                        </View>
                      );
                    })
                )}
              </AppSectionCard>
            </View>
          ) : (
            <View>
              <AppSectionCard title="Worker-wise today">
                {!hasAnyWorkerAttendanceToday ? (
                  <EmptyState
                    title="No worker attendance"
                    message="No worker attendance records found for today."
                    iconName="workers"
                  />
                ) : (
                  workerDailyCounts.map((row, rowIndex) => {
                    const details =
                      workerTodayDetailsByWorkerId[row.workerId] ?? [];
                    return (
                      <View key={row.workerId}>
                        <TouchableOpacity
                          style={styles.siteRow}
                          onPress={() => {
                            handleToggleWorkerTodayRow(row.workerId).catch(
                              (error) => {
                                console.error(error);
                                showError("Could not open worker details.");
                              },
                            );
                          }}
                        >
                          <View style={styles.siteRowLeft}>
                            <AppText variant="body" weight="semibold">
                              {row.workerName}
                            </AppText>
                            <View style={styles.siteRowChips}>
                              <AppChip
                                label={`P ${row.present}`}
                                variant="status"
                                tone="success"
                              />
                              <AppChip
                                label={`A ${row.absent}`}
                                variant="status"
                                tone="danger"
                              />
                              <AppChip
                                label={`${row.siteCount} sites`}
                                variant="status"
                                tone="primary"
                              />
                            </View>
                          </View>
                          <View style={styles.siteRowRight}>
                            <AppText variant="caption" tone="secondary">
                              Wage cost
                            </AppText>
                            <AppText variant="body" weight="semibold">
                              Rs {row.wageCost}
                            </AppText>
                          </View>
                        </TouchableOpacity>
                        {expandedWorkerTodayId === row.workerId && (
                          <View style={styles.expandedContainer}>
                            {loadingWorkerTodayId === row.workerId ? (
                              <ActivityIndicator
                                size="small"
                                color={theme.colors.primary}
                              />
                            ) : details.length === 0 ? (
                              <AppText variant="caption" tone="secondary">
                                No site records found for today.
                              </AppText>
                            ) : (
                              details.map((item) => (
                                <View
                                  style={styles.detailRow}
                                  key={`${row.workerId}-${item.siteId}`}
                                >
                                  <AppText variant="body">
                                    {item.siteName}
                                  </AppText>
                                  <AppChip
                                    label={
                                      item.status === "present"
                                        ? "Present"
                                        : "Absent"
                                    }
                                    variant="status"
                                    tone={
                                      item.status === "present"
                                        ? "success"
                                        : "danger"
                                    }
                                  />
                                </View>
                              ))
                            )}
                          </View>
                        )}
                        {rowIndex < workerDailyCounts.length - 1 && (
                          <AppInsetDivider inset={0} />
                        )}
                      </View>
                    );
                  })
                )}
              </AppSectionCard>
              <AppSectionCard title="Monthly worker breakdown">
                {!hasAnyMonthlyWorkerAttendance ? (
                  <EmptyState
                    title="No worker stats"
                    message="No attendance records found for this month."
                    iconName="workers"
                  />
                ) : (
                  workerMonthlyStats.map((row, rowIndex) => {
                    const detailKey = getMonthDetailKey(row.workerId);
                    const details = workerMonthDetailsByKey[detailKey] ?? [];
                    return (
                      <View key={row.workerId}>
                        <TouchableOpacity
                          style={styles.siteRow}
                          onPress={() => {
                            handleToggleWorkerMonthRow(row.workerId).catch(
                              (error) => {
                                console.error(error);
                                showError(
                                  "Could not open monthly worker details.",
                                );
                              },
                            );
                          }}
                        >
                          <View style={styles.siteRowLeft}>
                            <AppText variant="body" weight="semibold">
                              {row.workerName}
                            </AppText>
                            <View style={styles.siteRowChips}>
                              <AppChip
                                label={`P ${row.presentDays}`}
                                variant="status"
                                tone="success"
                              />
                              <AppChip
                                label={`A ${row.absentDays}`}
                                variant="status"
                                tone="danger"
                              />
                            </View>
                          </View>
                          <View style={styles.siteRowRight}>
                            <AppText variant="caption" tone="secondary">
                              Total earned
                            </AppText>
                            <AppText variant="body" weight="semibold">
                              Rs {row.totalEarned}
                            </AppText>
                          </View>
                        </TouchableOpacity>
                        {expandedWorkerMonthId === row.workerId && (
                          <View style={styles.expandedContainer}>
                            {loadingWorkerMonthId === row.workerId ? (
                              <ActivityIndicator
                                size="small"
                                color={theme.colors.primary}
                              />
                            ) : details.length === 0 ? (
                              <AppText variant="caption" tone="secondary">
                                No site records found for this month.
                              </AppText>
                            ) : (
                              details.map((item) => (
                                <View
                                  style={styles.detailRow}
                                  key={`${row.workerId}-${item.siteId}`}
                                >
                                  <View style={styles.detailRowLeft}>
                                    <AppText variant="body">
                                      {item.siteName}
                                    </AppText>
                                    <View style={styles.inlineChips}>
                                      <AppChip
                                        label={`P ${item.presentDays}`}
                                        variant="status"
                                        tone="success"
                                      />
                                      <AppChip
                                        label={`A ${item.absentDays}`}
                                        variant="status"
                                        tone="danger"
                                      />
                                    </View>
                                  </View>
                                  <AppText variant="caption" tone="secondary">
                                    Rs {item.totalEarned}
                                  </AppText>
                                </View>
                              ))
                            )}
                          </View>
                        )}
                        {rowIndex < workerMonthlyStats.length - 1 && (
                          <AppInsetDivider inset={0} />
                        )}
                      </View>
                    );
                  })
                )}
              </AppSectionCard>
            </View>
          )}
        </ScrollView>
        <AppModal
          visible={isAttendanceModalVisible}
          onRequestClose={handleRequestCloseAttendanceModal}
          variant="bottom"
        >
          <View style={[styles.modalContainer, { padding: theme.spacing.lg }]}>
            <AppText variant="subtitle" weight="semibold">
              Mark attendance
            </AppText>
            <View style={styles.modalSection}>
              <AppChipGroup
                label="Site"
                value={modalSiteId}
                onChange={setModalSiteId}
                options={sites.map((site) => ({
                  key: site.id,
                  label: site.name,
                }))}
              />
            </View>
            <View style={styles.modalSection}>
              <AppText variant="caption" tone="secondary">
                Date
              </AppText>
              <View style={styles.dateSelectorRow}>
                <TouchableOpacity
                  style={[
                    styles.dateActionButton,
                    {
                      borderColor: theme.colors.border,
                      backgroundColor: theme.colors.cardBackground,
                    },
                  ]}
                  onPress={() => handleShiftModalDate(-1)}
                >
                  <AppIcon name="back" />
                </TouchableOpacity>
                <View style={styles.dateLabelContainer}>
                  <AppText variant="body" weight="semibold">
                    {modalDateLabel}
                  </AppText>
                  <AppText variant="caption" tone="secondary">
                    {modalDate}
                  </AppText>
                  {!isModalDateToday && (
                    <View style={styles.todayChipWrap}>
                      <AppChip
                        label="Today"
                        onPress={() => setModalDate(todayDate)}
                      />
                    </View>
                  )}
                </View>
                <TouchableOpacity
                  style={[
                    styles.dateActionButton,
                    {
                      borderColor: theme.colors.border,
                      backgroundColor: theme.colors.cardBackground,
                    },
                    isModalDateToday && styles.monthSelectorButtonDisabled,
                  ]}
                  onPress={() => handleShiftModalDate(1)}
                  disabled={isModalDateToday}
                >
                  <AppIcon name="forward" />
                </TouchableOpacity>
              </View>
            </View>
            <View style={styles.modalSection}>
              <AppInput
                placeholder="Search workers..."
                value={workerSearchQuery}
                onChangeText={setWorkerSearchQuery}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
            <ScrollView
              style={[styles.modalBody, { maxHeight: modalBodyMaxHeight }]}
              contentContainerStyle={styles.modalBodyContent}
              keyboardShouldPersistTaps="handled"
            >
              {presentWorkers.length > 0 && (
                <View style={styles.workerSection}>
                  <View style={styles.sectionLabelRow}>
                    <AppChip
                      label={`Present (${presentWorkers.length})`}
                      variant="status"
                      tone="success"
                    />
                  </View>
                  {presentWorkers.map((worker) => (
                    <AttendanceRow
                      key={worker.id}
                      worker={worker}
                      isPresent={true}
                      onToggle={() => handleToggleWorkerPresence(worker.id)}
                    />
                  ))}
                </View>
              )}
              {availableWorkers.length > 0 && (
                <View style={styles.workerSection}>
                  <View style={styles.sectionLabelRow}>
                    <AppText variant="caption" tone="secondary">
                      Tap to mark present
                    </AppText>
                  </View>
                  {availableWorkers.map((worker) => (
                    <AttendanceRow
                      key={worker.id}
                      worker={worker}
                      isPresent={false}
                      onToggle={() => handleToggleWorkerPresence(worker.id)}
                    />
                  ))}
                </View>
              )}
              {filteredWorkers.length === 0 && workerSearchQuery.trim() && (
                <View style={styles.emptySearchWrap}>
                  <AppText variant="caption" tone="secondary">
                    No workers match "{workerSearchQuery.trim()}"
                  </AppText>
                </View>
              )}
            </ScrollView>
            <View style={styles.modalActions}>
              <AppButton
                title="Close"
                variant="secondary"
                onPress={handleRequestCloseAttendanceModal}
                style={styles.modalActionButton}
              />
              <AppButton
                title={
                  presentCount > 0
                    ? `Save (${presentCount} present)`
                    : "Save attendance"
                }
                loading={isSavingAttendance}
                onPress={() => {
                  handleSaveAttendance().catch((error) => {
                    console.error(error);
                    showError("Could not save attendance.");
                  });
                }}
                style={styles.modalActionButton}
                disabled={isSavingAttendance}
              />
            </View>
          </View>
        </AppModal>
        <ConfirmModal
          visible={isDiscardConfirmVisible}
          title="Discard changes?"
          message="You have unsaved attendance changes. Do you want to discard them?"
          confirmLabel="Discard"
          cancelLabel="Keep editing"
          variant="destructive"
          onConfirm={handleCloseModalImmediately}
          onCancel={() => setIsDiscardConfirmVisible(false)}
        />
      </AppContentContainer>
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 36,
  },
  summaryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  summaryTile: {
    width: "48%",
  },
  totalCostLabel: {
    marginTop: 10,
  },
  siteRow: {
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  siteRowLeft: {
    flex: 1,
  },
  siteRowChips: {
    marginTop: 6,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  siteRowRight: {
    alignItems: "flex-end",
  },
  dimmedRow: {
    opacity: 0.55,
  },
  unmarkedSection: {
    marginTop: 8,
  },
  unmarkedLabel: {
    marginBottom: 8,
  },
  monthSelectorButtonDisabled: {
    opacity: 0.45,
  },
  expandedContainer: {
    marginBottom: 10,
    paddingHorizontal: 8,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: "rgba(0,0,0,0.03)",
    gap: 8,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  detailRowLeft: {
    flex: 1,
  },
  inlineChips: {
    marginTop: 6,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  modalContainer: {
    width: "100%",
  },
  modalSection: {
    marginTop: 10,
  },
  dateSelectorRow: {
    marginTop: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  dateActionButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  dateLabelContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  todayChipWrap: {
    marginTop: 6,
  },
  workerSection: {
    marginBottom: 4,
  },
  sectionLabelRow: {
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  emptySearchWrap: {
    paddingVertical: 24,
    alignItems: "center",
  },
  modalBody: {
    marginTop: 6,
  },
  modalBodyContent: {
    paddingBottom: 8,
  },
  modalActions: {
    marginTop: 10,
    flexDirection: "row",
    gap: 8,
  },
  modalActionButton: {
    flex: 1,
  },
  loadingWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
