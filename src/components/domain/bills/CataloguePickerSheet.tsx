import { AppButton, AppIcon, AppModal, AppText, ChipGroup, FormField, SheetScaffold, StatusPill } from "@/components";
import type { BillCatalogItem } from "@/models";
import { BillCatalogRepository } from "@/repositories";
import { BusinessDetailsService, MEASURE_DEFAULTS, type BillLabels } from "@/services/BusinessDetailsService";
import { useAppTheme } from "@/theme";
import { normaliseBillName } from "@/constants/billCatalog";
import React, { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

interface Props {
  visible: boolean;
  onClose: () => void;
  onPick: (items: BillCatalogItem[]) => void;
  excludeNames?: string[];
}

// Round tick used by the picker and by catalogue selection mode.
export const SelectTick: React.FC<{ checked: boolean; disabled?: boolean }> = ({ checked, disabled }) => {
  const { theme } = useAppTheme();
  return checked ? (
    <View style={{ opacity: disabled ? 0.4 : 1 }}>
      <AppIcon name="check" size={24} color={theme.colors.primary} />
    </View>
  ) : (
    <View style={[styles.ring, { borderColor: theme.colors.border }]} />
  );
};

// Multi-select list of catalogue items; names already on the target are shown ticked and disabled.
export const CataloguePickerSheet: React.FC<Props> = ({ visible, onClose, onPick, excludeNames = [] }) => {
  const { theme } = useAppTheme();
  const [items, setItems] = useState<BillCatalogItem[]>([]);
  const [labels, setLabels] = useState<BillLabels>(MEASURE_DEFAULTS);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [picked, setPicked] = useState<string[]>([]);

  useEffect(() => {
    if (!visible) return;
    setSearch("");
    setFilter("all");
    setPicked([]);
    Promise.all([BillCatalogRepository.list(), BusinessDetailsService.getLabels()])
      .then(([list, l]) => {
        setItems(list);
        setLabels(l);
      })
      .catch(() => setItems([]));
  }, [visible]);

  const excluded = useMemo(() => new Set(excludeNames.map(normaliseBillName)), [excludeNames]);
  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter(
      (i) => (filter === "all" || i.kind === filter) && (!q || i.name.toLowerCase().includes(q)),
    );
  }, [items, search, filter]);

  const toggle = (id: string): void => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <AppModal visible={visible} onRequestClose={onClose} variant="bottom" animationType="slide">
      <SheetScaffold title="Add from catalogue" onClose={onClose}>
        <View style={{ rowGap: theme.spacing.md, paddingBottom: theme.spacing.md }}>
          <FormField label="Search" inputProps={{ value: search, onChangeText: setSearch, placeholder: "Search items" }} />
          <ChipGroup
            options={[
              { key: "all", label: "All" },
              { key: "point", label: labels.measure1Label },
              { key: "foot", label: labels.measure2Label },
            ]}
            value={filter}
            onChange={setFilter}
          />
          <ScrollView style={styles.list} keyboardShouldPersistTaps="handled">
            {shown.length === 0 ? (
              <AppText variant="body" tone="secondary">
                No items to show.
              </AppText>
            ) : (
              shown.map((i) => {
                const locked = excluded.has(normaliseBillName(i.name));
                return (
                  <Pressable
                    key={i.id}
                    disabled={locked}
                    onPress={() => toggle(i.id)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: locked || picked.includes(i.id), disabled: locked }}
                    accessibilityLabel={i.name}
                    style={[styles.row, { columnGap: theme.spacing.md }]}
                  >
                    <SelectTick checked={locked || picked.includes(i.id)} disabled={locked} />
                    <AppText variant="body" tone={locked ? "secondary" : "primary"} style={styles.name}>
                      {i.name}
                    </AppText>
                    <StatusPill
                      label={i.kind === "foot" ? labels.measure2Label : labels.measure1Label}
                      tone={i.kind === "foot" ? "warning" : "primary"}
                    />
                  </Pressable>
                );
              })
            )}
          </ScrollView>
          <AppButton
            title={`Add ${picked.length}`}
            fullWidth
            disabled={picked.length === 0}
            onPress={() => onPick(items.filter((i) => picked.includes(i.id)))}
          />
        </View>
      </SheetScaffold>
    </AppModal>
  );
};

const styles = StyleSheet.create({
  list: { maxHeight: 360 },
  row: { flexDirection: "row", alignItems: "center", minHeight: 44 },
  name: { flex: 1 },
  ring: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, margin: 1 },
});
