import {
  AppIcon,
  AppScreen,
  Avatar,
  EmptyState,
  FAB,
  FilterBottomSheet,
  ListItem,
  ListToolbar,
  ScreenHeader,
  SkeletonRow,
  SortOptionList,
  showError,
  showSuccess,
  WorkerFormModal,
} from "@/components";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import type { Worker, WorkerStatus } from "@/models";
import { WorkerRepository } from "@/repositories";
import { useAppTheme } from "@/theme";
import { formatMoney, formatPhoneDisplay } from "@/utils/formatters";
import { animateListChange } from "@/utils/layoutAnimation";
import { useFocusEffect } from "@react-navigation/native";
import { NativeStackScreenProps as StackScreenProps } from "@react-navigation/native-stack";
import React, { useEffect, useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";

type WorkersStackParamList = {
  WorkersList: undefined;
  WorkerDetail: { workerId: string };
};

type Props = StackScreenProps<WorkersStackParamList, "WorkersList">;
type WorkerSortKey =
  | "name-asc"
  | "name-desc"
  | "wage-desc"
  | "wage-asc"
  | "newest"
  | "oldest";
const WORKER_SORT_OPTIONS: { key: WorkerSortKey; label: string }[] = [
  { key: "name-asc", label: "Name A-Z" },
  { key: "name-desc", label: "Name Z-A" },
  { key: "wage-desc", label: "Daily wage (high to low)" },
  { key: "wage-asc", label: "Daily wage (low to high)" },
  { key: "newest", label: "Recently added" },
  { key: "oldest", label: "Oldest first" },
];

export const WorkersListScreen: React.FC<Props> = ({ navigation }) => {
  const { theme } = useAppTheme();
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [search, setSearch] = useState("");
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isFilterSheetVisible, setIsFilterSheetVisible] = useState<boolean>(false);
  const [statusFilter, setStatusFilter] = useState<WorkerStatus | "all">("all");
  const [sortKey, setSortKey] = useState<WorkerSortKey>("name-asc");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const activeFilterCount: number =
    (sortKey === "name-asc" ? 0 : 1) + (statusFilter === "all" ? 0 : 1);

  const loadWorkers = React.useCallback(async (): Promise<void> => {
    try {
      const loadedWorkers = await WorkerRepository.list();
      animateListChange();
      setWorkers(loadedWorkers);
    } finally {
      setIsLoading(false);
    }
  }, []);
  const handleRefresh = React.useCallback(async (): Promise<void> => {
    setIsRefreshing(true);
    try {
      await loadWorkers();
    } finally {
      setIsRefreshing(false);
    }
  }, [loadWorkers]);

  useEffect(() => {
    loadWorkers().catch((error) => {
      console.error(error);
      showError("Could not load workers.");
    });
  }, [loadWorkers]);

  useFocusEffect(
    React.useCallback(() => {
      loadWorkers().catch((error) => {
        console.error(error);
        showError("Could not refresh workers.");
      });
    }, [loadWorkers]),
  );

  const debouncedSearch = useDebouncedValue<string>({
    value: search,
    delayMs: 250,
  });
  const filteredWorkers = useMemo(() => {
    const normalizedSearch = debouncedSearch.trim().toLowerCase();
    const statusAndSearchFilteredWorkers: Worker[] = workers.filter((worker) => {
      const isStatusMatch =
        statusFilter === "all" || worker.status === statusFilter;
      if (!isStatusMatch) {
        return false;
      }
      if (!normalizedSearch) {
        return true;
      }
      return (
        worker.name.toLowerCase().includes(normalizedSearch) ||
        worker.phone.toLowerCase().includes(normalizedSearch)
      );
    });
    return [...statusAndSearchFilteredWorkers].sort((workerA, workerB) => {
      if (sortKey === "name-asc") {
        return workerA.name.localeCompare(workerB.name);
      }
      if (sortKey === "name-desc") {
        return workerB.name.localeCompare(workerA.name);
      }
      if (sortKey === "wage-desc") {
        return workerB.dailyWage - workerA.dailyWage;
      }
      if (sortKey === "wage-asc") {
        return workerA.dailyWage - workerB.dailyWage;
      }
      if (sortKey === "newest") {
        return workerB.createdAt.localeCompare(workerA.createdAt);
      }
      return workerA.createdAt.localeCompare(workerB.createdAt);
    });
  }, [debouncedSearch, workers, statusFilter, sortKey]);

  const handleCreateWorker = async (payload: {
    name: string;
    phone: string;
    dailyWage: number;
    notes: string;
    status: WorkerStatus;
  }): Promise<void> => {
    try {
      const normalizedPhone = payload.phone.trim();
      const existingWorker = await WorkerRepository.getByPhone(normalizedPhone);
      if (existingWorker) {
        showError("A worker with this phone already exists.");
        throw new Error("Duplicate worker phone.");
      }
      const now = new Date().toISOString();
      await WorkerRepository.create({
        id: `worker-${Date.now()}`,
        name: payload.name,
        phone: normalizedPhone,
        dailyWage: payload.dailyWage,
        notes: payload.notes || null,
        status: payload.status,
        createdAt: now,
        updatedAt: now,
      });
      await loadWorkers();
      showSuccess("Worker saved.");
    } catch (error) {
      console.error(error);
      showError("Could not create worker.");
      throw error;
    }
  };

  const clearFilters = (): void => {
    setSearch("");
    setStatusFilter("all");
  };
  const hasNoData: boolean = workers.length === 0;
  const sortLabel =
    WORKER_SORT_OPTIONS.find((option) => option.key === sortKey)?.label ?? "";

  return (
    <AppScreen>
      <ScreenHeader title="Workers" />
      <View style={{ paddingHorizontal: theme.spacing.lg }}>
        <ListToolbar
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search by name or phone"
          sortLabel={sortLabel}
          onSortPress={() => setIsFilterSheetVisible(true)}
          filterCount={activeFilterCount}
        />
      </View>
      {isLoading ? (
        <View style={{ paddingHorizontal: theme.spacing.lg }}>
          {[0, 1, 2, 3, 4, 5].map((key) => (
            <SkeletonRow key={key} />
          ))}
        </View>
      ) : (
        <FlatList
          style={styles.list}
          contentContainerStyle={[
            styles.listContent,
            { paddingHorizontal: theme.spacing.lg },
            { paddingBottom: theme.spacing.xxxl * 2 },
          ]}
          data={filteredWorkers}
          keyExtractor={(item) => item.id}
          ItemSeparatorComponent={() => (
<View style={{ height: theme.spacing.sm }} />
          )}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => {
                handleRefresh().catch((error) => {
                  console.error(error);
                  showError("Could not refresh workers.");
                });
              }}
              tintColor={theme.colors.primary}
            />
          }
          renderItem={({ item }) => {
            return (
              <ListItem
                title={item.name}
                subtitle={formatPhoneDisplay(item.phone)}
                leading={<Avatar name={item.name} />}
                style={{
                  borderWidth: 1.5,
                  borderRadius: theme.radius.lg,
                  borderColor:
                    theme.tones[item.status === "active" ? "success" : "neutral"].border,
                  overflow: "hidden",
                }}
                accessibilityLabel={`${item.name}, ${item.status === "active" ? "Active" : "Inactive"}`}
                value={`${formatMoney(item.dailyWage)}/day`}
                chevron
                onPress={() =>
                  navigation.navigate("WorkerDetail", { workerId: item.id })
                }
              />
            );
          }}
          ListEmptyComponent={
            hasNoData ? (
              <EmptyState
                variant="no-data"
                iconName="workers"
                title="No workers yet"
                message="Add the people who work for you to mark attendance and track what you owe them."
                actionLabel="Add your first worker"
                onActionPress={() => setIsModalVisible(true)}
              />
            ) : (
              <EmptyState
                variant="no-results"
                title="No workers match"
                message="Try a different name or phone number, or clear the filters."
                onClearFilters={clearFilters}
              />
            )
          }
        />
      )}
      <FAB
        label="Add worker"
        extended
        icon={<AppIcon name="add" size={22} color={theme.colors.onPrimary} />}
        onPress={() => setIsModalVisible(true)}
      />
      <WorkerFormModal
        visible={isModalVisible}
        onClose={() => setIsModalVisible(false)}
        onSave={handleCreateWorker}
      />
      <FilterBottomSheet
        visible={isFilterSheetVisible}
        onClose={() => setIsFilterSheetVisible(false)}
        title="Sort & filter workers"
        hasActiveFilters={activeFilterCount > 0}
        onReset={() => {
          setSortKey("name-asc");
          setStatusFilter("all");
        }}
      >
        <SortOptionList
          value={sortKey}
          options={WORKER_SORT_OPTIONS}
          onChange={(key: string) => setSortKey(key as WorkerSortKey)}
          label="Sort by"
        />
        <SortOptionList
          value={statusFilter}
          options={[
            { key: "all", label: "All" },
            { key: "active", label: "Active" },
            { key: "inactive", label: "Inactive" },
          ]}
          onChange={(key: string) =>
            setStatusFilter(key as WorkerStatus | "all")
          }
          label="Status"
        />
      </FilterBottomSheet>
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  list: { flex: 1 },
  listContent: { flexGrow: 1 },
});
