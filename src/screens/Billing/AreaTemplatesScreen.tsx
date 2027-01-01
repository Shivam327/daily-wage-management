import {
  AppButton,
  AppIcon,
  AppScreen,
  AppText,
  BottomActionBar,
  SelectionBar,
  SelectionToolbar,
  ConfirmModal,
  EmptyState,
  FAB,
  FormField,
  FormSheet,
  ListItem,
  ScreenHeader,
  SegmentedControl,
  showError,
  showSuccess,
  SkeletonRow,
} from "@/components";
import type { BillTemplateItem } from "@/models";
import {
  BillTemplateRepository,
  type BillTemplateWithItems,
} from "@/repositories";
import { AddRow } from "@/components/domain/bills/AddRow";
import { CAPTION_TONE } from "@/components/domain/bills/SiteBillsTab";
import {
  CataloguePickerSheet,
  SelectTick,
} from "@/components/domain/bills/CataloguePickerSheet";
import {
  BusinessDetailsService,
  MEASURE_DEFAULTS,
  type BillLabels,
} from "@/services/BusinessDetailsService";
import { useAppTheme } from "@/theme";
import { animateListChange } from "@/utils/layoutAnimation";
import { newBillId } from "@/utils/billMath";
import { useFocusEffect } from "@react-navigation/native";
import { NativeStackScreenProps as StackScreenProps } from "@react-navigation/native-stack";
import React, { useState } from "react";
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

type Props = StackScreenProps<{ BillTemplates: undefined }, "BillTemplates">;
type Line = Pick<BillTemplateItem, "name" | "kind" | "groupLabel">;
type Draft = { id: string | null; name: string; lines: Line[] };

