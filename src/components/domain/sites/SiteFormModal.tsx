import { FormSheet } from "@/components/overlay/FormSheet";
import { SelectField } from "@/components/ui/SelectField";
import { FormField } from "@/components/ui/FormField";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { useAppTheme } from "@/theme/ThemeProvider";
import type { Site, SiteType } from "@/models";
import type { SiteStatus } from "@/models/types";
import { validateRequiredField } from "@/utils/validation";
import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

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
  const { theme } = useAppTheme();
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
  const [contractAmountHasError, setContractAmountHasError] =
    useState<boolean>(false);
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
    if (
      parsedAmount !== null &&
      (!Number.isFinite(parsedAmount) || parsedAmount < 0)
    ) {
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

  const fieldError = (hasError: boolean): string | undefined =>
    hasError ? (error ?? undefined) : undefined;

  return (
    <FormSheet
      visible={visible}
      title={site ? "Edit site" : "Add site"}
      onClose={onClose}
      onSave={handleSave}
      saving={isSaving}
      errorText={
        error &&
        !nameHasError &&
        !clientNameHasError &&
        !siteTypeHasError &&
        !contractAmountHasError
          ? error
          : undefined
      }
    >
      <View style={{ rowGap: theme.spacing.lg }}>
        <FormField
          label="Site name"
          errorText={fieldError(nameHasError)}
          inputProps={{
            value: name,
            onChangeText: (value) => {
              setName(value);
              if (nameHasError) {
                setNameHasError(false);
              }
            },
            autoCapitalize: "words",
          }}
        />
        <FormField
          label="Client name"
          errorText={fieldError(clientNameHasError)}
          inputProps={{
            value: clientName,
            onChangeText: (value) => {
              setClientName(value);
              if (clientNameHasError) {
                setClientNameHasError(false);
              }
            },
            autoCapitalize: "words",
          }}
        />
        <FormField
          label="Client phone (optional)"
          inputProps={{
            value: clientPhone,
            onChangeText: setClientPhone,
            keyboardType: "phone-pad",
          }}
        />
        <FormField
          label="Address (optional)"
          inputProps={{ value: address, onChangeText: setAddress }}
        />
        <SelectField
          label="Site type"
          value={siteTypeId || null}
          options={siteTypes.map((type) => ({
            key: type.id,
            label: type.name,
          }))}
          errorText={fieldError(siteTypeHasError)}
          onChange={(key) => {
            setSiteTypeId(key ?? "");
            if (siteTypeHasError) {
              setSiteTypeHasError(false);
            }
          }}
        />
        <FormField label="Status">
          <SegmentedControl
            value={status}
            onChange={(value) => setStatus(value as SiteStatus)}
            options={[
              { value: "active", label: "Active" },
              { value: "completed", label: "Completed" },
              { value: "on_hold", label: "On hold" },
            ]}
          />
        </FormField>
        <FormField
          label="Contract amount (optional)"
          prefix="₹"
          errorText={fieldError(contractAmountHasError)}
          inputProps={{
            value: contractAmount,
            onChangeText: (value) => {
              setContractAmount(value);
              if (contractAmountHasError) {
                setContractAmountHasError(false);
              }
            },
            keyboardType: "decimal-pad",
            placeholder: "0",
          }}
        />
        <FormField
          label="Description (optional)"
          inputProps={{
            value: description,
            onChangeText: setDescription,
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
