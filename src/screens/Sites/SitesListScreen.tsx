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
} from "@/components";
import { SiteFormModal } from "@/components/domain/sites/SiteFormModal";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import type { Site, SiteStatus, SiteType } from "@/models";
import { SiteRepository } from "@/repositories/SiteRepository";
import { SiteTypeRepository } from "@/repositories/SiteTypeRepository";
import { useAppTheme } from "@/theme/ThemeProvider";
import { getAvatarColor } from "@/utils/avatar";
import { animateListChange } from "@/utils/layoutAnimation";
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

type SitesStackParamList = {
  SitesList: undefined;
  SiteDetail: { siteId: string };
};

type Props = StackScreenProps<SitesStackParamList, "SitesList">;
type SiteSortKey =
  | "name-asc"
  | "name-desc"
  | "contract-desc"
  | "contract-asc"
  | "newest"
  | "oldest";
const SITE_SORT_OPTIONS: { key: SiteSortKey; label: string }[] = [
  { key: "name-asc", label: "Name A-Z" },
  { key: "name-desc", label: "Name Z-A" },
  { key: "contract-desc", label: "Contract amount (high to low)" },
  { key: "contract-asc", label: "Contract amount (low to high)" },
  { key: "newest", label: "Recently added" },
  { key: "oldest", label: "Oldest first" },
];