export const AreaTemplatesScreen: React.FC<Props> = ({ navigation }) => {
  const { theme } = useAppTheme();
  const [templates, setTemplates] = useState<BillTemplateWithItems[]>([]);
  const [labels, setLabels] = useState<BillLabels>(MEASURE_DEFAULTS);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [lineSheet, setLineSheet] = useState<{ index: number | null } | null>(
    null,
  );
  const [lineName, setLineName] = useState("");
  const [lineKind, setLineKind] = useState<Line["kind"]>("point");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pendingDelete, setPendingDelete] =
    useState<BillTemplateWithItems | null>(null);
  const [tplPicked, setTplPicked] = useState<string[] | null>(null); // template ids; null = not selecting
  const [confirmBulk, setConfirmBulk] = useState(false);
  const [lineFilter, setLineFilter] = useState<"all" | Line["kind"]>("all");
  const [picked, setPicked] = useState<number[] | null>(null); // line indexes; null = not selecting

  const load = async (): Promise<void> => {
    try {
      const [list, l] = await Promise.all([
        BillTemplateRepository.list(),
        BusinessDetailsService.getLabels(),
      ]);
      animateListChange();
      setTemplates(list);
      setLabels(l);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      load().catch(() => showError("Could not load templates."));
    }, []),
  );

  const run = async (
    fn: () => Promise<void>,
    ok: string,
    fail: string,
  ): Promise<void> => {
    try {
      await fn();
      await load();
      showSuccess(ok);
    } catch (error) {
      console.error(error);
      showError(fail);
    }
  };

  const openTemplate = (t: BillTemplateWithItems | null): void =>
    setDraft({
      id: t?.id ?? null,
      name: t?.name ?? "",
      lines: (t?.items ?? []).map(({ name, kind, groupLabel }) => ({
        name,
        kind,
        groupLabel,
      })),
    });

  const saveTemplate = async (): Promise<void> => {
    if (!draft) return;
    const name = draft.name.trim();
    if (!name) return showError("Template name is required.");
    setSaving(true);
    try {
      if (draft.id) {
        await BillTemplateRepository.update(draft.id, { name }, draft.lines);
      } else {
        const sortOrder =
          templates.reduce((m, t) => Math.max(m, t.sortOrder), -1) + 1;
        await BillTemplateRepository.create(
          { id: newBillId("bill-tpl"), name, sortOrder },
          draft.lines,
        );
      }
      setDraft(null);
      await load();
      showSuccess("Template saved.");
    } catch (error) {
      console.error(error);
      showError("Could not save template.");
    } finally {
      setSaving(false);
    }
  };

  const setLines = (fn: (l: Line[]) => Line[]): void =>
    setDraft((d) => (d ? { ...d, lines: fn(d.lines) } : d));

  const move = (i: number, dir: -1 | 1): void =>
    setLines((l) => {
      const j = i + dir;
      if (j < 0 || j >= l.length) return l;
      const next = [...l];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const openLine = (index: number | null): void => {
    setLineName(index === null ? "" : (draft?.lines[index]?.name ?? ""));
    setLineKind(index === null ? "point" : (draft?.lines[index]?.kind ?? "point"));
    setLineSheet({ index });
  };

  const saveLine = (): void => {
    const name = lineName.trim();
    if (!name) return showError("Line name is required.");
    const at = lineSheet?.index ?? null;
    setLines((l) =>
      at === null
        ? [...l, { name, kind: lineKind, groupLabel: null }]
        : l.map((x, k) => (k === at ? { ...x, name, kind: lineKind } : x)),
    );
    setLineSheet(null);
  };

  const kindLabel = (k: Line["kind"]): string =>
    k === "foot" ? labels.measure2Label : labels.measure1Label;
  const pad = { paddingHorizontal: theme.spacing.lg };

  const editAt = lineSheet?.index ?? null;
  const lineSheetNode = (
    <FormSheet
      visible={!!lineSheet}
      title={editAt === null ? "Add line" : "Edit line"}
      onClose={() => setLineSheet(null)}
      onSave={saveLine}
    >
      <View style={{ rowGap: theme.spacing.md }}>
        <FormField
          label="Name"
          inputProps={{
            value: lineName,
            onChangeText: setLineName,
            placeholder: "e.g. Ceiling Light",
          }}
        />
        <SegmentedControl
          options={[
            { value: "point", label: labels.measure1Label },
            { value: "foot", label: labels.measure2Label },
          ]}
          value={lineKind}
          onChange={(v) => setLineKind(v as Line["kind"])}
        />
        {editAt !== null && draft ? (
          <>
            <View style={{ flexDirection: "row", columnGap: theme.spacing.sm }}>
              <AppButton
                title="Move up"
                variant="secondary"
                style={styles.itemMain}
                disabled={editAt === 0}
                onPress={() => {
                  move(editAt, -1);
                  setLineSheet({ index: editAt - 1 });
                }}
              />
              <AppButton
                title="Move down"
                variant="secondary"
                style={styles.itemMain}
                disabled={editAt === draft.lines.length - 1}
                onPress={() => {
                  move(editAt, 1);
                  setLineSheet({ index: editAt + 1 });
                }}
              />
            </View>
            <AppButton
              title="Delete line"
              variant="dangerOutline"
              style={{ alignSelf: "stretch" }}
              onPress={() => {
                setLines((l) => l.filter((_, k) => k !== editAt));
                setLineSheet(null);
              }}
            />
          </>
        ) : null}
      </View>
    </FormSheet>
  );

  if (draft) {
    return (
      <AppScreen>
        <ScreenHeader
          title={draft.id ? "Edit template" : "New template"}
          onBack={() => setDraft(null)}
        />
        <ScrollView
          contentContainerStyle={[
            pad,
            { rowGap: theme.spacing.md, paddingBottom: 160 },
          ]}
        >
          <FormField
            label="Template name"
            inputProps={{
              value: draft.name,
              onChangeText: (name) => setDraft({ ...draft, name }),
              placeholder: "e.g. Bedroom",
              autoCapitalize: "words",
            }}
          />
          <SelectionToolbar
            title={`Lines (${draft.lines.length})`}
            selecting={!!picked}
            count={picked?.length ?? 0}
            hideStart={draft.lines.length === 0}
            onStart={() => setPicked([])}
            onSelectAll={() => setPicked(draft.lines.map((_, i) => i))}
            onDone={() => setPicked(null)}
          />
          {draft.lines.length > 0 ? (
            <SegmentedControl
              options={[
                { value: "all", label: "All" },
                { value: "point", label: labels.measure1Label },
                { value: "foot", label: labels.measure2Label },
              ]}
              value={lineFilter}
              onChange={(k) => setLineFilter(k as typeof lineFilter)}
            />
          ) : null}
          {draft.lines.length === 0 ? (
            <AppText variant="body" tone="secondary">
              No lines yet. Add the items this section usually has.
            </AppText>
          ) : (
            <View style={{ rowGap: theme.spacing.sm }}>
              {draft.lines.map((line, i) => {
                if (lineFilter !== "all" && line.kind !== lineFilter) return null;
                const tone = line.kind === "foot" ? "warning" : "primary";
                return (
                  <View
                    key={`${i}-${line.name}`}
                    style={[
                      styles.card,
                      { borderRadius: theme.radius.lg, borderColor: theme.tones[tone].border, backgroundColor: theme.colors.surface1 },
                    ]}
                  >
                    <Pressable
                      style={styles.itemRow}
                      accessibilityRole={picked ? "checkbox" : "button"}
                      accessibilityState={picked ? { checked: picked.includes(i) } : undefined}
                      accessibilityLabel={line.name}
                      onPress={() =>
                        picked
                          ? setPicked(picked.includes(i) ? picked.filter((x) => x !== i) : [...picked, i])
                          : openLine(i)
                      }
                    >
                      {picked ? (
                        <View style={{ paddingLeft: theme.spacing.md }}>
                          <SelectTick checked={picked.includes(i)} />
                        </View>
                      ) : null}
                      <View style={styles.itemMain} pointerEvents="none">
                        <ListItem
                          title={line.name}
                          value={
                            <AppText variant="caption" weight="semibold" tone={CAPTION_TONE[tone]}>
                              {kindLabel(line.kind)}
                            </AppText>
                          }
                        />
                      </View>
                    </Pressable>
                  </View>
                );
              })}
            </View>
          )}
          <View
            style={[
              styles.card,
              { borderRadius: theme.radius.lg, borderColor: theme.tones.neutral.border, backgroundColor: theme.colors.surface1 },
            ]}
          >
            <AddRow label="Add from catalogue" onPress={() => setPickerOpen(true)} />
            <View style={{ borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.colors.border }}>
              <AddRow label="Add line" onPress={() => openLine(null)} />
            </View>
          </View>
          {draft.id ? (
            <AppButton
              title="Delete template"
              variant="dangerOutline"
              style={{ alignSelf: "stretch" }}
              onPress={() => {
                const t = templates.find((x) => x.id === draft.id);
                if (t) setPendingDelete(t);
              }}
            />
          ) : null}
        </ScrollView>
        {picked ? (
          <SelectionBar
            count={picked.length}
            actions={[
              {
                label: `Delete ${picked.length}`,
                variant: "danger",
                onPress: () => {
                  setLines((l) => l.filter((_, k) => !picked.includes(k)));
                  setPicked(null);
                },
              },
            ]}
          />
        ) : (
          <BottomActionBar
            primaryLabel="Save template"
            primaryLoading={saving}
            onPrimaryPress={() => void saveTemplate()}
          />
        )}
        {lineSheetNode}
        <CataloguePickerSheet
          visible={pickerOpen}
          onClose={() => setPickerOpen(false)}
          excludeNames={draft.lines.map((l) => l.name)}
          onPick={(picked) => {
            setLines((l) => [
              ...l,
              ...picked.map((i) => ({
                name: i.name,
                kind: i.kind,
                groupLabel: null,
              })),
            ]);
            setPickerOpen(false);
          }}
        />
        <ConfirmModal
          visible={!!pendingDelete}
          title="Delete template?"
          message={`"${pendingDelete?.name ?? ""}" will be removed. Existing bills are not changed.`}
          confirmLabel="Delete"
          variant="destructive"
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => {
            const target = pendingDelete;
            setPendingDelete(null);
            if (target) {
              setDraft(null);
              void run(() => BillTemplateRepository.delete(target.id), "Template removed.", "Could not remove template.");
            }
          }}
        />
      </AppScreen>
    );
  }

  const tplPickedIds = tplPicked ?? [];
  const toggleTpl = (id: string): void =>
    setTplPicked((p) => ((p ?? []).includes(id) ? (p ?? []).filter((x) => x !== id) : [...(p ?? []), id]));

  return (
    <AppScreen>
      <ScreenHeader title="Section templates" onBack={() => navigation.goBack()} />
      {loading ? (
        <View style={pad}>
          {[0, 1, 2].map((k) => (
            <SkeletonRow key={k} />
          ))}
        </View>
      ) : (
        <FlatList
          data={templates}
          keyExtractor={(t) => t.id}
          contentContainerStyle={[
            pad,
            templates.length === 0 && styles.emptyContent,
            { paddingBottom: tplPicked ? 120 : 96 },
          ]}
          ItemSeparatorComponent={() => <View style={{ height: theme.spacing.sm }} />}
          ListHeaderComponent={
            templates.length ? (
              <SelectionToolbar
                title={`Templates (${templates.length})`}
                selecting={!!tplPicked}
                count={tplPickedIds.length}
                onStart={() => setTplPicked([])}
                onSelectAll={() => setTplPicked(templates.map((t) => t.id))}
                onDone={() => setTplPicked(null)}
              />
            ) : undefined
          }
          ListEmptyComponent={
            <EmptyState
              iconName="list"
              title="No templates yet"
              message="A template is a standard list of lines you can copy into a new section."
            />
          }
          renderItem={({ item }) => {
            const on = tplPickedIds.includes(item.id);
            return (
              <View
                style={[
                  styles.card,
                  { borderRadius: theme.radius.lg, borderColor: theme.tones.neutral.border, backgroundColor: theme.colors.surface1 },
                ]}
              >
                <Pressable
                  style={styles.itemRow}
                  accessibilityRole="button"
                  accessibilityLabel={item.name}
                  accessibilityState={tplPicked ? { selected: on } : undefined}
                  onPress={() => (tplPicked ? toggleTpl(item.id) : openTemplate(item))}
                  onLongPress={() => (tplPicked ? toggleTpl(item.id) : setTplPicked([item.id]))}
                >
                  {tplPicked ? (
                    <View style={{ paddingLeft: theme.spacing.md }}>
                      <SelectTick checked={on} />
                    </View>
                  ) : null}
                  <View style={styles.itemMain} pointerEvents="none">
                    <ListItem
                      title={item.name}
                      subtitle={`${item.items.length} ${item.items.length === 1 ? "line" : "lines"}`}
                      chevron={!tplPicked}
                    />
                  </View>
                </Pressable>
              </View>
            );
          }}
        />
      )}
      {tplPicked ? (
        <SelectionBar
          count={tplPickedIds.length}
          actions={[{ label: "Delete", variant: "danger", onPress: () => setConfirmBulk(true) }]}
        />
      ) : (
        <FAB
          label="Add template"
          extended
          icon={<AppIcon name="add" size={22} color={theme.colors.onPrimary} />}
          onPress={() => openTemplate(null)}
        />
      )}
      <ConfirmModal
        visible={confirmBulk}
        title={`Delete ${tplPickedIds.length} templates?`}
        message="They will be removed. Existing bills are not changed."
        confirmLabel="Delete"
        variant="destructive"
        onCancel={() => setConfirmBulk(false)}
        onConfirm={() => {
          setConfirmBulk(false);
          const ids = tplPickedIds;
          setTplPicked(null);
          void run(
            async () => {
              for (const id of ids) await BillTemplateRepository.delete(id);
            },
            "Templates removed.",
            "Could not remove templates.",
          );
        }}
      />
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  emptyContent: { flexGrow: 1, justifyContent: "center" },
  card: { overflow: "hidden", borderWidth: 1.5 },
  itemRow: { flexDirection: "row", alignItems: "center" },
  itemMain: { flex: 1 },
  linesHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
});
