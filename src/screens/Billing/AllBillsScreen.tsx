import {
  AppIcon,
  AppInput,
  AppScreen,
  AppText,
  SegmentedControl,
  FilterBar,
  FilterBottomSheet,
  SortOptionList,
  SelectField,
  EmptyState,
  ErrorState,
  FAB,
  FormSheet,
  ScreenHeader,
  showError,
  SkeletonRow,
} from "@/components";
import { NewDocumentSheet, type DocType } from "@/components/domain/bills/NewDocumentSheet";
import { BillsSummary, isQuotation, loadBillRows, BillRowItem, TYPE_FILTERS, useStarterGate, type BillRow } from "@/components/domain/bills/SiteBillsTab";
import { ROOT_TAB_ROUTES, SITE_STACK_ROUTES } from "@/constants/routes";
import type { Site } from "@/models";
import { BillRepository, SiteRepository } from "@/repositories";
import { BillService } from "@/services/BillService";
import { BusinessDetailsService, MEASURE_DEFAULTS, type BillLabels } from "@/services/BusinessDetailsService";
import { useAppTheme } from "@/theme";
import { formatBillMoney, formatDateLong } from "@/utils/formatters";
import { useFocusEffect } from "@react-navigation/native";
import { NativeStackScreenProps as StackScreenProps } from "@react-navigation/native-stack";
import { format } from "date-fns";
import React from "react";
import { FlatList, StyleSheet, View } from "react-native";

type Props = StackScreenProps<Record<string, any>, "AllBills">;

const FILTERS = [
  { key: "all", label: "All" },
  { key: "draft", label: "Draft" },
  { key: "sent", label: "Unpaid" },
  { key: "part_paid", label: "Part paid" },
  { key: "paid", label: "Paid" },
];

const SORTS = [
  { key: "newest", label: "Newest first" },
  { key: "oldest", label: "Oldest first" },
  { key: "amount-desc", label: "Amount: high to low" },
  { key: "amount-asc", label: "Amount: low to high" },
];

