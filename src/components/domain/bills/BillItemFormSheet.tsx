import { AppButton, Chip, ChipGroup, FormField, FormSheet, SegmentedControl, showError } from "@/components";
import type { BillCatalogItem, BillItem } from "@/models";
import { BillCatalogRepository } from "@/repositories";
import { BusinessDetailsService, MEASURE_DEFAULTS, type BillLabels } from "@/services/BusinessDetailsService";
import { useAppTheme } from "@/theme";
import { formatBillMoney } from "@/utils/formatters";
import { normaliseBillName } from "@/constants/billCatalog";
import { lineAmount, newBillId } from "@/utils/billMath";
import React, { useEffect, useState } from "react";
import { View } from "react-native";

const MAX_SUGGESTIONS = 8;

// Point lines carry qty, foot lines carry feet; each line has its own rate (billMath.lineAmount).
export interface BillItemInput {
  name: string;
  kind: "point" | "foot";
  unit: string;
  qty: number;
  feet: number | null;
  rate: number;
}

interface Props {
  visible: boolean;
  initial?: BillItem | null; // set when editing
  onClose: () => void;
  onDelete?: () => void; // shown when editing
  onSubmit: (input: BillItemInput) => void;
}

export const BillItemFormSheet: React.FC<Props> = ({ visible, initial, onClose, onSubmit, onDelete }) => {
  const { theme } = useAppTheme();
  const [labels, setLabels] = useState<BillLabels>(MEASURE_DEFAULTS);
  const [catalogue, setCatalogue] = useState<BillCatalogItem[]>([]);
  const [kind, setKind] = useState<"point" | "foot">("point");
  const [name, setName] = useState("");
  const [amountText, setAmountText] = useState("");
  const [rateText, setRateText] = useState("");
  const [saveToCatalogue, setSaveToCatalogue] = useState(false);
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    if (!visible) return;
    const k = initial?.kind === "foot" ? "foot" : "point";
    const n = initial ? (k === "foot" ? initial.feet : initial.qty) : 0;
    setKind(k);
    setName(initial?.name ?? "");
    setAmountText(n ? String(n) : "");
    setRateText(initial?.rate ? String(initial.rate) : "");
    setSaveToCatalogue(false);
    setError(undefined);
    BillCatalogRepository.list().then(setCatalogue).catch(() => setCatalogue([]));
    BusinessDetailsService.getLabels().then(setLabels).catch(() => undefined);
  }, [visible, initial]);

  // Prefill the rate from the catalogue base price unless the user already typed one.
  const prefillRate = (n: string): void => {
    const key = normaliseBillName(n);
    const hit = catalogue.find((c) => normaliseBillName(c.name) === key);
    if (hit?.defaultRate) setRateText(String(hit.defaultRate));
  };

  const q = name.trim().toLowerCase();
  const known = catalogue.some((c) => c.name.trim().toLowerCase() === q);
  const matches = catalogue
    .filter((c) => !q || (c.name.toLowerCase().includes(q) && c.name.trim().toLowerCase() !== q))
    .slice(0, MAX_SUGGESTIONS);

  const measureLabel = kind === "foot" ? labels.measure2Label : labels.measure1Label;
  const unit = kind === "foot" ? "ft" : "point";

  const previewQty = Number(amountText.replace(",", ".")) || 0;
  const previewRate = Number(rateText.replace(",", ".")) || 0;

  const save = async (): Promise<void> => {
    const trimmed = name.trim();
    const n = Number(amountText.replace(",", "."));
    if (!trimmed) return setError("Item name is required.");
    if (!Number.isFinite(n) || n <= 0) return setError(`${measureLabel} must be greater than 0.`);
    const rate = rateText.trim() ? Number(rateText.replace(",", ".")) : 0;
    if (!Number.isFinite(rate) || rate < 0) return setError("Rate must be 0 or more.");
    if (saveToCatalogue && !known) {
      try {
        const now = new Date().toISOString();
        await BillCatalogRepository.create({
          id: newBillId("bill-catalog"),
          name: trimmed,
          kind,
          unit,
          defaultRate: rate,
          createdAt: now,
          updatedAt: now,
        });
      } catch (e) {
        console.error(e);
        showError("Could not save to catalogue.");
      }
    }
    onSubmit({
      name: trimmed,
      kind,
      unit,
      qty: kind === "point" ? n : 0,
      feet: kind === "foot" ? n : null,
      rate,
    });
  };

  return (
    <FormSheet
      visible={visible}
      title={initial ? "Edit item" : "Add item"}
      onClose={onClose}
      onSave={() => void save()}
      errorText={error}
    >
      <View style={{ rowGap: theme.spacing.md }}>
        {initial ? null : (
          <SegmentedControl
            options={[
              { value: "point", label: labels.measure1Label },
              { value: "foot", label: labels.measure2Label },
            ]}
            value={kind}
            onChange={(v) => setKind(v as "point" | "foot")}
          />
        )}
        <FormField label="Name" inputProps={{ value: name, onChangeText: (t) => { setName(t); if (!rateText) prefillRate(t); }, placeholder: "Type or pick from catalogue" }} />
        {!initial && matches.length > 0 ? (
          <ChipGroup
            label="From catalogue"
            wrap
            options={matches.map((c) => ({ key: c.id, label: c.name }))}
            value=""
            onChange={(id) => {
              const c = catalogue.find((x) => x.id === id);
              if (!c) return;
              setName(c.name);
              setKind(c.kind);
              setRateText(c.defaultRate ? String(c.defaultRate) : "");
            }}
          />
        ) : null}
        <FormField label={measureLabel} inputProps={{ value: amountText, onChangeText: setAmountText, keyboardType: "decimal-pad" }} />
        <FormField
          label={`Rate per ${unit}`}
          prefix="₹"
          inputProps={{ value: rateText, onChangeText: setRateText, keyboardType: "decimal-pad" }}
          helperText={`Amount ${formatBillMoney(lineAmount({ kind, qty: kind === "point" ? previewQty : 0, feet: kind === "foot" ? previewQty : null, rate: previewRate }))}`}
        />
        {!known && name.trim() ? (
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: theme.spacing.sm }}>
            <Chip
              label={saveToCatalogue ? "Will save to item catalogue" : "Save to item catalogue"}
              selected={saveToCatalogue}
              onPress={() => setSaveToCatalogue((v) => !v)}
            />
          </View>
        ) : null}
        {initial && onDelete ? <AppButton title="Delete item" variant="dangerOutline" style={{ alignSelf: "stretch" }} onPress={onDelete} /> : null}
      </View>
    </FormSheet>
  );
};
