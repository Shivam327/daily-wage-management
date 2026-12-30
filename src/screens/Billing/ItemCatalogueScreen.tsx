import {
  AppButton,
  AppIcon,
  AppScreen,
  ChipGroup,
  ConfirmModal,
  EmptyState,
  FAB,
  FormField,
  FormSheet,
  IconButton,
  ListItem,
  ScreenHeader,
  SegmentedControl,
  showError,
  showSuccess,
  SkeletonRow,
} from "@/components";
import type { BillCatalogItem } from "@/models";
import { BillCatalogRepository } from "@/repositories";
import { SelectTick } from "@/components/domain/bills/CataloguePickerSheet";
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
  const [confirmClear, setConfirmClear] = useState(false);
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
      <ScreenHeader
        title={selected ? `${picked.length} selected` : "Item catalogue"}
        onBack={() => (selected ? setSelected(null) : navigation.goBack())}
      />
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
              <View style={{ paddingBottom: theme.spacing.md }}>
                <FormField
                  label="Search"
                  inputProps={{ value: search, onChangeText: setSearch, placeholder: "Search items" }}
                />
                {selected ? (
                  <View style={styles.headerActions}>
                    <AppButton title="Select all" variant="ghost" size="sm" onPress={() => setSelected(rows.map((r) => r.id))} />
                    <AppButton title="Clear" variant="ghost" size="sm" onPress={() => setSelected([])} />
                  </View>
                ) : null}
                <ChipGroup
                  options={[
                    { key: "all", label: "All" },
                    { key: "point", label: labels.measure1Label },
                    { key: "foot", label: labels.measure2Label },
                  ]}
                  value={filter}
                  onChange={setFilter}
                  containerStyle={{ paddingTop: theme.spacing.sm }}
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
          ListFooterComponent={
            items.length ? (
              <View style={{ rowGap: theme.spacing.sm, marginTop: theme.spacing.lg }}>
                <AppButton title="Clear all" variant="danger" fullWidth onPress={() => setConfirmClear(true)} />
              </View>
            ) : undefined
          }
          renderItem={({ item }) => {
            const on = picked.includes(item.id);
            const main = (
              <ListItem
                style={styles.itemMain}
                title={item.name}
                status={{ label: item.kind === "foot" ? labels.measure2Label : labels.measure1Label, tone: item.kind === "foot" ? "warning" : "primary" }}
                statusInline
                subtitle={item.defaultRate ? `${formatBillMoney(item.defaultRate)} per ${item.kind === "foot" ? labels.measure2Unit : labels.measure1Unit}` : "Set price"}
              />
            );
            return (
              <View style={[styles.itemRow, { backgroundColor: theme.colors.surface1 }]}>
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
                    {main}
                  </View>
                </Pressable>
                {selected ? null : (
                  <IconButton
                    icon={<AppIcon name="delete" size={22} color={theme.colors.error} />}
                    accessibilityLabel={`Delete ${item.name}`}
                    onPress={() => setPendingDelete(item)}
                  />
                )}
              </View>
            );
          }}
        />
      )}
      {selected ? (
        <View
          style={[
            styles.bulkBar,
            { backgroundColor: theme.colors.surface1, borderTopColor: theme.colors.border, padding: theme.spacing.md, columnGap: theme.spacing.sm },
          ]}
        >
          <AppButton title="Delete" variant="danger" disabled={!picked.length} style={styles.itemMain} onPress={() => setConfirmBulkDelete(true)} />
          <AppButton
            title="Set price"
            variant="secondary"
            disabled={!picked.length}
            style={styles.itemMain}
            onPress={() => {
              setBulkPrice("");
              setBulkSheet("price");
            }}
          />
          <AppButton
            title="Change type"
            variant="secondary"
            disabled={!picked.length}
            style={styles.itemMain}
            onPress={() => {
              setBulkKind("point");
              setBulkSheet("kind");
            }}
          />
        </View>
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
      <ConfirmModal
        visible={confirmClear}
        title="Clear all items?"
        message="Every catalogue item will be removed. Existing bills keep their copy."
        confirmLabel="Clear all"
        variant="destructive"
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          setConfirmClear(false);
          void run(() => BillCatalogRepository.clearAll(), "Catalogue cleared.", "Could not clear items.");
        }}
      />
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  emptyContent: { flexGrow: 1, justifyContent: "center" },
  itemRow: { flexDirection: "row", alignItems: "center" },
  itemPress: { flex: 1, flexDirection: "row", alignItems: "center" },
  itemMain: { flex: 1 },
  headerActions: { flexDirection: "row" },
  bulkBar: { position: "absolute", left: 0, right: 0, bottom: 0, flexDirection: "row", borderTopWidth: StyleSheet.hairlineWidth },
});