export const AllBillsScreen: React.FC<Props> = ({ navigation }) => {
  const { theme } = useAppTheme();
  const [rows, setRows] = React.useState<BillRow[] | null>(null);
  const [sites, setSites] = React.useState<Site[]>([]);
  const [labels, setLabels] = React.useState<BillLabels>(MEASURE_DEFAULTS);
  const [failed, setFailed] = React.useState(false);
  const [filter, setFilter] = React.useState("all");
  const [sortKey, setSortKey] = React.useState("newest");
  const [siteFilter, setSiteFilter] = React.useState<string | null>(null);
  const [typeFilter, setTypeFilter] = React.useState("all");
  const [typeOpen, setTypeOpen] = React.useState(false);
  const [filterOpen, setFilterOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [pickSite, setPickSite] = React.useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = React.useState(false);
  const creatingRef = React.useRef(false);
  const { gate, sheet } = useStarterGate();

  const load = React.useCallback(async (): Promise<void> => {
    try {
      const [bills, siteList, lbl] = await Promise.all([
        BillRepository.listAll(),
        SiteRepository.list(),
        BusinessDetailsService.getLabels(),
      ]);
      setRows(await loadBillRows(bills));
      setSites(siteList);
      setLabels(lbl);
      setFailed(false);
    } catch (error) {
      console.error(error);
      setFailed(true);
      showError("Could not load bills.");
    }
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      load().catch(console.error);
    }, [load]),
  );

  const siteById = React.useMemo(() => new Map(sites.map((s) => [s.id, s])), [sites]);
  const openInSites = (screen: string, billId: string): void =>
    (navigation as any).navigate(ROOT_TAB_ROUTES.sitesStack, { screen, params: { billId } });

  const handleCreate = async (docType: DocType): Promise<void> => {
    if (!pickSite || creatingRef.current) return;
    creatingRef.current = true;
    try {
      const bill = await BillService.createDraft({
        docType,
        siteId: pickSite,
        billDate: format(new Date(), "yyyy-MM-dd"),
        title: "",
        notes: "",
      });
      setTypeOpen(false);
      openInSites(SITE_STACK_ROUTES.billEditor, bill.id);
    } catch (error) {
      console.error(error);
      showError("Could not create bill.");
    } finally {
      creatingRef.current = false;
    }
  };

  const query = search.trim().toLowerCase();
  const shown = (rows ?? []).filter((r) => {
    if (typeFilter !== "all" && r.bill.docType !== typeFilter) return false;
    // Paid / Part paid never apply to quotations.
    if (siteFilter && r.bill.siteId !== siteFilter) return false;
    if (filter !== "all" && (r.status !== filter || isQuotation(r))) return false;
    if (!query) return true;
    const site = siteById.get(r.bill.siteId);
    return [r.bill.billNumber, site?.name, site?.clientName].some((t) => t?.toLowerCase().includes(query));
  });
  const dateCmp = (a: BillRow, b: BillRow): number =>
    a.bill.billDate.localeCompare(b.bill.billDate) || a.bill.billNumber.localeCompare(b.bill.billNumber);
  shown.sort((a, b) =>
    sortKey === "oldest" ? dateCmp(a, b)
    : sortKey === "amount-desc" ? b.total - a.total
    : sortKey === "amount-asc" ? a.total - b.total
    : dateCmp(b, a),
  );
  const filterCount = (filter !== "all" ? 1 : 0) + (siteFilter ? 1 : 0) + (sortKey !== "newest" ? 1 : 0);
  const clearFilters = (): void => {
    setFilter("all");
    setSiteFilter(null);
    setSortKey("newest");
  };

  const body = (): React.ReactElement => {
    if (failed && !rows) {
      return (
        <ErrorState
          title="Could not load bills"
          message="Check your connection and try again."
          onRetry={() => {
            setFailed(false);
            load().catch(console.error);
          }}
        />
      );
    }
    if (!rows) {
      return (
        <View style={{ paddingHorizontal: theme.spacing.lg }}>
          {[0, 1, 2].map((k) => (
            <SkeletonRow key={k} />
          ))}
        </View>
      );
    }
    return (
      <FlatList
        data={shown}
        keyExtractor={(r) => r.bill.id}
        contentContainerStyle={{ paddingHorizontal: theme.spacing.lg, paddingBottom: theme.spacing.xl * 3 }}
        ItemSeparatorComponent={() => <View style={{ height: theme.spacing.sm }} />}
        ListHeaderComponent={
          <View style={{ rowGap: theme.spacing.md, paddingBottom: theme.spacing.md }}>
            <AppInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search client, site or bill number"
              returnKeyType="search"
            />
            <SegmentedControl options={TYPE_FILTERS} value={typeFilter} onChange={setTypeFilter} />
            <FilterBar
              sortLabel={SORTS.find((o) => o.key === sortKey)?.label}
              filterCount={filterCount}
              onPress={() => setFilterOpen(true)}
            />
            <BillsSummary rows={rows} />
          </View>
        }
        ListEmptyComponent={
          rows.length === 0 ? (
            <EmptyState
              variant="no-data"
              iconName="statement"
              title="No bills yet"
              message="Tap + New bill to make your first quotation or bill."
            />
          ) : (
            <EmptyState
              variant="no-data"
              iconName="statement"
              title="No matching bills"
              message="Try another filter or search."
              actionLabel={filterCount > 0 ? "Clear filters" : undefined}
              onActionPress={filterCount > 0 ? clearFilters : undefined}
            />
          )
        }
        renderItem={({ item: r }) => {
          const site = siteById.get(r.bill.siteId);
          return (
            <BillRowItem
              row={r}
              title={r.bill.billNumber}
              subtitle={`${site ? `${site.name} · ` : ""}${formatDateLong(r.bill.billDate)}`}
              onPress={() => openInSites(SITE_STACK_ROUTES.billDetail, r.bill.id)}
            />
          );
        }}
      />
    );
  };

  return (
    <AppScreen>
      <ScreenHeader title="All bills" onBack={() => navigation.goBack()} />
      {body()}
      <FAB
        label="New bill"
        extended
        icon={<AppIcon name="add" size={22} color={theme.colors.onPrimary} />}
        onPress={() => {
          gate(() => {
            setPickSite(null);
            setPickerOpen(true);
          }).catch(console.error);
        }}
      />
      {sheet}
      <FilterBottomSheet
        visible={filterOpen}
        onClose={() => setFilterOpen(false)}
        title="Sort & filter bills"
        hasActiveFilters={filterCount > 0}
        onReset={clearFilters}
      >
        <SortOptionList value={sortKey} options={SORTS} onChange={setSortKey} />
        <SortOptionList value={filter} options={FILTERS} onChange={setFilter} label="Status" />
        <SelectField
          label="Site"
          options={sites.map((s) => ({ key: s.id, label: s.name }))}
          value={siteFilter}
          onChange={setSiteFilter}
          noneLabel="All sites"
        />
      </FilterBottomSheet>
      <FormSheet
        visible={pickerOpen}
        title="New document"
        saveLabel="Next"
        saveDisabled={!pickSite}
        onClose={() => setPickerOpen(false)}
        onSave={() => {
          setPickerOpen(false);
          setTypeOpen(true);
        }}
      >
        {sites.length > 0 ? (
          <SelectField
            label="Site"
            options={sites.map((s) => ({ key: s.id, label: `${s.name} · ${s.clientName}` }))}
            value={pickSite}
            onChange={setPickSite}
          />
        ) : (
          <AppText tone="secondary">Add a site first.</AppText>
        )}
      </FormSheet>
      <NewDocumentSheet
        visible={typeOpen}
        onClose={() => setTypeOpen(false)}
        onPick={(t) => void handleCreate(t)}
      />
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  value: { alignItems: "flex-end" },
});
