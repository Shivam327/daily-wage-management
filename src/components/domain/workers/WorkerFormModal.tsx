import { FormSheet } from "@/components/overlay/FormSheet";
import { FormField } from "@/components/ui/FormField";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { useAppTheme } from "@/theme/ThemeProvider";
import type { WorkerStatus } from "@/models/types";
import type { Worker } from "@/models";
import {
  validateAmountIsPositive,
  validatePhoneFormat,
  validatePhoneRequired,
  validateRequiredName,
} from "@/utils/validation";
import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

interface WorkerFormModalProps {
  visible: boolean;
  worker?: Worker | null;
  onClose: () => void;
  onSave: (payload: {
    name: string;
    phone: string;
    dailyWage: number;
    notes: string;
    status: WorkerStatus;
  }) => Promise<void>;
}

export const WorkerFormModal: React.FC<WorkerFormModalProps> = ({
  visible,
  worker,
  onClose,
  onSave,
}) => {
  const { theme } = useAppTheme();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [dailyWage, setDailyWage] = useState("");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<WorkerStatus>("active");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nameHasError, setNameHasError] = useState<boolean>(false);
  const [phoneHasError, setPhoneHasError] = useState<boolean>(false);
  const [dailyWageHasError, setDailyWageHasError] = useState<boolean>(false);

  useEffect(() => {
    setName(worker?.name ?? "");
    setPhone(worker?.phone ?? "");
    setDailyWage(worker ? String(worker.dailyWage) : "");
    setNotes(worker?.notes ?? "");
    setStatus(worker?.status ?? "active");
    setError(null);
    setNameHasError(false);
    setPhoneHasError(false);
    setDailyWageHasError(false);
  }, [worker, visible]);

  const handleSave = async (): Promise<void> => {
    const parsedWage = Number(dailyWage);
    const nameError = validateRequiredName(name);
    if (nameError) {
      setNameHasError(true);
      setPhoneHasError(false);
      setDailyWageHasError(false);
      setError(nameError);
      return;
    }
    const phoneRequiredError = validatePhoneRequired(phone);
    if (phoneRequiredError) {
      setNameHasError(false);
      setPhoneHasError(true);
      setDailyWageHasError(false);
      setError(phoneRequiredError);
      return;
    }
    const phoneFormatError = validatePhoneFormat(phone);
    if (phoneFormatError) {
      setNameHasError(false);
      setPhoneHasError(true);
      setDailyWageHasError(false);
      setError(phoneFormatError);
      return;
    }
    const amountError = validateAmountIsPositive(parsedWage);
    if (amountError) {
      setNameHasError(false);
      setPhoneHasError(false);
      setDailyWageHasError(true);
      setError(amountError.replace("Amount", "Daily wage"));
      return;
    }
    setError(null);
    setNameHasError(false);
    setPhoneHasError(false);
    setDailyWageHasError(false);
    setIsSaving(true);
    try {
      await onSave({
        name: name.trim(),
        phone: phone.trim(),
        dailyWage: parsedWage,
        notes: notes.trim(),
        status,
      });
      onClose();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not save worker.";
      setError(message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <FormSheet
      visible={visible}
      title={worker ? "Edit worker" : "Add worker"}
      onClose={onClose}
      onSave={handleSave}
      saving={isSaving}
      errorText={
        error && !nameHasError && !phoneHasError && !dailyWageHasError
          ? error
          : undefined
      }
    >
      <View style={{ rowGap: theme.spacing.lg }}>
        <FormField
          label="Name"
          errorText={nameHasError ? (error ?? undefined) : undefined}
          inputProps={{
            value: name,
            onChangeText: (value) => {
              setName(value);
              if (nameHasError) {
                setNameHasError(false);
              }
            },
            placeholder: "e.g. Ramesh Kumar",
            autoCapitalize: "words",
          }}
        />
        <FormField
          label="Phone number"
          errorText={phoneHasError ? (error ?? undefined) : undefined}
          inputProps={{
            value: phone,
            onChangeText: (value) => {
              setPhone(value);
              if (phoneHasError) {
                setPhoneHasError(false);
              }
            },
            keyboardType: "phone-pad",
            placeholder: "10-digit mobile number",
          }}
        />
        <FormField
          label="Daily wage"
          prefix="₹"
          errorText={dailyWageHasError ? (error ?? undefined) : undefined}
          inputProps={{
            value: dailyWage,
            onChangeText: (value) => {
              setDailyWage(value);
              if (dailyWageHasError) {
                setDailyWageHasError(false);
              }
            },
            keyboardType: "decimal-pad",
            placeholder: "0",
          }}
        />
        <FormField label="Status">
          <SegmentedControl
            value={status}
            onChange={(value) => setStatus(value as WorkerStatus)}
            options={[
              { value: "active", label: "Active" },
              { value: "inactive", label: "Inactive" },
            ]}
          />
        </FormField>
        <FormField
          label="Notes (optional)"
          inputProps={{
            value: notes,
            onChangeText: setNotes,
            multiline: true,
            style: styles.notesInput,
          }}
        />
      </View>
    </FormSheet>
  );
};

const styles = StyleSheet.create({
  notesInput: {
    minHeight: 72,
    textAlignVertical: "top",
  },
});
