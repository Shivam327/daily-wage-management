import {
  AppCard,
  AppChip,
  AppChipGroup,
  AppContentContainer,
  FilterBottomSheet,
  FilterTriggerChip,
  AppHeader,
  AppIcon,
  AppInput,
  AppScreen,
  SortOptionList,
  AppText,
  EmptyState,
  showError,
  showSuccess,
  WorkerFormModal,
} from "@/components";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import type { Worker, WorkerStatus } from "@/models";
import { WorkerRepository } from "@/repositories";
import { useAppTheme } from "@/theme";
import { animateListChange, getAvatarColor } from "@/utils";
import { useFocusEffect } from "@react-navigation/native";
import { StackScreenProps } from "@react-navigation/stack";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";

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
  const activeFilterCount: number = sortKey === "name-asc" ? 0 : 1;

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

  return (
    <AppScreen>
      <AppContentContainer>
        <AppHeader
          title="Workers"
          rightActions={[
            { icon: "add", onPress: () => setIsModalVisible(true) },
          ]}
        />
        <AppInput
          placeholder="Search workers..."
          accessibilityRole="search"
          accessibilityLabel="Search workers"
          value={search}
          onChangeText={setSearch}
          style={styles.search}
        />
        <View style={styles.filterRow}>
          <AppChipGroup
            value={statusFilter}
            onChange={(key: string) =>
              setStatusFilter(key as WorkerStatus | "all")
            }
            options={[
              { key: "all", label: "All" },
              { key: "active", label: "Active" },
              { key: "inactive", label: "Inactive" },
            ]}
            style={styles.filterGroup}
            containerStyle={styles.filterGroupContainer}
          />
          <FilterTriggerChip
            onPress={() => setIsFilterSheetVisible(true)}
            activeCount={activeFilterCount}
          />
        </View>
        {isLoading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
          </View>
        ) : (
          <FlatList
            style={styles.list}
            contentContainerStyle={styles.listContent}
            data={filteredWorkers}
            keyExtractor={(item) => item.id}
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
            renderItem={({ item }) => (
              <TouchableOpacity
                onPress={() =>
                  navigation.navigate("WorkerDetail", { workerId: item.id })
                }
              >
                <AppCard style={styles.card}>
                  <View style={styles.row}>
                    <View style={styles.leftSection}>
                      <View
                        style={[
                          styles.avatar,
                          {
                            backgroundColor: `${getAvatarColor(item.name)}26`,
                          },
                        ]}
                      >
                        <AppText
                          variant="body"
                          weight="semibold"
                          style={{ color: getAvatarColor(item.name) }}
                        >
                          {item.name.charAt(0).toUpperCase()}
                        </AppText>
                      </View>
                      <View style={styles.main}>
                        <AppText variant="body" weight="semibold">
                          {item.name}
                        </AppText>
                        <AppText variant="caption" tone="secondary">
                          {item.phone}
                        </AppText>
                      </View>
                    </View>
                    <View style={styles.rightSection}>
                      <AppText variant="body" weight="semibold">
                        Rs {item.dailyWage}/day
                      </AppText>
                      <AppChip
                        label={item.status === "active" ? "Active" : "Inactive"}
                        variant="status"
                        tone={item.status === "active" ? "success" : "default"}
                        style={styles.statusChip}
                      />
                    </View>
                    <View style={styles.chevron}>
                      <AppIcon
                        name="forward"
                        color={theme.colors.textSecondary}
                      />
                    </View>
                  </View>
                </AppCard>
              </TouchableOpacity>
            )}
            ListEmptyComponent={
              <EmptyState
                title="No workers found"
                message="Try changing your search or filter."
                iconName="workers"
              />
            }
          />
        )}
        <WorkerFormModal
          visible={isModalVisible}
          onClose={() => setIsModalVisible(false)}
          onSave={handleCreateWorker}
        />
        <FilterBottomSheet
          visible={isFilterSheetVisible}
          onClose={() => setIsFilterSheetVisible(false)}
          title="Worker filters"
          hasActiveFilters={activeFilterCount > 0}
          onReset={() => setSortKey("name-asc")}
        >
          <SortOptionList
            value={sortKey}
            options={WORKER_SORT_OPTIONS}
            onChange={(key: string) => setSortKey(key as WorkerSortKey)}
            label="Sort by"
          />
        </FilterBottomSheet>
      </AppContentContainer>
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  search: {
    marginTop: 12,
    marginBottom: 10,
  },
  filterRow: {
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  filterGroupContainer: {
    flex: 1,
  },
  filterGroup: {
    justifyContent: "center",
  },
  card: {
    marginBottom: 10,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  leftSection: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  main: {
    flex: 1,
    marginRight: 8,
  },
  rightSection: {
    alignItems: "flex-end",
    marginRight: 8,
    gap: 4,
  },
  statusChip: {
    minHeight: 24,
    paddingVertical: 4,
  },
  chevron: {
    marginLeft: 4,
  },
  empty: {
    paddingVertical: 32,
    alignItems: "center",
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 20,
  },
  loadingWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
