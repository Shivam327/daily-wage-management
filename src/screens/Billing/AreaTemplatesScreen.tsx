import {
  AppButton,
  AppIcon,
  AppScreen,
  AppText,
  BottomActionBar,
  ConfirmModal,
  EmptyState,
  FAB,
  FormField,
  FormSheet,
  IconButton,
  ChipGroup,
  ListItem,
  StatusPill,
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
  const [confirmClear, setConfirmClear] = useState(false);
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

  const openLine = (): void => {
    setLineName("");
    setLineKind("point");
    setLineSheet({ index: null });
  };

  const saveLine = (): void => {
    const name = lineName.trim();
    if (!name) return showError("Line name is required.");
    setLines((l) => [...l, { name, kind: lineKind, groupLabel: null }]);
    setLineSheet(null);
  };

  const kindLabel = (k: Line["kind"]): string =>
    k === "foot" ? labels.measure2Label : labels.measure1Label;
  const pad = { paddingHorizontal: theme.spacing.lg };

  const lineSheetNode = (
    <FormSheet
      visible={!!lineSheet}
      title="Add line"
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
          <View style={styles.linesHeader}>
            <AppText variant="body" weight="semibold" tone="secondary">
              {picked
                ? `${picked.length} selected`
                : `Lines (${draft.lines.length})`}
            </AppText>
            {draft.lines.length > 0 ? (
              <View style={styles.linesHeader}>
                {picked ? (
                  <AppButton
                    title="All"
                    variant="ghost"
                    size="sm"
                    onPress={() => setPicked(draft.lines.map((_, i) => i))}
                  />
                ) : null}
                <AppButton
                  title={picked ? "Done" : "Select"}
                  variant="ghost"
                  size="sm"
                  onPress={() => setPicked(picked ? null : [])}
                />
              </View>
            ) : null}
          </View>
          {draft.lines.length > 0 ? (
            <ChipGroup
              options={[
                { key: "all", label: "All" },
                { key: "point", label: labels.measure1Label },
                { key: "foot", label: labels.measure2Label },
              ]}
              value={lineFilter}
              onChange={(k) => setLineFilter(k as typeof lineFilter)}
            />
          ) : null}
          {draft.lines.length === 0 ? (
            <AppText variant="body" tone="secondary">
              No lines yet. Add the items this area usually has.
            </AppText>
          ) : (
            draft.lines.map((line, i) =>
              lineFilter !== "all" && line.kind !== lineFilter ? null : (
                <View
                  key={`${i}-${line.name}`}
                  style={[
                    styles.itemRow,
                    { backgroundColor: theme.colors.surface1 },
                  ]}
                >
                  {picked ? (
                    <Pressable
                      style={[
                        styles.itemRow,
                        styles.itemMain,
                        {
                          columnGap: theme.spacing.md,
                          padding: theme.spacing.md,
                        },
                      ]}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: picked.includes(i) }}
                      accessibilityLabel={line.name}
                      onPress={() =>
                        setPicked(
                          picked.includes(i)
                            ? picked.filter((x) => x !== i)
                            : [...picked, i],
                        )
                      }
                    >
                      <SelectTick checked={picked.includes(i)} />
                      <AppText variant="body" style={styles.itemMain}>
                        {line.name}
                      </AppText>
                      <StatusPill
                        label={kindLabel(line.kind)}
                        tone={line.kind === "foot" ? "warning" : "primary"}
                      />
                    </Pressable>
                  ) : (
                    <>
                      <ListItem
                        style={styles.itemMain}
                        title={line.name}
                        status={{
                          label: kindLabel(line.kind),
                          tone: line.kind === "foot" ? "warning" : "primary",
                        }}
                        statusInline
                      />
                      <IconButton
                        icon={<AppText variant="body">▲</AppText>}
                        accessibilityLabel={`Move ${line.name} up`}
                        disabled={i === 0}
                        onPress={() => move(i, -1)}
                      />
                      <IconButton
                        icon={<AppText variant="body">▼</AppText>}
                        accessibilityLabel={`Move ${line.name} down`}
                        disabled={i === draft.lines.length - 1}
                        onPress={() => move(i, 1)}
                      />
                      <IconButton
                        icon={
                          <AppIcon
                            name="delete"
                            size={22}
                            color={theme.colors.error}
                          />
                        }
                        accessibilityLabel={`Delete ${line.name}`}
                        onPress={() =>
                          setLines((l) => l.filter((_, k) => k !== i))
                        }
                      />
                    </>
                  )}
                </View>
              ),
            )
          )}
          <AppButton
            title="Add from catalogue"
            variant="secondary"
            fullWidth
            onPress={() => setPickerOpen(true)}
          />
          <AppButton
            title="Add line"
            variant="secondary"
            fullWidth
            onPress={openLine}
          />
        </ScrollView>
        {picked ? (
          <BottomActionBar
            primaryLabel={`Delete ${picked.length}`}
            primaryDisabled={picked.length === 0}
            primaryVariant="danger"
            onPrimaryPress={() => {
              setLines((l) => l.filter((_, k) => !picked.includes(k)));
              setPicked(null);
            }}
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
      </AppScreen>
    );
  }

  return (
    <AppScreen>
      <ScreenHeader title="Area templates" onBack={() => navigation.goBack()} />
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
            { paddingBottom: 96 },
          ]}
          ItemSeparatorComponent={() => (
            <View
              style={{
                height: StyleSheet.hairlineWidth,
                backgroundColor: theme.colors.border,
              }}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              iconName="list"
              title="No templates yet"
              message="A template is a standard list of lines you can copy into a new area."
            />
          }
          ListFooterComponent={
            templates.length ? (
              <View
                style={{
                  rowGap: theme.spacing.sm,
                  marginTop: theme.spacing.lg,
                }}
              >
                <AppButton
                  title="Clear all"
                  variant="danger"
                  fullWidth
                  onPress={() => setConfirmClear(true)}
                />
              </View>
            ) : undefined
          }
          renderItem={({ item }) => (
            <View
              style={[
                styles.itemRow,
                { backgroundColor: theme.colors.surface1 },
              ]}
            >
              <ListItem
                style={styles.itemMain}
                title={item.name}
                subtitle={`${item.items.length} ${item.items.length === 1 ? "line" : "lines"}`}
                onPress={() => openTemplate(item)}
              />
              <IconButton
                icon={
                  <AppIcon name="delete" size={22} color={theme.colors.error} />
                }
                accessibilityLabel={`Delete ${item.name}`}
                onPress={() => setPendingDelete(item)}
              />
            </View>
          )}
        />
      )}
      <FAB
        label="Add template"
        extended
        icon={<AppIcon name="add" size={22} color={theme.colors.onPrimary} />}
        onPress={() => openTemplate(null)}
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
          if (target)
            void run(
              () => BillTemplateRepository.delete(target.id),
              "Template removed.",
              "Could not remove template.",
            );
        }}
      />
      <ConfirmModal
        visible={confirmClear}
        title="Clear all templates?"
        message="Every template and its lines will be removed. Existing bills are not changed."
        confirmLabel="Clear all"
        variant="destructive"
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          setConfirmClear(false);
          void run(
            () => BillTemplateRepository.clearAll(),
            "Templates cleared.",
            "Could not clear templates.",
          );
        }}
      />
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  emptyContent: { flexGrow: 1, justifyContent: "center" },
  itemRow: { flexDirection: "row", alignItems: "center" },
  itemMain: { flex: 1 },
  linesHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
});
