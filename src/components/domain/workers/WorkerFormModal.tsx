import { AppModal } from "@/components/overlay/AppModal";
import { AppButton } from "@/components/ui/AppButton";
import { AppInput } from "@/components/ui/AppInput";
import { AppText } from "@/components/ui/AppText";
import type { WorkerStatus } from "@/models/types";
import type { Worker } from "@/models";
import {
  validateAmountIsPositive,
  validatePhoneFormat,
  validatePhoneRequired,
  validateRequiredName,
} from "@/utils/validation";
import React, { useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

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
    <AppModal visible={visible} onRequestClose={onClose}>
      <ScrollView keyboardShouldPersistTaps="handled">
        <AppText variant="subtitle" style={styles.title}>
          {worker ? "Edit worker" : "Add worker"}
        </AppText>
        <AppInput
          placeholder="Name"
          value={name}
          onChangeText={(value) => {
            setName(value);
            if (nameHasError) {
              setNameHasError(false);
            }
          }}
          error={nameHasError}
        />
        <AppInput
          placeholder="Phone"
          value={phone}
          onChangeText={(value) => {
            setPhone(value);
            if (phoneHasError) {
              setPhoneHasError(false);
            }
          }}
          keyboardType="phone-pad"
          style={styles.input}
          error={phoneHasError}
        />
        <AppInput
          placeholder="Daily wage"
          value={dailyWage}
          onChangeText={(value) => {
            setDailyWage(value);
            if (dailyWageHasError) {
              setDailyWageHasError(false);
            }
          }}
          keyboardType="numeric"
          style={styles.input}
          error={dailyWageHasError}
        />
        <AppInput
          placeholder="Notes (optional)"
          value={notes}
          onChangeText={setNotes}
          multiline
          style={[styles.input, styles.notesInput]}
        />
        <AppText variant="caption" tone="secondary" style={styles.statusLabel}>
          Status
        </AppText>
        <View style={styles.statusRow}>
          <AppButton
            title="Active"
            size="sm"
            variant={status === "active" ? "primary" : "secondary"}
            onPress={() => setStatus("active")}
            style={styles.statusButton}
          />
          <AppButton
            title="Inactive"
            size="sm"
            variant={status === "inactive" ? "primary" : "secondary"}
            onPress={() => setStatus("inactive")}
            style={styles.statusButton}
          />
        </View>
        {!!error && (
          <AppText variant="caption" tone="error" style={styles.errorText}>
            {error}
          </AppText>
        )}
        <View style={styles.actionRow}>
          <AppButton title="Cancel" variant="secondary" onPress={onClose} />
          <AppButton
            title="Save"
            loading={isSaving}
            onPress={handleSave}
            disabled={isSaving}
          />
        </View>
      </ScrollView>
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
  notesInput: {
    minHeight: 70,
    textAlignVertical: "top",
  },
  statusLabel: {
    marginTop: 12,
    marginBottom: 8,
  },
  statusRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  statusButton: {
    marginBottom: 6,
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
