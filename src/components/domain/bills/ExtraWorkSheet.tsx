import { AppButton, FormField, FormSheet } from "@/components";
import type { BillItem } from "@/models";
import { useAppTheme } from "@/theme";
import React, { useEffect, useState } from "react";
import { View } from "react-native";

export interface ExtraWorkInput {
  name: string;
  noteText: string;
  amount: number;
}

interface Props {
  visible: boolean;
  initial?: BillItem | null;
  onClose: () => void;
  onDelete?: () => void; // shown when editing
  onSubmit: (input: ExtraWorkInput) => void;
}

export const ExtraWorkSheet: React.FC<Props> = ({ visible, initial, onClose, onSubmit, onDelete }) => {
  const { theme } = useAppTheme();
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    if (!visible) return;
    setName(initial?.name ?? "");
    setNote(initial?.noteText ?? "");
    setAmount(initial && initial.amount ? String(initial.amount) : "");
    setError(undefined);
  }, [visible, initial]);

  const save = (): void => {
    if (!name.trim()) return setError("Description is required.");
    const amt = amount.trim() === "" ? 0 : Math.round(Number(amount.replace(",", ".")) * 100) / 100;
    if (!Number.isFinite(amt) || amt < 0) return setError("Enter a valid amount.");
    onSubmit({ name: name.trim(), noteText: note.trim(), amount: amt });
  };

  return (
    <FormSheet visible={visible} title={initial ? "Edit extra work" : "Add extra work"} onClose={onClose} onSave={save} errorText={error}>
      <View style={{ rowGap: theme.spacing.md }}>
        <FormField label="Description" inputProps={{ value: name, onChangeText: setName, placeholder: "e.g. Extra wiring for pantry" }} />
        <FormField label="Quantity note (optional)" inputProps={{ value: note, onChangeText: setNote, placeholder: "e.g. 2 days, 30 m" }} />
        <FormField label="Fixed amount (optional)" prefix="₹" inputProps={{ value: amount, onChangeText: setAmount, keyboardType: "decimal-pad" }} />
        {initial && onDelete ? <AppButton title="Delete extra work" variant="dangerOutline" style={{ alignSelf: "stretch" }} onPress={onDelete} /> : null}
      </View>
    </FormSheet>
  );
};
