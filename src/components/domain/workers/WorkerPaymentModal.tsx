import { FormSheet } from "@/components/overlay/FormSheet";
import { ChipGroup } from "@/components/ui/ChipGroup";
import { SelectField } from "@/components/ui/SelectField";
import { DateField } from "@/components/ui/DateField";
import { FormField } from "@/components/ui/FormField";
import { PAYMENT_MODES, PAYMENT_TYPES } from "@/constants/financial";
import type { Site } from "@/models";
import { useAppTheme } from "@/theme/ThemeProvider";
import {
  validateAmountIsPositive,
  validateDateFormat,
} from "@/utils/validation";
import { format } from "date-fns";
import React, { useCallback, useEffect, useState } from "react";
import { View } from "react-native";

interface WorkerPaymentModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (payload: {
    amount: number;
    date: string;
    paymentMode: string | null;
    paymentType: string | null;
    description: string;
    siteId: string | null;
  }) => Promise<void>;
  defaultSiteId?: string | null;
  sites?: Site[];
}
const today = (): string => format(new Date(), "yyyy-MM-dd");
const toOptions = (items: readonly string[]) => [
  { key: "", label: "Not set" },
  ...items.map((item) => ({ key: item, label: item })),
];

export const WorkerPaymentModal: React.FC<WorkerPaymentModalProps> = ({
  visible,
  onClose,
  onSave,
  defaultSiteId = null,
  sites = [],
}) => {
  const { theme } = useAppTheme();
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today());
  const [paymentMode, setPaymentMode] = useState<string | null>(null);
  const [paymentType, setPaymentType] = useState<string | null>(null);
  const [selectedSiteId, setSelectedSiteId] = useState<string | null>(
    defaultSiteId,
  );
  const [description, setDescription] = useState("");
  const [amountError, setAmountError] = useState<string | undefined>();
  const [dateError, setDateError] = useState<string | undefined>();
  const [saveError, setSaveError] = useState<string | undefined>();
  const [isSaving, setIsSaving] = useState(false);

  const resetForm = useCallback((): void => {
    setAmount("");
    setDate(today());
    setPaymentMode(null);
    setPaymentType(null);
    setSelectedSiteId(defaultSiteId);
    setDescription("");
    setAmountError(undefined);
    setDateError(undefined);
    setSaveError(undefined);
  }, [defaultSiteId]);

  useEffect(() => {
    if (visible) resetForm();
  }, [resetForm, visible]);

  const handleClose = (): void => {
    resetForm();
    onClose();
  };

  const handleSave = async (): Promise<void> => {
    const parsedAmount = Number(amount);
    const aErr = validateAmountIsPositive(parsedAmount);
    const dErr = aErr ? null : validateDateFormat(date);
    setAmountError(aErr ?? undefined);
    setDateError(dErr ?? undefined);
    setSaveError(undefined);
    if (aErr || dErr) return;
    setIsSaving(true);
    try {
      await onSave({
        amount: parsedAmount,
        date: date.trim(),
        paymentMode,
        paymentType,
        description: description.trim(),
        siteId: selectedSiteId,
      });
      handleClose();
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "Could not save payment.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const pick = (set: (v: string | null) => void) => (key: string) =>
    set(key || null);

  return (
    <FormSheet
      visible={visible}
      title="Add payment"
      onClose={handleClose}
      onSave={handleSave}
      saving={isSaving}
      errorText={saveError}
    >
      <View style={{ rowGap: theme.spacing.lg }}>
        <FormField
          label="Amount"
          prefix="₹"
          errorText={amountError}
          inputProps={{
            value: amount,
            onChangeText: (v) => {
              setAmount(v);
              setAmountError(undefined);
            },
            keyboardType: "decimal-pad",
            placeholder: "0",
            style: { fontSize: theme.typography.display, minHeight: 56 },
          }}
        />
        <DateField
          label="Date"
          value={date}
          onChange={(v) => {
            setDate(v);
            setDateError(undefined);
          }}
          errorText={dateError}
        />
        <FormField
          label="Description (optional)"
          inputProps={{
            value: description,
            onChangeText: setDescription,
            placeholder: "Add a note",
          }}
        />
        <ChipGroup
          label="Payment mode"
          value={paymentMode ?? ""}
          onChange={pick(setPaymentMode)}
          options={toOptions(PAYMENT_MODES)}
        />
        <ChipGroup
          label="Payment type"
          value={paymentType ?? ""}
          onChange={pick(setPaymentType)}
          options={toOptions(PAYMENT_TYPES)}
        />
        <SelectField
          label="Site"
          value={selectedSiteId}
          onChange={setSelectedSiteId}
          options={sites.map((site) => ({ key: site.id, label: site.name }))}
          noneLabel="None"
        />
      </View>
    </FormSheet>
  );
};
