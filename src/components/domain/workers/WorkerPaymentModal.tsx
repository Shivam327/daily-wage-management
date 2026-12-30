import { AppModal } from "@/components/overlay/AppModal";
import { AppButton } from "@/components/ui/AppButton";
import { AppChipGroup } from "@/components/ui/AppChipGroup";
import { AppInput } from "@/components/ui/AppInput";
import { AppText } from "@/components/ui/AppText";
import { PAYMENT_MODES, PAYMENT_TYPES } from "@/constants/financial";
import type { Site } from "@/models";
import { validateAmountIsPositive, validateDateFormat } from "@/utils/validation";
import { format } from "date-fns";
import React, { useCallback, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import DateTimePicker, {
  DateTimePickerEvent,
} from "@react-native-community/datetimepicker";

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
const getDefaultDate = (): string => format(new Date(), "yyyy-MM-dd");

export const WorkerPaymentModal: React.FC<WorkerPaymentModalProps> = ({
  visible,
  onClose,
  onSave,
  defaultSiteId = null,
  sites = [],
}) => {
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(getDefaultDate());
  const [paymentMode, setPaymentMode] = useState<string | null>(null);
  const [paymentType, setPaymentType] = useState<string | null>(null);
  const [selectedSiteId, setSelectedSiteId] = useState<string | null>(
    defaultSiteId,
  );
  const [description, setDescription] = useState("");
  const [isDatePickerVisible, setIsDatePickerVisible] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [amountHasError, setAmountHasError] = useState<boolean>(false);
  const [dateHasError, setDateHasError] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState(false);
  const resetForm = useCallback((siteId: string | null = defaultSiteId): void => {
    setAmount("");
    setDate(getDefaultDate());
    setPaymentMode(null);
    setPaymentType(null);
    setSelectedSiteId(siteId);
    setDescription("");
    setError(null);
    setAmountHasError(false);
    setDateHasError(false);
  }, [defaultSiteId]);

  useEffect(() => {
    if (visible) {
      resetForm(defaultSiteId);
    }
  }, [defaultSiteId, resetForm, visible]);

  const handleClose = (): void => {
    resetForm(defaultSiteId);
    onClose();
  };

  const handleSave = async (): Promise<void> => {
    const parsedAmount = Number(amount);
    const amountError = validateAmountIsPositive(parsedAmount);
    if (amountError) {
      setAmountHasError(true);
      setDateHasError(false);
      setError(amountError);
      return;
    }
    const dateError = validateDateFormat(date);
    if (dateError) {
      setAmountHasError(false);
      setDateHasError(true);
      setError(dateError);
      return;
    }
    setError(null);
    setAmountHasError(false);
    setDateHasError(false);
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
      const message =
        error instanceof Error ? error.message : "Could not save payment.";
      setError(message);
    } finally {
      setIsSaving(false);
    }
  };
  const handleDatePickerChange = (
    _event: DateTimePickerEvent,
    selectedDate?: Date,
  ): void => {
    setIsDatePickerVisible(false);
    if (!selectedDate) {
      return;
    }
    setDate(format(selectedDate, "yyyy-MM-dd"));
  };
  const getDatePickerValue = (): Date => {
    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) {
      return new Date();
    }
    return parsedDate;
  };

  return (
    <AppModal visible={visible} onRequestClose={handleClose}>
      <View>
        <AppText variant="subtitle" style={styles.title}>
          Add worker payment
        </AppText>
        <AppInput
          placeholder="Amount"
          value={amount}
          onChangeText={(value) => {
            setAmount(value);
            if (amountHasError) {
              setAmountHasError(false);
            }
          }}
          keyboardType="numeric"
          error={amountHasError}
        />
        <AppInput
          placeholder="Date (YYYY-MM-DD)"
          value={date}
          onChangeText={(value) => {
            setDate(value);
            if (dateHasError) {
              setDateHasError(false);
            }
          }}
          style={styles.input}
          error={dateHasError}
        />
        <AppButton
          title="Pick date"
          variant="secondary"
          size="sm"
          onPress={() => setIsDatePickerVisible(true)}
          style={styles.datePickerButton}
        />
        {isDatePickerVisible ? (
          <DateTimePicker
            mode="date"
            value={getDatePickerValue()}
            onChange={handleDatePickerChange}
          />
        ) : null}
        <AppInput
          placeholder="Description (optional)"
          value={description}
          onChangeText={setDescription}
          style={styles.input}
        />
        <AppChipGroup
          label="Payment mode"
          value={paymentMode ?? ""}
          onChange={(item: string) =>
            setPaymentMode((previous: string | null) =>
              previous === item ? null : item,
            )
          }
          options={PAYMENT_MODES.map((item) => ({ key: item, label: item }))}
          containerStyle={styles.chipGroupSection}
        />
        <AppChipGroup
          label="Payment type (optional)"
          value={paymentType ?? ""}
          onChange={(item: string) =>
            setPaymentType((previous: string | null) =>
              previous === item ? null : item,
            )
          }
          options={PAYMENT_TYPES.map((item) => ({ key: item, label: item }))}
          containerStyle={styles.chipGroupSection}
        />
        <AppChipGroup
          label="Site (optional)"
          value={selectedSiteId ?? "none"}
          onChange={(siteId: string) =>
            setSelectedSiteId(siteId === "none" ? null : siteId)
          }
          options={[
            { key: "none", label: "None" },
            ...sites.map((site) => ({ key: site.id, label: site.name })),
          ]}
          containerStyle={styles.chipGroupSection}
        />
        {!!error && (
          <AppText variant="caption" tone="error" style={styles.errorText}>
            {error}
          </AppText>
        )}
        <View style={styles.actionRow}>
          <AppButton title="Cancel" variant="secondary" onPress={handleClose} />
          <AppButton
            title="Save"
            loading={isSaving}
            onPress={handleSave}
            disabled={isSaving}
          />
        </View>
      </View>
    </AppModal>
  );
};

const styles = StyleSheet.create({
  title: {
    marginBottom: 12,
  },
  input: {
    marginTop: 10,
  },
  datePickerButton: {
    marginTop: 8,
    alignSelf: "flex-start",
  },
  chipGroupSection: {
    marginTop: 10,
  },
  errorText: {
    marginTop: 8,
  },
  actionRow: {
    marginTop: 16,
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
  },
});