export const SitesListScreen: React.FC<Props> = ({ navigation }) => {
  const { theme } = useAppTheme();
  const [sites, setSites] = useState<Site[]>([]);
  const [siteTypes, setSiteTypes] = useState<SiteType[]>([]);
  const [search, setSearch] = useState("");
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isFilterSheetVisible, setIsFilterSheetVisible] = useState<boolean>(false);
  const [statusFilter, setStatusFilter] = useState<SiteStatus | "all">("all");
  const [sortKey, setSortKey] = useState<SiteSortKey>("newest");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const activeFilterCount: number = sortKey === "newest" ? 0 : 1;

  const loadData = React.useCallback(async (): Promise<void> => {
    try {
      await SiteTypeRepository.seedDefaults();
      const [loadedSites, loadedSiteTypes] = await Promise.all([
        SiteRepository.list(),
        SiteTypeRepository.list(),
      ]);
      animateListChange();
      setSites(loadedSites);
      setSiteTypes(loadedSiteTypes);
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
      showError("Could not load sites.");
    });
  }, [loadData]);

  useFocusEffect(
    React.useCallback(() => {
      loadData().catch((error) => {
        console.error(error);
        showError("Could not refresh sites.");
      });
    }, [loadData]),
  );

  const siteTypeMap = useMemo(() => {
    return new Map(siteTypes.map((siteType) => [siteType.id, siteType.name]));
  }, [siteTypes]);

  const debouncedSearch = useDebouncedValue<string>({
    value: search,
    delayMs: 250,
  });
  const filteredSites = useMemo(() => {
    const normalizedSearch = debouncedSearch.trim().toLowerCase();
    const statusAndSearchFilteredSites: Site[] = sites.filter((site) => {
      const isStatusMatch =
        statusFilter === "all" || site.status === statusFilter;
      if (!isStatusMatch) {
        return false;
      }
      if (!normalizedSearch) {
        return true;
      }
      return (
        site.name.toLowerCase().includes(normalizedSearch) ||
        site.clientName.toLowerCase().includes(normalizedSearch)
      );
    });
    return [...statusAndSearchFilteredSites].sort((siteA, siteB) => {
      if (sortKey === "name-asc") {
        return siteA.name.localeCompare(siteB.name);
      }
      if (sortKey === "name-desc") {
        return siteB.name.localeCompare(siteA.name);
      }
      if (sortKey === "contract-desc") {
        return (siteB.contractAmount ?? 0) - (siteA.contractAmount ?? 0);
      }
      if (sortKey === "contract-asc") {
        return (siteA.contractAmount ?? 0) - (siteB.contractAmount ?? 0);
      }
      if (sortKey === "newest") {
        return siteB.createdAt.localeCompare(siteA.createdAt);
      }
      return siteA.createdAt.localeCompare(siteB.createdAt);
    });
  }, [debouncedSearch, sites, statusFilter, sortKey]);

  const handleCreateSite = async (payload: {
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
      await SiteRepository.create({
        id: `site-${Date.now()}`,
        name: payload.name,
        description: payload.description || null,
        clientName: payload.clientName,
        clientPhone: payload.clientPhone || null,
        address: payload.address || null,
        siteTypeId: payload.siteTypeId,
        status: payload.status,
        contractAmount: payload.contractAmount,
        startDate: now.slice(0, 10),
        endDate: null,
        createdAt: now,
        updatedAt: now,
      });
      await loadData();
      showSuccess("Site saved.");
    } catch (error) {
      console.error(error);
      showError("Could not create site.");
      throw error;
    }
  };

  return (
    <AppScreen>
      <AppContentContainer>
        <AppHeader
          title="Sites"
          rightActions={[
            { icon: "add", onPress: () => setIsModalVisible(true) },
          ]}
        />
        <AppInput
          placeholder="Search sites..."
          accessibilityRole="search"
          accessibilityLabel="Search sites"
          value={search}
          onChangeText={setSearch}
          style={styles.search}
        />
        <View style={styles.filterRow}>
          <AppChipGroup
            value={statusFilter}
            onChange={(key: string) => setStatusFilter(key as SiteStatus | "all")}
            options={[
              { key: "all", label: "All" },
              { key: "active", label: "Active" },
              { key: "completed", label: "Completed" },
              { key: "on_hold", label: "On hold" },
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
            data={filteredSites}
            keyExtractor={(item) => item.id}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={() => {
                  handleRefresh().catch((error) => {
                    console.error(error);
                    showError("Could not refresh sites.");
                  });
                }}
                tintColor={theme.colors.primary}
              />
            }
            renderItem={({ item }) => (
              <TouchableOpacity
                onPress={() =>
                  navigation.navigate("SiteDetail", { siteId: item.id })
                }
              >
                <AppCard style={styles.card}>
                  <View style={styles.row}>
                    <View style={styles.leftSection}>
                      <View
                        style={[
                          styles.locationIconWrap,
                          {
                            backgroundColor: `${getAvatarColor(item.name)}20`,
                          },
                        ]}
                      >
                        <AppText
                          variant="caption"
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
                          Client: {item.clientName}
                        </AppText>
                        <AppText variant="caption" tone="secondary">
                          Type: {siteTypeMap.get(item.siteTypeId) ?? "Unknown"}
                        </AppText>
                      </View>
                    </View>
                    <View style={styles.rightSection}>
                      {item.contractAmount ? (
                        <AppText variant="body" weight="semibold">
                          {`Rs ${item.contractAmount}`}
                        </AppText>
                      ) : null}
                      <AppChip
                        label={getSiteStatusLabel(item.status)}
                        variant="status"
                        tone={getSiteStatusTone(item.status)}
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
                title="No sites found"
                message="Try changing your search or status filter."
                iconName="sites"
              />
            }
          />
        )}
        <SiteFormModal
          visible={isModalVisible}
          onClose={() => setIsModalVisible(false)}
          onSave={handleCreateSite}
          siteTypes={siteTypes}
        />
        <FilterBottomSheet
          visible={isFilterSheetVisible}
          onClose={() => setIsFilterSheetVisible(false)}
          title="Site filters"
          hasActiveFilters={activeFilterCount > 0}
          onReset={() => setSortKey("newest")}
        >
          <SortOptionList
            value={sortKey}
            options={SITE_SORT_OPTIONS}
            onChange={(key: string) => setSortKey(key as SiteSortKey)}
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
  locationIconWrap: {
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
