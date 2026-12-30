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
} from "@/components";
import { SiteFormModal } from "@/components/domain/sites/SiteFormModal";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import type { Site, SiteStatus, SiteType } from "@/models";
import { SiteRepository } from "@/repositories/SiteRepository";
import { SiteTypeRepository } from "@/repositories/SiteTypeRepository";
import { useAppTheme } from "@/theme/ThemeProvider";
import type { ToneName } from "@/theme/theme";
import { formatMoney } from "@/utils/formatters";
import { animateListChange } from "@/utils/layoutAnimation";
import { useFocusEffect } from "@react-navigation/native";
import { NativeStackScreenProps as StackScreenProps } from "@react-navigation/native-stack";
import React, { useEffect, useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";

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

  const clearFilters = (): void => {
    setSearch("");
    setStatusFilter("all");
  };
  const hasNoData: boolean = sites.length === 0;
  const sortLabel =
    SITE_SORT_OPTIONS.find((option) => option.key === sortKey)?.label ?? "";

  return (
    <AppScreen>
      <ScreenHeader title="Sites" />
      <View style={{ paddingHorizontal: theme.spacing.lg }}>
        <ListToolbar
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search by site or client name"
          sortLabel={sortLabel}
          onSortPress={() => setIsFilterSheetVisible(true)}
          statusOptions={[
            { key: "all", label: "All" },
            { key: "active", label: "Active" },
            { key: "completed", label: "Completed" },
            { key: "on_hold", label: "On hold" },
          ]}
          statusValue={statusFilter}
          onStatusChange={(key: string) =>
            setStatusFilter(key as SiteStatus | "all")
          }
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
            { paddingBottom: theme.spacing.xxxl * 2 },
          ]}
          data={filteredSites}
          keyExtractor={(item) => item.id}
          ItemSeparatorComponent={() => (
            <View
              style={{
                height: StyleSheet.hairlineWidth,
                backgroundColor: theme.colors.border,
              }}
            />
          )}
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
          renderItem={({ item }) => {
            return (
              <ListItem
                title={item.name}
                subtitle={[
                  item.clientName,
                  siteTypeMap.get(item.siteTypeId) ?? "Unknown type",
                ].join(" · ")}
                leading={<Avatar name={item.name} />}
                value={item.contractAmount ? formatMoney(item.contractAmount) : undefined}
                status={{
                  label: getSiteStatusLabel(item.status),
                  tone: getSiteStatusTone(item.status),
                }}
                statusInline
                chevron
                onPress={() =>
                  navigation.navigate("SiteDetail", { siteId: item.id })
                }
              />
            );
          }}
          ListEmptyComponent={
            hasNoData ? (
              <EmptyState
                variant="no-data"
                iconName="sites"
                title="No sites yet"
                message="Add a site to track its contract, income, expenses and workers."
                actionLabel="Add your first site"
                onActionPress={() => setIsModalVisible(true)}
              />
            ) : (
              <EmptyState
                variant="no-results"
                title="No sites match"
                message="Try a different site or client name, or clear the filters."
                onClearFilters={clearFilters}
              />
            )
          }
        />
      )}
      <FAB
        label="Add site"
        extended
        icon={<AppIcon name="add" size={22} color={theme.colors.onPrimary} />}
        onPress={() => setIsModalVisible(true)}
      />
      <SiteFormModal
        visible={isModalVisible}
        onClose={() => setIsModalVisible(false)}
        onSave={handleCreateSite}
        siteTypes={siteTypes}
      />
      <FilterBottomSheet
        visible={isFilterSheetVisible}
        onClose={() => setIsFilterSheetVisible(false)}
        title="Sort sites"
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
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  list: { flex: 1 },
  listContent: { flexGrow: 1 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});

const getSiteStatusTone = (status: SiteStatus): ToneName => {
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
