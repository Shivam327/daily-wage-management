import { format } from "date-fns";
import {
  AppButton,
  AppIcon,
  AppScreen,
  AppText,
  BottomActionBar,
  ConfirmModal,
  DateField,
  EmptyState,
  FormField,
  IconButton,
  ListItem,
  ScreenHeader,
  showError,
  showSuccess,
  SkeletonRow,
} from "@/components";
import { AreaNameSheet } from "@/components/domain/bills/AreaNameSheet";
import { CataloguePickerSheet } from "@/components/domain/bills/CataloguePickerSheet";
import { CollapsibleAreaHeader } from "@/components/domain/bills/CollapsibleAreaHeader";
import { AreaRepeatStepper } from "@/components/domain/bills/AreaRepeatStepper";
import { BillItemFormSheet, type BillItemInput } from "@/components/domain/bills/BillItemFormSheet";
import { ExtraWorkSheet, type ExtraWorkInput } from "@/components/domain/bills/ExtraWorkSheet";
import { TemplatePickerSheet } from "@/components/domain/bills/TemplatePickerSheet";
import type { Bill, BillArea, BillCatalogItem, BillItem } from "@/models";
import { BillCatalogRepository, BillRepository, BillTemplateRepository, type BillTemplateWithItems } from "@/repositories";
import { BillService } from "@/services/BillService";
import { BusinessDetailsService, MEASURE_DEFAULTS, type BillLabels } from "@/services/BusinessDetailsService";
import { useAppTheme } from "@/theme";
import { applyTemplate, areaAmount, areaFeet, areaPoints, billFeet, billPoints, billTotal, lineAmount, newBillId } from "@/utils/billMath";
import { formatBillMoney } from "@/utils/formatters";
import { NativeStackScreenProps as StackScreenProps } from "@react-navigation/native-stack";
import React, { useEffect, useRef, useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";

type Props = StackScreenProps<{ BillEditor: { billId: string } }, "BillEditor">;

type AreaSheet = { mode: "add" } | { mode: "rename"; area: BillArea };
type ItemSheet = { areaId: string; editing: BillItem | null };
type ExtraSheet = { areaId: string; editing: BillItem | null };

const num = (s: string): number => {
  const n = Number(s.replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : 0;
};
const fmt = (n: number): string => String(Math.round(n * 100) / 100);

const todayIso = (): string => format(new Date(), "yyyy-MM-dd");

export const BillEditorScreen: React.FC<Props> = ({ navigation, route }) => {
  const { billId } = route.params;
  const { theme } = useAppTheme();
  const [loading, setLoading] = useState(true);
  const [bill, setBill] = useState<Bill | null>(null);
  const [title, setTitle] = useState("");
  const [billDate, setBillDate] = useState(todayIso());
  const [notes, setNotes] = useState("");
  const [areas, setAreas] = useState<BillArea[]>([]);
  const [items, setItems] = useState<BillItem[]>([]);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [labels, setLabels] = useState<BillLabels>(MEASURE_DEFAULTS);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [catalogueArea, setCatalogueArea] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [extraSheet, setExtraSheet] = useState<ExtraSheet | null>(null);
  const busy = useRef(false);
  const [areaSheet, setAreaSheet] = useState<AreaSheet | null>(null);
  const [itemSheet, setItemSheet] = useState<ItemSheet | null>(null);
  const [deleteArea, setDeleteArea] = useState<BillArea | null>(null);
  const [discardAction, setDiscardAction] = useState<(() => void) | null>(null);
  const allowLeave = useRef(false);

  useEffect(() => {
    BillRepository.getFull(billId)
      .then((full) => {
        if (!full) return;
        setBill(full.bill);
        setTitle(full.bill.title ?? "");
        setBillDate(full.bill.billDate);
        setNotes(full.bill.notes ?? "");
        setAreas(full.areas);
        setItems(full.items);
        // More than 2 areas: start collapsed so you don't scroll through everything.
        if (full.areas.length > 2) setCollapsed(new Set(full.areas.map((a) => a.id)));
      })
      .catch(() => showError("Could not load bill."))
      .finally(() => setLoading(false));
    BusinessDetailsService.getLabels().then(setLabels).catch(() => undefined);
  }, [billId]);

  // Leaving right after "New bill" with nothing typed removes the empty draft.
  useEffect(() => () => void BillService.deleteEmptyDraftIfUntouched(billId).catch(() => undefined), [billId]);

  // Warn before leaving with unsaved changes (header back, hardware back, swipe).
  useEffect(
    () =>
      navigation.addListener("beforeRemove", (e) => {
        if (!dirty || allowLeave.current) return;
        e.preventDefault();
        setDiscardAction(() => () => {
          allowLeave.current = true;
          navigation.dispatch(e.data.action);
        });
      }),
    [navigation, dirty],
  );

  const edit = <T,>(setter: React.Dispatch<React.SetStateAction<T>>) => (v: T) => {
    setter(v);
    setDirty(true);
  };

  const touch = (): void => setDirty(true);

  const addArea = (name: string, newItems: (areaId: string) => BillItem[] = () => []): void => {
    const id = newBillId("area");
    setAreas((a) => [...a, { id, billId, name, sortOrder: a.length, repeatCount: 1 }]);
    // Past 2 areas, fold the others so the new one is the one in view.
    if (areas.length >= 2) setCollapsed(new Set(areas.map((a) => a.id)));
    setItems((l) => [...l, ...newItems(id)]);
    touch();
  };

  const submitArea = (name: string): void => {
    if (areaSheet?.mode === "rename") {
      const id = areaSheet.area.id;
      setAreas((a) => a.map((x) => (x.id === id ? { ...x, name } : x)));
      touch();
    } else {
      addArea(name);
    }
    setAreaSheet(null);
  };

  const pickTemplate = async (t: BillTemplateWithItems): Promise<void> => {
    if (busy.current) return;
    busy.current = true;
    setPickerOpen(false);
    try {
      const rates = await BillCatalogRepository.ratesByName();
      addArea(t.name, (areaId) => applyTemplate(t.items, billId, areaId, rates));
    } finally {
      busy.current = false;
    }
  };

  const upsertItem = (areaId: string, editing: BillItem | null, fields: Partial<BillItem>): void => {
    if (editing) {
      setItems((l) => l.map((x) => (x.id === editing.id ? { ...x, ...fields } : x)));
    } else {
      setItems((l) => [
        ...l,
        { id: newBillId("item"), billId, areaId, name: "", unit: "", qty: 0, rate: 0, amount: 0, sortOrder: l.length, kind: "point", groupLabel: null, ...fields },
      ]);
    }
    touch();
  };

  const submitItem = (input: BillItemInput): void => {
    if (itemSheet) upsertItem(itemSheet.areaId, itemSheet.editing, { ...input, amount: lineAmount({ ...input, rate: input.rate }), noteText: null });
    setItemSheet(null);
  };

  const pickCatalogue = (picked: BillCatalogItem[]): void => {
    const areaId = catalogueArea;
    setCatalogueArea(null);
    if (!areaId || picked.length === 0) return;
    setItems((l) => [
      ...l,
      ...picked.map((c, k) => ({
        id: newBillId("item"),
        billId,
        areaId,
        name: c.name,
        unit: c.kind === "foot" ? "ft" : "point",
        qty: 0,
        feet: c.kind === "foot" ? 0 : null,
        rate: c.defaultRate,
        amount: 0,
        sortOrder: l.length + k,
        kind: c.kind,
        groupLabel: null,
        noteText: null,
      })),
    ]);
    touch();
  };

  const toggleArea = (id: string): void =>
    setCollapsed((c) => {
      const n = new Set(c);
      if (!n.delete(id)) n.add(id);
      return n;
    });

  const submitExtra = (input: ExtraWorkInput): void => {
    if (extraSheet) {
      upsertItem(extraSheet.areaId, extraSheet.editing, {
        name: input.name,
        kind: "extra",
        unit: "",
        qty: 1,
        feet: null,
        groupLabel: null,
        noteText: input.noteText || null,
        rate: input.amount,
        amount: input.amount,
      });
    }
    setExtraSheet(null);
  };

  const duplicateArea = (area: BillArea): void => {
    const id = newBillId("area");
    setAreas((a) => [...a, { ...area, id, name: `${area.name} (copy)`, sortOrder: a.length }]);
    setItems((l) => [
      ...l,
      ...l.filter((i) => i.areaId === area.id).map((i, k) => ({ ...i, id: newBillId("item"), areaId: id, sortOrder: l.length + k })),
    ]);
    touch();
  };

  const saveAsTemplate = async (area: BillArea): Promise<void> => {
    try {
      await BillTemplateRepository.saveFromArea(area.name, items.filter((i) => i.areaId === area.id));
      showSuccess(`Saved "${area.name}" as a template.`);
    } catch (e) {
      console.error(e);
      showError("Could not save template.");
    }
  };

  const areaMenu = (area: BillArea): void =>
    Alert.alert(area.name, undefined, [
      { text: "Rename", onPress: () => setAreaSheet({ mode: "rename", area }) },
      { text: "Duplicate area", onPress: () => duplicateArea(area) },
      { text: "Save as template", onPress: () => void saveAsTemplate(area) },
      { text: "Delete", style: "destructive", onPress: () => setDeleteArea(area) },
      { text: "Cancel", style: "cancel" },
    ]);

  const save = async (): Promise<void> => {
    setSaving(true);
    try {
      // sortOrder = array index; areas first, items grouped per area keep their relative order.
      const orderedAreas = areas.map((a, i) => ({ ...a, sortOrder: i }));
      const orderedItems = items.map((it, i) => ({ ...it, sortOrder: i }));
      await BillService.saveDraft(billId, {
        title: title.trim(),
        billDate,
        notes: notes.trim(),
        areas: orderedAreas,
        items: orderedItems,
      });
      allowLeave.current = true;
      showSuccess(bill?.docType === "quotation" ? "Quotation saved." : "Bill saved.");
      navigation.goBack();
    } catch (error) {
      console.error(error);
      showError("Could not save bill.");
    } finally {
      setSaving(false);
    }
  };

  const gap = { rowGap: theme.spacing.md };
  const pad = { paddingHorizontal: theme.spacing.lg };

  if (loading) {
    return (
      <AppScreen>
        <ScreenHeader title="Edit bill" onBack={() => navigation.goBack()} />
        <View style={pad}>
          {[0, 1, 2].map((k) => (
            <SkeletonRow key={k} />
          ))}
        </View>
      </AppScreen>
    );
  }

  if (!bill || bill.status !== "draft") {
    return (
      <AppScreen>
        <ScreenHeader title="Edit bill" onBack={() => navigation.goBack()} />
        <View style={[pad, styles.center, gap]}>
          <AppText variant="body" tone="secondary" style={styles.centerText}>
            {bill ? "Sent bills cannot be edited. Use Duplicate as new version on the bill page." : "Bill not found."}
          </AppText>
          <AppButton title="Back" variant="secondary" onPress={() => navigation.goBack()} />
        </View>
      </AppScreen>
    );
  }

  const points = billPoints(areas, items);
  const feet = billFeet(areas, items);
  const total = billTotal(areas, items);
  const money = formatBillMoney;

  return (
    <AppScreen>
      <ScreenHeader title={bill.billNumber ? `Edit ${bill.billNumber}` : "Edit bill"} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={[pad, gap, { paddingBottom: theme.spacing.xl * 4 }]} keyboardShouldPersistTaps="handled">
        <FormField label="Title (optional)" inputProps={{ value: title, onChangeText: edit(setTitle), placeholder: "e.g. Ground floor wiring" }} />
        <DateField label="Bill date" value={billDate} onChange={edit(setBillDate)} />
        <FormField
          label="Notes"
          inputProps={{ value: notes, onChangeText: edit(setNotes), multiline: true, numberOfLines: 3, textAlignVertical: "top" }}
        />

        {areas.length === 0 ? (
          <View>
            <EmptyState iconName="list" title="Add the first area" message="Areas are parts of the job, like Bedroom 1 or Kitchen." />
            <AppButton title="Add area" onPress={() => setPickerOpen(true)} />
          </View>
        ) : (
          <>
            {areas.length >= 2 ? (
              <AppText
                variant="body"
                tone="primary"
                weight="semibold"
                accessibilityRole="button"
                style={styles.collapseAll}
                onPress={() => setCollapsed(collapsed.size < areas.length ? new Set(areas.map((x) => x.id)) : new Set())}
              >
                {collapsed.size < areas.length ? "Collapse all" : "Expand all"}
              </AppText>
            ) : null}
            {areas.map((area) => {
              const areaItems = items.filter((i) => i.areaId === area.id);
              const aPts = areaPoints(items, area.id, area.repeatCount);
              const aFt = areaFeet(items, area.id, area.repeatCount);
              const aAmt = areaAmount(items, area.id, area.repeatCount);
              const isCollapsed = collapsed.has(area.id);
              return (
                <View key={area.id}>
                  <CollapsibleAreaHeader
                    name={area.name}
                    summary={`x ${area.repeatCount || 1} · ${labels.measure1Label} ${fmt(aPts)} · ${labels.measure2Label} ${fmt(aFt)} · ${money(aAmt)}`}
                    collapsed={isCollapsed}
                    onToggle={() => toggleArea(area.id)}
                    right={
                      <>
                        <AreaRepeatStepper
                          value={area.repeatCount || 1}
                          onChange={(n) => {
                            setAreas((a) => a.map((x) => (x.id === area.id ? { ...x, repeatCount: n } : x)));
                            touch();
                          }}
                        />
                        <IconButton
                          icon={<AppIcon name="more" size={20} color={theme.colors.textSecondary} />}
                          accessibilityLabel={`Options for ${area.name}`}
                          onPress={() => areaMenu(area)}
                        />
                      </>
                    }
                  />
                  {isCollapsed ? null : (
                    <>
                  <View style={[styles.card, { borderRadius: theme.radius.lg, borderColor: theme.colors.border }]}>
                    {areaItems.map((item, idx) => {
                      const isExtra = item.kind === "extra";
                      const isFoot = item.kind === "foot";
                      const qty = isFoot ? item.feet ?? 0 : item.qty;
                      return (
                        <View key={item.id}>
                          {idx > 0 ? <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: theme.colors.border }} /> : null}
                          <View style={styles.itemRow}>
                            <ListItem
                              style={styles.flex}
                              title={item.name}
                              subtitle={
                                isExtra
                                  ? item.noteText || "Extra work"
                                  : qty > 0 && !item.rate
                                    ? `${fmt(qty)} ${isFoot ? labels.measure2Unit : labels.measure1Unit} · No rate`
                                    : `${fmt(qty)} x ${money(item.rate)}`
                              }
                              value={isExtra ? (item.amount ? money(item.amount) : "") : item.rate ? money(lineAmount(item)) : ""}
                              onPress={() =>
                                isExtra
                                  ? setExtraSheet({ areaId: area.id, editing: item })
                                  : setItemSheet({ areaId: area.id, editing: item })
                              }
                            />
                            <IconButton
                              icon={<AppIcon name="delete" size={20} color={theme.colors.error} />}
                              accessibilityLabel={`Delete ${item.name}`}
                              onPress={() => {
                                setItems((l) => l.filter((x) => x.id !== item.id));
                                touch();
                              }}
                            />
                          </View>
                        </View>
                      );
                    })}
                  </View>
                  <View style={[styles.itemRow, { columnGap: theme.spacing.sm, marginTop: theme.spacing.sm }]}>
                    <AppButton
                      title="Add item"
                      variant="secondary"
                      style={styles.flex}
                      onPress={() => setItemSheet({ areaId: area.id, editing: null })}
                    />
                    <AppButton
                      title="Add extra work"
                      variant="secondary"
                      style={styles.flex}
                      onPress={() => setExtraSheet({ areaId: area.id, editing: null })}
                    />
                  </View>
                  <AppButton
                    title="Add several from catalogue"
                    variant="secondary"
                    style={{ marginTop: theme.spacing.sm }}
                    onPress={() => setCatalogueArea(area.id)}
                  />
                    </>
                  )}
                </View>
              );
            })}
            <AppButton title="Add area" variant="secondary" onPress={() => setPickerOpen(true)} />
          </>
        )}
      </ScrollView>

      <View style={[styles.totalRow, { backgroundColor: theme.colors.surface1, paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.md }]}>
        <View>
          <AppText variant="caption" tone="secondary">
            {labels.measure1Label}
          </AppText>
          <AppText variant="body" weight="semibold">
            {fmt(points)}
          </AppText>
        </View>
        <View>
          <AppText variant="caption" tone="secondary">
            {labels.measure2Label}
          </AppText>
          <AppText variant="body" weight="semibold">
            {fmt(feet)}
          </AppText>
        </View>
        <View style={styles.end}>
          <AppText variant="caption" tone="secondary">
            Amount
          </AppText>
          <AppText variant="title" weight="semibold">
            {money(total)}
          </AppText>
        </View>
      </View>
      <BottomActionBar primaryLabel="Save" onPrimaryPress={() => void save()} primaryLoading={saving} />

      <TemplatePickerSheet
        visible={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onBlank={() => {
          setPickerOpen(false);
          setAreaSheet({ mode: "add" });
        }}
        onTemplate={(t) => void pickTemplate(t)}
      />
      <AreaNameSheet
        visible={!!areaSheet}
        initialName={areaSheet?.mode === "rename" ? areaSheet.area.name : undefined}
        onClose={() => setAreaSheet(null)}
        onSubmit={submitArea}
      />
      <BillItemFormSheet
        visible={!!itemSheet}
        initial={itemSheet?.editing}
        onClose={() => setItemSheet(null)}
        onSubmit={submitItem}
      />
      <CataloguePickerSheet
        visible={!!catalogueArea}
        onClose={() => setCatalogueArea(null)}
        onPick={pickCatalogue}
        excludeNames={items.filter((i) => i.areaId === catalogueArea).map((i) => i.name)}
      />
      <ExtraWorkSheet visible={!!extraSheet} initial={extraSheet?.editing} onClose={() => setExtraSheet(null)} onSubmit={submitExtra} />
      <ConfirmModal
        visible={!!deleteArea}
        title="Delete area?"
        message={`"${deleteArea?.name ?? ""}" and all its items will be removed from this bill.`}
        confirmLabel="Delete"
        variant="destructive"
        onCancel={() => setDeleteArea(null)}
        onConfirm={() => {
          const target = deleteArea;
          setDeleteArea(null);
          if (!target) return;
          setAreas((a) => a.filter((x) => x.id !== target.id));
          setItems((l) => l.filter((x) => x.areaId !== target.id));
          setDirty(true);
        }}
      />
      <ConfirmModal
        visible={!!discardAction}
        title="Discard changes?"
        message="Your unsaved changes to this bill will be lost."
        confirmLabel="Discard"
        variant="destructive"
        onCancel={() => setDiscardAction(null)}
        onConfirm={() => {
          const go = discardAction;
          setDiscardAction(null);
          go?.();
        }}
      />
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  centerText: { textAlign: "center" },
  collapseAll: { alignSelf: "flex-end", paddingVertical: 12 },
  card: { overflow: "hidden", borderWidth: StyleSheet.hairlineWidth },
  itemRow: { flexDirection: "row", alignItems: "center" },
  totalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  end: { alignItems: "flex-end" },
});
