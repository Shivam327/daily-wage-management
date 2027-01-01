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
  SelectionBar,
  SelectionToolbar,
  SelectSheet,
  SkeletonRow,
  SortOptionList,
  showError,
  showSuccess,
} from "@/components";
import { SelectTick } from "@/components/domain/bills/CataloguePickerSheet";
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
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from "react-native";

type SitesStackParamList = {
  SitesList: { status?: SiteStatus } | undefined;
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

export const SitesListScreen: React.FC<Props> = ({ navigation, route }) => {
  const { theme } = useAppTheme();
  const [sites, setSites] = useState<Site[]>([]);
  const [siteTypes, setSiteTypes] = useState<SiteType[]>([]);
  const [search, setSearch] = useState("");
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isFilterSheetVisible, setIsFilterSheetVisible] = useState<boolean>(false);
  const [selected, setSelected] = useState<string[] | null>(null); // null = not selecting
  const [statusSheetOpen, setStatusSheetOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<SiteStatus | "all">("all");
  const [sortKey, setSortKey] = useState<SiteSortKey>("newest");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const activeFilterCount: number =
    (sortKey === "newest" ? 0 : 1) + (statusFilter === "all" ? 0 : 1);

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

  // Deep link from Home ("Active sites"): apply the status once, then clear it so later visits keep the user's own filter.
  const linkedStatus = route.params?.status;
  useEffect(() => {
    if (!linkedStatus) return;
    setStatusFilter(linkedStatus);
    navigation.setParams({ status: undefined });
  }, [linkedStatus, navigation]);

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
          filterCount={activeFilterCount}
        />
      </View>
      <View style={{ paddingHorizontal: theme.spacing.lg }}>
        <SelectionToolbar
          title={`${filteredSites.length} ${filteredSites.length === 1 ? "site" : "sites"}`}
          selecting={!!selected}
          count={selected?.length ?? 0}
          hideStart={filteredSites.length === 0}
          onStart={() => setSelected([])}
          onSelectAll={() => setSelected(filteredSites.map((x) => x.id))}
          onDone={() => setSelected(null)}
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
            { paddingBottom: theme.spacing.xxxl * 2 + (selected ? 72 : 0) },
          ]}
          data={filteredSites}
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
                  showError("Could not refresh sites.");
                });
              }}
              tintColor={theme.colors.primary}
            />
          }
          renderItem={({ item }) => {
            const on = !!selected?.includes(item.id);
            const row = (
              <ListItem
                title={item.name}
                subtitle={[
                  item.clientName,
                  siteTypeMap.get(item.siteTypeId) ?? "Unknown type",
                ].join(" · ")}
                leading={<Avatar name={item.name} />}
                value={item.contractAmount ? formatMoney(item.contractAmount) : undefined}
                accessibilityLabel={`${item.name}, ${getSiteStatusLabel(item.status)}`}
                style={{
                  borderWidth: 1.5,
                  borderRadius: theme.radius.lg,
                  borderColor: theme.tones[getSiteStatusTone(item.status)].border,
                  overflow: "hidden",
                }}
                chevron={!selected}
                onPress={
                  selected
                    ? undefined
                    : () => navigation.navigate("SiteDetail", { siteId: item.id })
                }
              />
            );
            if (!selected) return row;
            return (
              <Pressable
                style={styles.pickRow}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={item.name}
                onPress={() =>
                  setSelected(on ? selected.filter((x) => x !== item.id) : [...selected, item.id])
                }
              >
                <View style={{ paddingLeft: theme.spacing.lg, paddingRight: theme.spacing.sm }}>
                  <SelectTick checked={on} />
                </View>
                <View style={styles.pickMain} pointerEvents="none">
                  {row}
                </View>
              </Pressable>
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
      {selected ? (
        <SelectionBar
          count={selected.length}
          actions={[{ label: "Change status", onPress: () => setStatusSheetOpen(true) }]}
        />
      ) : (
        <FAB
          label="Add site"
          extended
          icon={<AppIcon name="add" size={22} color={theme.colors.onPrimary} />}
          onPress={() => setIsModalVisible(true)}
        />
      )}
      <SelectSheet
        visible={statusSheetOpen}
        title={`Change status for ${selected?.length ?? 0} ${(selected?.length ?? 0) === 1 ? "site" : "sites"}`}
        options={[
          { key: "active", label: "Active" },
          { key: "completed", label: "Completed" },
          { key: "on_hold", label: "On hold" },
        ]}
        value={null}
        onClose={() => setStatusSheetOpen(false)}
        onSelect={(key) => {
          setStatusSheetOpen(false);
          if (!key || !selected?.length) return;
          const ids = selected;
          Promise.all(ids.map((id) => SiteRepository.update(id, { status: key as SiteStatus })))
            .then(async () => {
              setSelected(null);
              await loadData();
              showSuccess(`${ids.length} ${ids.length === 1 ? "site" : "sites"} updated.`);
            })
            .catch((error) => {
              console.error(error);
              showError("Could not update sites.");
            });
        }}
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
        title="Sort & filter sites"
        hasActiveFilters={activeFilterCount > 0}
        onReset={() => {
          setSortKey("newest");
          setStatusFilter("all");
        }}
      >
        <SortOptionList
          value={sortKey}
          options={SITE_SORT_OPTIONS}
          onChange={(key: string) => setSortKey(key as SiteSortKey)}
          label="Sort by"
        />
        <SortOptionList
          value={statusFilter}
          options={[
            { key: "all", label: "All" },
            { key: "active", label: "Active" },
            { key: "completed", label: "Completed" },
            { key: "on_hold", label: "On hold" },
          ]}
          onChange={(key: string) => setStatusFilter(key as SiteStatus | "all")}
          label="Status"
        />
      </FilterBottomSheet>
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  list: { flex: 1 },
  pickRow: { flexDirection: "row", alignItems: "center" },
  pickMain: { flex: 1 },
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
