import {
  AppButton,
  AppIcon,
  AppScreen,
  ConfirmModal,
  EmptyState,
  FAB,
  AppInput,
  AppText,
  FormField,
  FormSheet,
  ListItem,
  ScreenHeader,
  SegmentedControl,
  SelectionBar,
  SelectionToolbar,
  showError,
  showSuccess,
  SkeletonRow,
} from "@/components";
import type { BillCatalogItem } from "@/models";
import { BillCatalogRepository } from "@/repositories";
import { SelectTick } from "@/components/domain/bills/CataloguePickerSheet";
import { CAPTION_TONE } from "@/components/domain/bills/SiteBillsTab";
import { BusinessDetailsService, MEASURE_DEFAULTS, type BillLabels } from "@/services/BusinessDetailsService";
import { useAppTheme } from "@/theme";
import { formatBillMoney } from "@/utils/formatters";
import { animateListChange } from "@/utils/layoutAnimation";
import { useFocusEffect } from "@react-navigation/native";
import { NativeStackScreenProps as StackScreenProps } from "@react-navigation/native-stack";
import React, { useMemo, useState } from "react";
import { FlatList, Pressable, StyleSheet, View } from "react-native";

type Props = StackScreenProps<{ ItemCatalogue: undefined }, "ItemCatalogue">;
type Kind = BillCatalogItem["kind"];
type Sheet = "price" | "kind";

