import { AppModal } from "@/components/overlay/AppModal";
import { AppButton } from "@/components/ui/AppButton";
import { AppInput } from "@/components/ui/AppInput";
import { AppText } from "@/components/ui/AppText";
import type { Site, SiteType } from "@/models";
import type { SiteStatus } from "@/models/types";
import { validateRequiredField } from "@/utils/validation";
import React, { useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

interface SiteFormModalProps {
  visible: boolean;
  site?: Site | null;
  siteTypes: SiteType[];
  onClose: () => void;
  onSave: (payload: {
    name: string;
    clientName: string;
    clientPhone: string;
    address: string;
    siteTypeId: string;
    status: SiteStatus;
    description: string;
    contractAmount: number | null;
  }) => Promise<void>;
}

export const SiteFormModal: React.FC<SiteFormModalProps> = ({
  visible,
  site,
  siteTypes,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState("");
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [address, setAddress] = useState("");
  const [siteTypeId, setSiteTypeId] = useState("");
  const [status, setStatus] = useState<SiteStatus>("active");
  const [description, setDescription] = useState("");
  const [contractAmount, setContractAmount] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [nameHasError, setNameHasError] = useState<boolean>(false);
  const [clientNameHasError, setClientNameHasError] = useState<boolean>(false);
  const [siteTypeHasError, setSiteTypeHasError] = useState<boolean>(false);
  const [contractAmountHasError, setContractAmountHasError] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const fallbackSiteTypeId = siteTypes[0]?.id ?? "";
    setName(site?.name ?? "");
    setClientName(site?.clientName ?? "");
    setClientPhone(site?.clientPhone ?? "");
    setAddress(site?.address ?? "");
    setSiteTypeId(site?.siteTypeId ?? fallbackSiteTypeId);
    setStatus(site?.status ?? "active");
    setDescription(site?.description ?? "");
    setContractAmount(site?.contractAmount ? String(site.contractAmount) : "");
    setError(null);
    setNameHasError(false);
    setClientNameHasError(false);
    setSiteTypeHasError(false);
    setContractAmountHasError(false);
  }, [site, siteTypes, visible]);

  const handleSave = async (): Promise<void> => {
    const nameError = validateRequiredField(name, "Site name");
    if (nameError) {
      setNameHasError(true);
      setClientNameHasError(false);
      setSiteTypeHasError(false);
      setContractAmountHasError(false);
      setError(nameError);
      return;
    }
    const clientNameError = validateRequiredField(clientName, "Client name");
    if (clientNameError) {
      setNameHasError(false);
      setClientNameHasError(true);
      setSiteTypeHasError(false);
      setContractAmountHasError(false);
      setError(clientNameError);
      return;
    }
    if (!siteTypeId) {
      setNameHasError(false);
      setClientNameHasError(false);
      setSiteTypeHasError(true);
      setContractAmountHasError(false);
      setError("Site type is required.");
      return;
    }
    const parsedAmount = contractAmount.trim() ? Number(contractAmount) : null;
    if (parsedAmount !== null && (!Number.isFinite(parsedAmount) || parsedAmount < 0)) {
      setNameHasError(false);
      setClientNameHasError(false);
      setSiteTypeHasError(false);
      setContractAmountHasError(true);
      setError("Contract amount must be a valid number.");
      return;
    }
    setError(null);
    setNameHasError(false);
    setClientNameHasError(false);
    setSiteTypeHasError(false);
    setContractAmountHasError(false);
    setIsSaving(true);
    try {
      await onSave({
        name: name.trim(),
        clientName: clientName.trim(),
        clientPhone: clientPhone.trim(),
        address: address.trim(),
        siteTypeId,
        status,
        description: description.trim(),
        contractAmount: parsedAmount,
      });
      onClose();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not save site.";
      setError(message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AppModal visible={visible} onRequestClose={onClose}>
      <ScrollView keyboardShouldPersistTaps="handled">
        <AppText variant="subtitle" style={styles.title}>
          {site ? "Edit site" : "Add site"}
        </AppText>
        <AppInput
          placeholder="Site name"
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
          placeholder="Client name"
          value={clientName}
          onChangeText={(value) => {
            setClientName(value);
            if (clientNameHasError) {
              setClientNameHasError(false);
            }
          }}
          style={styles.input}
          error={clientNameHasError}
        />
        <AppInput
          placeholder="Client phone"
          value={clientPhone}
          onChangeText={setClientPhone}
          keyboardType="phone-pad"
          style={styles.input}
        />
        <AppInput
          placeholder="Address"
          value={address}
          onChangeText={setAddress}
          style={styles.input}
        />
        <AppText variant="caption" tone="secondary" style={styles.typeLabel}>
          Site type
        </AppText>
        <View style={styles.typeRow}>
          {siteTypes.map((type) => (
            <AppButton
              key={type.id}
              title={type.name}
              size="sm"
              variant={siteTypeId === type.id ? "primary" : "secondary"}
              onPress={() => {
                setSiteTypeId(type.id);
                if (siteTypeHasError) {
                  setSiteTypeHasError(false);
                }
              }}
              style={styles.typeButton}
            />
          ))}
        </View>
        <AppText variant="caption" tone="secondary" style={styles.typeLabel}>
          Status
        </AppText>
        <View style={styles.typeRow}>
          <AppButton
            title="Active"
            size="sm"
            variant={status === "active" ? "primary" : "secondary"}
            onPress={() => setStatus("active")}
            style={styles.typeButton}
          />
          <AppButton
            title="Completed"
            size="sm"
            variant={status === "completed" ? "primary" : "secondary"}
            onPress={() => setStatus("completed")}
            style={styles.typeButton}
          />
          <AppButton
            title="On hold"
            size="sm"
            variant={status === "on_hold" ? "primary" : "secondary"}
            onPress={() => setStatus("on_hold")}
            style={styles.typeButton}
          />
        </View>
        <AppInput
          placeholder="Contract amount (optional)"
          value={contractAmount}
          onChangeText={(value) => {
            setContractAmount(value);
            if (contractAmountHasError) {
              setContractAmountHasError(false);
            }
          }}
          keyboardType="numeric"
          style={styles.input}
          error={contractAmountHasError}
        />
        <AppInput
          placeholder="Description (optional)"
          value={description}
          onChangeText={setDescription}
          multiline
          style={[styles.input, styles.notesInput]}
        />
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
  typeLabel: {
    marginTop: 12,
    marginBottom: 8,
  },
  typeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  typeButton: {
    marginBottom: 6,
  },
  notesInput: {
    minHeight: 70,
    textAlignVertical: "top",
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
