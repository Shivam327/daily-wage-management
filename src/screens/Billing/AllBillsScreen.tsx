import {
  AppIcon,
  AppInput,
  AppScreen,
  AppText,
  ChipGroup,
  SelectField,
  EmptyState,
  ErrorState,
  FAB,
  FormSheet,
  ListItem,
  ScreenHeader,
  showError,
  SkeletonRow,
} from "@/components";
import {
  NewDocumentSheet,
  type DocType,
} from "@/components/domain/bills/NewDocumentSheet";
import {
  billStripText,
  isQuotation,
  loadBillRows,
  rowStatus,
  TYPE_FILTERS,
  useStarterGate,
  type BillRow,
} from "@/components/domain/bills/SiteBillsTab";
import { ROOT_TAB_ROUTES, SITE_STACK_ROUTES } from "@/constants/routes";
import type { Site } from "@/models";
import { BillRepository, SiteRepository } from "@/repositories";
import { BillService } from "@/services/BillService";
import {
  BusinessDetailsService,
  MEASURE_DEFAULTS,
  type BillLabels,
} from "@/services/BusinessDetailsService";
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
  { key: "sent", label: "Sent" },
  { key: "part_paid", label: "Part paid" },
  { key: "paid", label: "Paid" },
];

export const AllBillsScreen: React.FC<Props> = ({ navigation }) => {
  const { theme } = useAppTheme();
  const [rows, setRows] = React.useState<BillRow[] | null>(null);
  const [sites, setSites] = React.useState<Site[]>([]);
  const [labels, setLabels] = React.useState<BillLabels>(MEASURE_DEFAULTS);
  const [failed, setFailed] = React.useState(false);
  const [filter, setFilter] = React.useState("all");
  const [typeFilter, setTypeFilter] = React.useState("all");
  const [typeOpen, setTypeOpen] = React.useState(false);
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

  const siteById = React.useMemo(
    () => new Map(sites.map((s) => [s.id, s])),
    [sites],
  );
  const openInSites = (screen: string, billId: string): void =>
    (navigation as any).navigate(ROOT_TAB_ROUTES.sitesStack, {
      screen,
      params: { billId },
    });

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
    if (filter !== "all" && (r.status !== filter || isQuotation(r)))
      return false;
    if (!query) return true;
    const site = siteById.get(r.bill.siteId);
    return [r.bill.billNumber, site?.name, site?.clientName].some((t) =>
      t?.toLowerCase().includes(query),
    );
  });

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
        contentContainerStyle={{ paddingBottom: theme.spacing.xl * 3 }}
        ItemSeparatorComponent={() => (
          <View
            style={{
              height: StyleSheet.hairlineWidth,
              backgroundColor: theme.colors.border,
            }}
          />
        )}
        ListHeaderComponent={
          <View
            style={{
              rowGap: theme.spacing.sm,
              paddingBottom: theme.spacing.sm,
            }}
          >
            <View style={{ paddingHorizontal: theme.spacing.lg }}>
              <AppInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search client, site or bill number"
                returnKeyType="search"
              />
            </View>
            <ChipGroup
              options={TYPE_FILTERS}
              value={typeFilter}
              onChange={setTypeFilter}
              containerStyle={{ paddingHorizontal: theme.spacing.lg }}
            />
            <ChipGroup
              options={FILTERS}
              value={filter}
              onChange={setFilter}
              containerStyle={{ paddingHorizontal: theme.spacing.lg }}
            />
            {rows.length > 0 ? (
              <AppText
                variant="caption"
                tone="secondary"
                style={{ paddingHorizontal: theme.spacing.lg }}
              >
                {billStripText(rows)}
              </AppText>
            ) : null}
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
            />
          )
        }
        renderItem={({ item: r }) => {
          const site = siteById.get(r.bill.siteId);
          const s = rowStatus(r);
          return (
            <ListItem
              title={`${r.bill.billNumber}${site ? `  ${site.name}` : ""}`}
              subtitle={`${isQuotation(r) ? "Quotation · " : ""}${site?.clientName ?? ""}${site ? " · " : ""}${formatDateLong(r.bill.billDate)} · ${r.points} ${labels.measure1Label}`}
              status={{ label: s.label, tone: s.tone }}
              value={
                <View style={styles.value}>
                  <AppText variant="body" weight="semibold">
                    {formatBillMoney(r.total)}
                  </AppText>
                  {r.status === "part_paid" && !isQuotation(r) ? (
                    <AppText variant="caption" tone="warning">
                      {`${formatBillMoney(r.due)} due`}
                    </AppText>
                  ) : null}
                </View>
              }
              onPress={() =>
                openInSites(SITE_STACK_ROUTES.billDetail, r.bill.id)
              }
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
            options={sites.map((s) => ({
              key: s.id,
              label: `${s.name} · ${s.clientName}`,
            }))}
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
