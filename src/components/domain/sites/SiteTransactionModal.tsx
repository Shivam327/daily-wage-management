import { FormSheet } from "@/components/overlay/FormSheet";
import { ChipGroup } from "@/components/ui/ChipGroup";
import { DateField } from "@/components/ui/DateField";
import { SelectField } from "@/components/ui/SelectField";
import { FormField } from "@/components/ui/FormField";
import {
  EXPENSE_CATEGORIES,
  PAYMENT_MODES,
  PAYMENT_TYPES,
} from "@/constants/financial";
import { useAppTheme } from "@/theme/ThemeProvider";
import {
  validateAmountIsPositive,
  validateDateFormat,
} from "@/utils/validation";
import { format } from "date-fns";
import React, { useCallback, useEffect, useState } from "react";
import { View } from "react-native";

export interface SiteTransactionValues {
  amount: number;
  date: string;
  paymentMode?: string | null;
  paymentType?: string | null;
  category?: string | null;
  description: string | null;
  billId?: string | null;
}

export interface SiteTransactionModalProps {
  kind: "income" | "expense";
  visible: boolean;
  onClose: () => void;
  initialValues?: SiteTransactionValues | null;
  // Income only: bills this payment can be tied to. Omit to hide the picker (e.g. when the bill is already known).
  billOptions?: { key: string; label: string }[];
  onSave: (payload: {
    amount: number;
    date: string;
    paymentMode: string | null;
    paymentType: string | null;
    category: string | null;
    description: string;
    billId: string | null;
  }) => Promise<void>;
}

const today = (): string => format(new Date(), "yyyy-MM-dd");
const NOT_SET = { key: "", label: "Not set" };
const toOptions = (items: readonly string[]) => [
  NOT_SET,
  ...items.map((item) => ({ key: item, label: item })),
];

// Generic money-in/money-out form: income uses mode + type, expense uses category.
export const SiteTransactionModal: React.FC<SiteTransactionModalProps> = ({
  kind,
  visible,
  onClose,
  initialValues = null,
  billOptions,
  onSave,
}) => {
  const { theme } = useAppTheme();
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today());
  const [paymentMode, setPaymentMode] = useState<string | null>(null);
  const [paymentType, setPaymentType] = useState<string | null>(null);
  const [category, setCategory] = useState<string | null>(null);
  const [description, setDescription] = useState("");
  const [billId, setBillId] = useState<string | null>(null);
  const [amountError, setAmountError] = useState<string | undefined>();
  const [dateError, setDateError] = useState<string | undefined>();
  const [saveError, setSaveError] = useState<string | undefined>();
  const [isSaving, setIsSaving] = useState(false);

  const resetForm = useCallback((): void => {
    setAmount(initialValues ? String(initialValues.amount) : "");
    setDate(initialValues?.date ?? today());
    setPaymentMode(initialValues?.paymentMode ?? null);
    setPaymentType(initialValues?.paymentType ?? null);
    setCategory(initialValues?.category ?? null);
    setDescription(initialValues?.description ?? "");
    setBillId(initialValues?.billId ?? null);
    setAmountError(undefined);
    setDateError(undefined);
    setSaveError(undefined);
  }, [initialValues]);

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
        category,
        description: description.trim(),
        billId,
      });
      handleClose();
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : `Could not save ${kind}.`,
      );
    } finally {
      setIsSaving(false);
    }
  };

  const editing = !!initialValues;
  const title = `${editing ? "Edit" : "Add"} ${kind}`;
  const gap = theme.spacing.lg;
  const pick = (set: (v: string | null) => void) => (key: string) =>
    set(key || null);

  return (
    <FormSheet
      visible={visible}
      title={title}
      onClose={handleClose}
      onSave={handleSave}
      saveLabel={editing ? "Update" : "Save"}
      saving={isSaving}
      errorText={saveError}
    >
      <View style={{ rowGap: gap }}>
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
        {kind === "income" ? (
          <>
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
            {billOptions?.length ? (
              <SelectField
                label="Bill (optional)"
                value={billId}
                onChange={setBillId}
                options={billOptions}
                noneLabel="None"
              />
            ) : null}
          </>
        ) : (
          <ChipGroup
            label="Category"
            value={category ?? ""}
            onChange={pick(setCategory)}
            options={toOptions(EXPENSE_CATEGORIES)}
          />
        )}
      </View>
    </FormSheet>
  );
};