export const ItemCatalogueScreen: React.FC<Props> = ({ navigation }) => {
  const { theme } = useAppTheme();
  const [items, setItems] = useState<BillCatalogItem[]>([]);
  const [labels, setLabels] = useState<BillLabels>(MEASURE_DEFAULTS);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [pendingDelete, setPendingDelete] = useState<BillCatalogItem | null>(null);
  const [sheet, setSheet] = useState<{ editing: BillCatalogItem | null } | null>(null);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<Kind>("point");
  const [rateText, setRateText] = useState("");
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState<string[] | null>(null); // null = not selecting
  const [bulkSheet, setBulkSheet] = useState<Sheet | null>(null);
  const [bulkPrice, setBulkPrice] = useState("");
  const [bulkKind, setBulkKind] = useState<Kind>("point");
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);


  const load = async (): Promise<void> => {
    try {
      const [list, l] = await Promise.all([BillCatalogRepository.list(), BusinessDetailsService.getLabels()]);
      animateListChange();
      setItems(list);
      setLabels(l);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      load().catch(() => showError("Could not load items."));
    }, []),
  );

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((i) => (filter === "all" || i.kind === filter) && (!q || i.name.toLowerCase().includes(q)));
  }, [items, search, filter]);

  const picked = selected ?? [];
  const toggle = (id: string): void =>
    setSelected((p) => ((p ?? []).includes(id) ? (p ?? []).filter((x) => x !== id) : [...(p ?? []), id]));

  const openSheet = (editing: BillCatalogItem | null): void => {
    setName(editing?.name ?? "");
    setKind(editing?.kind ?? "point");
    setRateText(editing?.defaultRate ? String(editing.defaultRate) : "");
    setSheet({ editing });
  };

  const run = async (fn: () => Promise<void>, ok: string, fail: string): Promise<void> => {
    try {
      await fn();
      await load();
      showSuccess(ok);
    } catch (error) {
      console.error(error);
      showError(fail);
    }
  };

  const handleSave = async (): Promise<void> => {
    const trimmed = name.trim();
    if (!trimmed) return showError("Item name is required.");
    const rate = Number(rateText.replace(",", "."));
    if (rateText.trim() && (!Number.isFinite(rate) || rate < 0)) return showError("Price must be 0 or more.");
    setSaving(true);
    try {
      const now = new Date().toISOString();
      const editing = sheet?.editing;
      if (editing) {
        await BillCatalogRepository.update(editing.id, { name: trimmed, kind, defaultRate: rate || 0, updatedAt: now });
      } else {
        await BillCatalogRepository.create({
          id: `bill-catalog-${Date.now()}`,
          name: trimmed,
          kind,
          unit: "",
          defaultRate: rate || 0,
          createdAt: now,
          updatedAt: now,
        });
      }
      setSheet(null);
      await load();
      showSuccess(editing ? "Item updated." : "Item added.");
    } catch (error) {
      console.error(error);
      showError("Could not save item.");
    } finally {
      setSaving(false);
    }
  };

  const runBulk = async (fn: () => Promise<void>, ok: string): Promise<void> => {
    try {
      await fn();
      setSelected(null);
      setBulkSheet(null);
      await load();
      showSuccess(ok);
    } catch (error) {
      console.error(error);
      showError("Could not update items.");
    }
  };

  const applyBulkPrice = (): void => {
    const rate = Number(bulkPrice.replace(",", "."));
    if (!bulkPrice.trim() || !Number.isFinite(rate) || rate < 0) return showError("Price must be 0 or more.");
    void runBulk(() => BillCatalogRepository.bulkUpdate(picked, { defaultRate: rate }), "Price updated.");
  };

  const pad = { paddingHorizontal: theme.spacing.lg };

  return (
    <AppScreen>
      <ScreenHeader title="Item catalogue" onBack={() => navigation.goBack()} />
      {loading ? (
        <View style={pad}>
          {[0, 1, 2].map((k) => (
            <SkeletonRow key={k} />
          ))}
        </View>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(r) => r.id}
          contentContainerStyle={[pad, rows.length === 0 && styles.emptyContent, { paddingBottom: selected ? 120 : 96 }]}
          ListHeaderComponent={
            items.length ? (
              <View style={{ paddingBottom: theme.spacing.md, rowGap: theme.spacing.md }}>
                <AppInput value={search} onChangeText={setSearch} placeholder="Search items" returnKeyType="search" />
                <SegmentedControl
                  options={[
                    { value: "all", label: "All" },
                    { value: "point", label: labels.measure1Label },
                    { value: "foot", label: labels.measure2Label },
                  ]}
                  value={filter}
                  onChange={setFilter}
                />
                <SelectionToolbar
                  title={`Items (${rows.length})`}
                  selecting={!!selected}
                  count={picked.length}
                  onStart={() => setSelected([])}
                  onSelectAll={() => setSelected(rows.map((r) => r.id))}
                  onDone={() => setSelected(null)}
                />
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            items.length ? (
              <EmptyState
                variant="no-results"
                iconName="search"
                title="No matching items"
                onClearFilters={() => {
                  setSearch("");
                  setFilter("all");
                }}
              />
            ) : (
              <EmptyState
                iconName="list"
                title="No items yet"
                message="Add the items you use often, then pick them quickly on a bill."
              />
            )
          }
          ItemSeparatorComponent={() => <View style={{ height: theme.spacing.sm }} />}
          renderItem={({ item }) => {
            const on = picked.includes(item.id);
            const foot = item.kind === "foot";
            const tone = foot ? "warning" : "primary";
            return (
              <View
                style={[
                  styles.card,
                  { borderRadius: theme.radius.lg, borderColor: theme.tones[tone].border, backgroundColor: theme.colors.surface1 },
                ]}
              >
                <Pressable
                  style={styles.itemPress}
                  accessibilityRole="button"
                  accessibilityLabel={item.name}
                  accessibilityState={selected ? { selected: on } : undefined}
                  onPress={() => (selected ? toggle(item.id) : openSheet(item))}
                  onLongPress={() => (selected ? toggle(item.id) : setSelected([item.id]))}
                >
                  {selected ? (
                    <View style={{ paddingLeft: theme.spacing.md }}>
                      <SelectTick checked={on} />
                    </View>
                  ) : null}
                  <View style={styles.itemMain} pointerEvents="none">
                    <ListItem
                      title={item.name}
                      subtitle={item.defaultRate ? `${formatBillMoney(item.defaultRate)} per ${foot ? labels.measure2Unit : labels.measure1Unit}` : "Set price"}
                      value={
                        <AppText variant="caption" weight="semibold" tone={CAPTION_TONE[tone]}>
                          {foot ? labels.measure2Label : labels.measure1Label}
                        </AppText>
                      }
                    />
                  </View>
                </Pressable>
              </View>
            );
          }}
        />
      )}
      {selected ? (
        <SelectionBar
          count={picked.length}
          actions={[
            { label: "Delete", variant: "danger", onPress: () => setConfirmBulkDelete(true) },
            { label: "Set price", onPress: () => { setBulkPrice(""); setBulkSheet("price"); } },
            { label: "Change type", onPress: () => { setBulkKind("point"); setBulkSheet("kind"); } },
          ]}
        />
      ) : (
        <FAB
          label="Add item"
          extended
          icon={<AppIcon name="add" size={22} color={theme.colors.onPrimary} />}
          onPress={() => openSheet(null)}
        />
      )}
      <FormSheet
        visible={bulkSheet === "price"}
        title={`Set price for ${picked.length} items`}
        onClose={() => setBulkSheet(null)}
        onSave={applyBulkPrice}
      >
        <FormField
          label="Price"
          prefix="₹"
          helperText="Same price for every selected item."
          inputProps={{ value: bulkPrice, onChangeText: setBulkPrice, keyboardType: "decimal-pad" }}
        />
      </FormSheet>
      <FormSheet
        visible={bulkSheet === "kind"}
        title={`Change type for ${picked.length} items`}
        onClose={() => setBulkSheet(null)}
        onSave={() => void runBulk(() => BillCatalogRepository.bulkUpdate(picked, { kind: bulkKind }), "Type updated.")}
      >
        <SegmentedControl
          options={[
            { value: "point", label: labels.measure1Label },
            { value: "foot", label: labels.measure2Label },
          ]}
          value={bulkKind}
          onChange={(v) => setBulkKind(v as Kind)}
        />
      </FormSheet>
      <ConfirmModal
        visible={confirmBulkDelete}
        title={`Delete ${picked.length} items?`}
        message="They will be removed from the catalogue. Existing bills keep their copy."
        confirmLabel="Delete"
        variant="destructive"
        onCancel={() => setConfirmBulkDelete(false)}
        onConfirm={() => {
          setConfirmBulkDelete(false);
          void runBulk(() => BillCatalogRepository.bulkDelete(picked), "Items removed.");
        }}
      />
      <FormSheet
        visible={!!sheet}
        title={sheet?.editing ? "Edit item" : "Add item"}
        onClose={() => setSheet(null)}
        onSave={() => void handleSave()}
        saving={saving}
      >
        <View style={{ rowGap: theme.spacing.md }}>
          <FormField label="Name" inputProps={{ value: name, onChangeText: setName, placeholder: "e.g. Ceiling Light" }} />
          <SegmentedControl
            options={[
              { value: "point", label: labels.measure1Label },
              { value: "foot", label: labels.measure2Label },
            ]}
            value={kind}
            onChange={(v) => setKind(v as Kind)}
          />
          <FormField
            label="Price"
            prefix="₹"
            helperText={`Rupees per ${kind === "foot" ? labels.measure2Unit : labels.measure1Unit}. Copied onto new bill lines.`}
            inputProps={{ value: rateText, onChangeText: setRateText, keyboardType: "decimal-pad" }}
          />
          {sheet?.editing ? (
            <AppButton
              title="Delete item"
              variant="dangerOutline"
              style={{ alignSelf: "stretch" }}
              onPress={() => {
                setPendingDelete(sheet.editing);
                setSheet(null);
              }}
            />
          ) : null}
        </View>
      </FormSheet>
      <ConfirmModal
        visible={!!pendingDelete}
        title="Delete item?"
        message={`"${pendingDelete?.name ?? ""}" will be removed from the catalogue. Existing bills keep their copy.`}
        confirmLabel="Delete"
        variant="destructive"
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          const target = pendingDelete;
          setPendingDelete(null);
          if (target) void run(() => BillCatalogRepository.delete(target.id), "Item removed.", "Could not remove item.");
        }}
      />
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  emptyContent: { flexGrow: 1, justifyContent: "center" },
  card: { overflow: "hidden", borderWidth: 1.5 },
  itemPress: { flex: 1, flexDirection: "row", alignItems: "center" },
  itemMain: { flex: 1 },
  headerActions: { flexDirection: "row" },
  bulkBar: { position: "absolute", left: 0, right: 0, bottom: 0, flexDirection: "row", borderTopWidth: StyleSheet.hairlineWidth },
});
