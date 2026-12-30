import {
  AppButton,
  AppIcon,
  AppInput,
  AppInsetDivider,
  AppScreen,
  AppText,
  AttendanceRow,
  SelectField,
  ConfirmModal,
  DateField,
  DetailLine,
  EmptyState,
  ErrorState,
  ExpandableRow,
  FAB,
  FormSheet,
  ListItem,
  PeriodPicker,
  ScreenHeader,
  SectionHeader,
  SegmentedControl,
  showError,
  showInfo,
  Skeleton,
  SummaryCard,
} from "@/components";
import { inTransaction } from "@/db/migrations";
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
import { formatMoney } from "@/utils/formatters";
import { formatMonthLabel, getCurrentMonth } from "@/utils/date";
import { useFocusEffect } from "@react-navigation/native";
import { format, parseISO } from "date-fns";
import React from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";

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
    return format(parseISO(date), "EEEE, d MMMM yyyy");
  } catch {
    return date;
  }
};

type AttendanceTab = "site" | "worker";

type WorkerMonthDetailMap = Record<string, WorkerMonthlySite[]>;
type SiteMonthDetailMap = Record<string, WorkerMonthlyStat[]>;

export const AttendanceScreen: React.FC = () => {
  const { theme } = useAppTheme();
  // Recomputed on each render so the screen does not go stale across midnight.
  const todayDate = getTodayDateString();
  const currentMonth = getCurrentMonth();
  const [activeTab, setActiveTab] = React.useState<AttendanceTab>("site");
  const workersRef = React.useRef<Worker[]>([]);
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
  const [workerSearchQuery, setWorkerSearchQuery] = React.useState<string>("");
  const [isDiscardConfirmVisible, setIsDiscardConfirmVisible] =
    React.useState<boolean>(false);
  const [isSavingAttendance, setIsSavingAttendance] =
    React.useState<boolean>(false);
  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = React.useState<boolean>(false);
  const [loadError, setLoadError] = React.useState<boolean>(false);
  const [saveSummary, setSaveSummary] = React.useState<{
    title: string;
    summary: string;
  } | null>(null);
  const todayLabel = React.useMemo(
    () => formatAttendanceDateLabel(todayDate),
    [todayDate],
  );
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
      workersRef.current = loadedWorkers;
      setWorkers(loadedWorkers);
      // absent rows are not stored: absent = active workers - present
      setTodaySummary({
        ...loadedSummary,
        absent: Math.max(0, loadedWorkers.length - loadedSummary.present),
      });
      setSiteDayCounts(loadedSiteCounts);
      setWorkerDailyCounts(loadedWorkerDailyCounts);
      setSiteMonthlyCounts(loadedSiteMonthlyCounts);
      setWorkerMonthlyStats(loadedWorkerStats);
      setSiteTodayDetailsBySiteId({});
      setSiteMonthDetailsByKey({});
      setWorkerTodayDetailsByWorkerId({});
      setWorkerMonthDetailsByKey({});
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
      loadScreenData()
        .then(() => setLoadError(false))
        .catch((error) => {
          console.error(error);
          setLoadError(true);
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
    let cancelled = false;
    const loadModalAttendance = async (): Promise<void> => {
      const loadedRecords = await AttendanceRepository.listBySiteAndDate(
        modalSiteId,
        modalDate,
      );
      if (cancelled) {
        return;
      }
      const defaultStatusMap = createDefaultStatusMap(workersRef.current);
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
    return () => {
      cancelled = true;
    };
    // workers read via ref: focus reloads must not discard unsaved toggles.
  }, [isAttendanceModalVisible, modalDate, modalSiteId]);
  const handleOpenAttendanceModal = (siteId?: string): void => {
    if (workers.length === 0) {
      showError("Add workers to mark attendance.");
      return;
    }
    if (sites.length === 0) {
      showError("Add an active site to mark attendance.");
      return;
    }
    setModalDate(getTodayDateString());
    setModalSiteId(siteId ?? modalSiteId ?? sites[0].id);
    setStatusByWorkerId(createDefaultStatusMap(workers));
    setInitialStatusByWorkerId(createDefaultStatusMap(workers));
    setWorkerSearchQuery("");
    setSaveSummary(null);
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
    if (statusByWorkerId[workerId] !== "present") {
      // Warn only; a worker may legitimately split a day across sites.
      AttendanceRepository.getWorkerDailySites(workerId, modalDate)
        .then((rows) => {
          const other = rows.find(
            (row) => row.siteId !== modalSiteId && row.status === "present",
          );
          if (other) {
            showInfo(
              `${workerNameById.get(workerId) ?? "Worker"} is already present at ${other.siteName} on this date.`,
            );
          }
        })
        .catch((error) => console.error(error));
    }
    setStatusByWorkerId((previous) => ({
      ...previous,
      [workerId]: previous[workerId] === "present" ? "absent" : "present",
    }));
  };
  const handleMarkAllPresent = (): void => {
    setStatusByWorkerId(
      Object.fromEntries(
        workers.map((worker) => [worker.id, "present" as AttendanceStatus]),
      ),
    );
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
      // Only present rows are stored; absent = no row.
      await inTransaction(async () => {
        for (const worker of workers) {
          if (statusByWorkerId[worker.id] === "present") {
            await AttendanceRepository.upsert({
              id: `attendance-${worker.id}-${modalSiteId}-${modalDate}`,
              workerId: worker.id,
              siteId: modalSiteId,
              date: modalDate,
              status: "present",
              createdAt: now,
              updatedAt: now,
            });
          } else {
            await AttendanceRepository.delete(
              worker.id,
              modalSiteId,
              modalDate,
            );
          }
        }
      });
      const presentWorkersNow = workers.filter(
        (worker) => statusByWorkerId[worker.id] === "present",
      );
      const wageCost = presentWorkersNow.reduce(
        (sum, worker) => sum + worker.dailyWage,
        0,
      );
      setSaveSummary({
        title: "Attendance saved",
        summary: `${presentWorkersNow.length} present, ${formatMoney(wageCost)} wage cost on ${formatAttendanceDateLabel(modalDate)}`,
      });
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
  const toggleDetailRow = async <T,>(
    id: string,
    expandedId: string,
    setExpandedId: (value: string) => void,
    cache: Record<string, T>,
    setCache: React.Dispatch<React.SetStateAction<Record<string, T>>>,
    setLoadingId: (value: string) => void,
    cacheKey: string,
    fetcher: () => Promise<T>,
    errorMessage: string,
  ): Promise<void> => {
    if (expandedId === id) {
      setExpandedId("");
      return;
    }
    setExpandedId(id);
    if (cache[cacheKey]) {
      return;
    }
    setLoadingId(id);
    try {
      const details = await fetcher();
      setCache((previous) => ({ ...previous, [cacheKey]: details }));
    } catch (error) {
      console.error(error);
      showError(errorMessage);
    } finally {
      setLoadingId("");
    }
  };
  const handleToggleSiteTodayRow = (siteId: string): Promise<void> =>
    toggleDetailRow(
      siteId,
      expandedSiteTodayId,
      setExpandedSiteTodayId,
      siteTodayDetailsBySiteId,
      setSiteTodayDetailsBySiteId,
      setLoadingSiteTodayId,
      siteId,
      () => AttendanceRepository.listBySiteAndDate(siteId, todayDate),
      "Could not load site attendance details.",
    );
  const handleToggleSiteMonthRow = (siteId: string): Promise<void> =>
    toggleDetailRow(
      siteId,
      expandedSiteMonthId,
      setExpandedSiteMonthId,
      siteMonthDetailsByKey,
      setSiteMonthDetailsByKey,
      setLoadingSiteMonthId,
      getMonthDetailKey(siteId),
      () => AttendanceRepository.getSiteMonthlySummary(siteId, selectedMonth),
      "Could not load monthly site details.",
    );
  const handleToggleWorkerTodayRow = (workerId: string): Promise<void> =>
    toggleDetailRow(
      workerId,
      expandedWorkerTodayId,
      setExpandedWorkerTodayId,
      workerTodayDetailsByWorkerId,
      setWorkerTodayDetailsByWorkerId,
      setLoadingWorkerTodayId,
      workerId,
      () => AttendanceRepository.getWorkerDailySites(workerId, todayDate),
      "Could not load worker site details.",
    );
  const handleToggleWorkerMonthRow = (workerId: string): Promise<void> =>
    toggleDetailRow(
      workerId,
      expandedWorkerMonthId,
      setExpandedWorkerMonthId,
      workerMonthDetailsByKey,
      setWorkerMonthDetailsByKey,
      setLoadingWorkerMonthId,
      getMonthDetailKey(workerId),
      () => AttendanceRepository.getWorkerMonthlySites(workerId, selectedMonth),
      "Could not load monthly worker details.",
    );
  const markedToday = hasAnySiteAttendanceToday || hasAnyWorkerAttendanceToday;
  const renderGroup = (children: React.ReactNode): React.ReactElement => (
    <View
      style={[
        styles.group,
        {
          borderRadius: theme.radius.md,
          borderColor: theme.colors.border,
        },
      ]}
    >
      {React.Children.toArray(children).map((child, index) => (
        <View key={index}>
          {index > 0 ? <AppInsetDivider inset={0} /> : null}
          {child}
        </View>
      ))}
    </View>
  );
  const openFailed = (message: string) => (error: unknown) => {
    console.error(error);
    showError(message);
  };
  const statusDetail = (
    label: string,
    status: AttendanceStatus,
    key: string,
  ) => (
    <DetailLine
      key={key}
      label={label}
      status={
        status === "present"
          ? { label: "Present", tone: "success" }
          : { label: "Absent", tone: "neutral" }
      }
    />
  );
  const siteTodayList = (
    <>
      {sites.length === 0 ? (
        <EmptyState
          title="No active sites"
          message="Add a site first, then you can mark attendance."
          iconName="sites"
        />
      ) : !hasAnySiteAttendanceToday ? (
        <EmptyState
          title="Not marked yet"
          message="Mark who came to work today with the Mark attendance button below."
          iconName="attendance"
        />
      ) : (
        renderGroup(
          attendedSiteRows.map((row) => (
            <ExpandableRow
              key={row.siteId}
              title={row.siteName}
              subtitle={`${row.present} present`}
              value={formatMoney(row.wageCost)}
              expanded={expandedSiteTodayId === row.siteId}
              loading={loadingSiteTodayId === row.siteId}
              onPress={() => {
                handleToggleSiteTodayRow(row.siteId).catch(
                  openFailed("Could not open site details."),
                );
              }}
            >
              {(siteTodayDetailsBySiteId[row.siteId] ?? []).length === 0 ? (
                <AppText variant="caption" tone="secondary">
                  No worker records found for today.
                </AppText>
              ) : (
                (siteTodayDetailsBySiteId[row.siteId] ?? []).map((item) =>
                  statusDetail(
                    workerNameById.get(item.workerId) ?? "Unknown worker",
                    item.status,
                    item.id,
                  ),
                )
              )}
            </ExpandableRow>
          )),
        )
      )}
      {sites.length > 0 &&
      unmarkedSiteRows.length > 0 &&
      hasAnySiteAttendanceToday ? (
        <>
          <SectionHeader title="Not marked today" />
          {renderGroup(
            unmarkedSiteRows.map((row) => (
              <ListItem
                key={row.siteId}
                title={row.siteName}
                subtitle="No attendance yet"
                onPress={() => handleOpenAttendanceModal(row.siteId)}
                value={
                  <AppButton
                    title="Mark"
                    size="md"
                    variant="secondary"
                    onPress={() => handleOpenAttendanceModal(row.siteId)}
                  />
                }
              />
            )),
          )}
        </>
      ) : null}
    </>
  );
  const siteMonthList = !hasAnyMonthlySiteAttendance ? (
    <EmptyState
      title="No attendance this month"
      message="Attendance you mark will show up here by site."
      iconName="sites"
    />
  ) : (
    renderGroup(
      siteMonthlyRows
        .filter((row) => row.present + row.absent > 0)
        .map((row) => {
          const details =
            siteMonthDetailsByKey[getMonthDetailKey(row.siteId)] ?? [];
          return (
            <ExpandableRow
              key={row.siteId}
              title={row.siteName}
              subtitle={`${row.present} days present`}
              value={formatMoney(row.wageCost)}
              expanded={expandedSiteMonthId === row.siteId}
              loading={loadingSiteMonthId === row.siteId}
              onPress={() => {
                handleToggleSiteMonthRow(row.siteId).catch(
                  openFailed("Could not open monthly site details."),
                );
              }}
            >
              {details.length === 0 ? (
                <AppText variant="caption" tone="secondary">
                  No worker records found for this month.
                </AppText>
              ) : (
                details.map((item) => (
                  <DetailLine
                    key={item.workerId}
                    label={item.workerName}
                    sublabel={`${item.presentDays} days present`}
                    right={formatMoney(item.totalEarned)}
                  />
                ))
              )}
            </ExpandableRow>
          );
        }),
    )
  );
  const workerTodayList = !hasAnyWorkerAttendanceToday ? (
    <EmptyState
      title="Not marked yet"
      message="Mark who came to work today with the Mark attendance button below."
      iconName="workers"
    />
  ) : (
    renderGroup(
      workerDailyCounts.map((row) => {
        const details = workerTodayDetailsByWorkerId[row.workerId] ?? [];
        return (
          <ExpandableRow
            key={row.workerId}
            title={row.workerName}
            subtitle={`${row.present} present at ${row.siteCount} ${row.siteCount === 1 ? "site" : "sites"}`}
            value={formatMoney(row.wageCost)}
            expanded={expandedWorkerTodayId === row.workerId}
            loading={loadingWorkerTodayId === row.workerId}
            onPress={() => {
              handleToggleWorkerTodayRow(row.workerId).catch(
                openFailed("Could not open worker details."),
              );
            }}
          >
            {details.length === 0 ? (
              <AppText variant="caption" tone="secondary">
                No site records found for today.
              </AppText>
            ) : (
              details.map((item) =>
                statusDetail(
                  item.siteName,
                  item.status,
                  `${row.workerId}-${item.siteId}`,
                ),
              )
            )}
          </ExpandableRow>
        );
      }),
    )
  );
  const workerMonthList = !hasAnyMonthlyWorkerAttendance ? (
    <EmptyState
      title="No attendance this month"
      message="Attendance you mark will show up here by worker."
      iconName="workers"
    />
  ) : (
    renderGroup(
      workerMonthlyStats.map((row) => {
        const details =
          workerMonthDetailsByKey[getMonthDetailKey(row.workerId)] ?? [];
        return (
          <ExpandableRow
            key={row.workerId}
            title={row.workerName}
            subtitle={`${row.presentDays} days present`}
            value={formatMoney(row.totalEarned)}
            expanded={expandedWorkerMonthId === row.workerId}
            loading={loadingWorkerMonthId === row.workerId}
            onPress={() => {
              handleToggleWorkerMonthRow(row.workerId).catch(
                openFailed("Could not open monthly worker details."),
              );
            }}
          >
            {details.length === 0 ? (
              <AppText variant="caption" tone="secondary">
                No site records found for this month.
              </AppText>
            ) : (
              details.map((item) => (
                <DetailLine
                  key={`${row.workerId}-${item.siteId}`}
                  label={item.siteName}
                  sublabel={`${item.presentDays} days present`}
                  right={formatMoney(item.totalEarned)}
                />
              ))
            )}
          </ExpandableRow>
        );
      }),
    )
  );
  if (isLoading) {
    return (
      <AppScreen>
        <ScreenHeader title="Attendance" subtitle={todayLabel} />
        <View
          style={[
            styles.skeletons,
            { padding: theme.spacing.lg, rowGap: theme.spacing.md },
          ]}
        >
          <Skeleton height={44} />
          <Skeleton height={96} />
          <Skeleton height={64} />
          <Skeleton height={64} />
          <Skeleton height={64} />
        </View>
      </AppScreen>
    );
  }
  if (loadError) {
    return (
      <AppScreen>
        <ScreenHeader title="Attendance" subtitle={todayLabel} />
        <ErrorState
          message="Could not load attendance data."
          onRetry={() => {
            loadScreenData()
              .then(() => setLoadError(false))
              .catch((error) => {
                console.error(error);
                showError("Could not load attendance data.");
              });
          }}
        />
      </AppScreen>
    );
  }
  return (
    <AppScreen>
      <ScreenHeader title="Attendance" subtitle={todayLabel} />
      <View
        style={{
          paddingHorizontal: theme.spacing.lg,
          paddingBottom: theme.spacing.sm,
          rowGap: theme.spacing.sm,
          backgroundColor: theme.colors.surface0,
        }}
      >
        <SegmentedControl
          value={activeTab}
          onChange={(key) => setActiveTab(key as AttendanceTab)}
          options={[
            { value: "site", label: "By site" },
            { value: "worker", label: "By worker" },
          ]}
        />
      </View>
      <ScrollView
        style={styles.scrollContainer}
        contentContainerStyle={{
          paddingHorizontal: theme.spacing.lg,
          paddingBottom: 96, // clears the extended FAB (56 + 16 margin + 24)
          rowGap: theme.spacing.md,
        }}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => {
              handleRefresh().catch(
                openFailed("Could not refresh attendance data."),
              );
            }}
            tintColor={theme.colors.primary}
          />
        }
      >
        <SummaryCard
          label="Wage cost today"
          value={formatMoney(todaySummary.totalCost)}
          stats={[
            {
              label: "Present",
              value: String(todaySummary.present),
              tone: todaySummary.present > 0 ? "success" : "primary",
            },
            markedToday
              ? { label: "Absent", value: String(todaySummary.absent) }
              : { label: "Today", value: "Not marked yet", tone: "secondary" },
          ]}
        />
        <SectionHeader title="Today" />
        {activeTab === "site" ? siteTodayList : workerTodayList}
        <SectionHeader title={`${formatMonthLabel(selectedMonth)} totals`} />
        <PeriodPicker
          mode="month"
          month={selectedMonth}
          onChange={setSelectedMonth}
          disableFuture
        />
        {activeTab === "site" ? siteMonthList : workerMonthList}
      </ScrollView>
      <FAB
        label="Mark attendance"
        extended
        icon={<AppIcon name="add" size={24} color={theme.colors.onPrimary} />}
        onPress={() => handleOpenAttendanceModal()}
      />
      <FormSheet
        visible={isAttendanceModalVisible}
        title="Mark attendance"
        onClose={
          saveSummary
            ? handleCloseModalImmediately
            : handleRequestCloseAttendanceModal
        }
        onSave={() => {
          handleSaveAttendance().catch(
            openFailed("Could not save attendance."),
          );
        }}
        saving={isSavingAttendance}
        saveDisabled={isSavingAttendance}
        saveLabel={
          presentCount > 0
            ? `Save (${presentCount} present)`
            : "Save attendance"
        }
        cancelLabel="Close"
        success={saveSummary ?? undefined}
      >
        <View style={{ rowGap: theme.spacing.md }}>
          <SelectField
            label="Site"
            value={modalSiteId || null}
            onChange={(key) => setModalSiteId(key ?? "")}
            options={sites.map((site) => ({ key: site.id, label: site.name }))}
          />
          <DateField
            label="Date"
            value={modalDate}
            onChange={setModalDate}
            maxDate={todayDate}
          />
          <View style={styles.summaryRow}>
            <AppText variant="body" weight="semibold">
              {`${presentCount} of ${workers.length} present`}
            </AppText>
            <AppButton
              title="Mark all present"
              size="md"
              variant="secondary"
              onPress={handleMarkAllPresent}
            />
          </View>
          <AppInput
            placeholder="Search workers"
            label="Search"
            value={workerSearchQuery}
            onChangeText={setWorkerSearchQuery}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {filteredWorkers.length === 0 && workerSearchQuery.trim() ? (
            <View style={styles.emptySearchWrap}>
              <AppText variant="caption" tone="secondary">
                {`No workers match "${workerSearchQuery.trim()}"`}
              </AppText>
            </View>
          ) : (
            renderGroup(
              filteredWorkers.map((worker) => (
                <AttendanceRow
                  key={worker.id}
                  worker={worker}
                  isPresent={statusByWorkerId[worker.id] === "present"}
                  onToggle={() => handleToggleWorkerPresence(worker.id)}
                />
              )),
            )
          )}
        </View>
      </FormSheet>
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
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  scrollContainer: { flex: 1 },
  skeletons: { flex: 1 },
  group: { borderWidth: StyleSheet.hairlineWidth, overflow: "hidden" },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  emptySearchWrap: { paddingVertical: 24, alignItems: "center" },
});
