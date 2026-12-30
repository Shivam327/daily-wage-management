import { AppModal } from "@/components/overlay/AppModal";
import { AppButton } from "@/components/ui/AppButton";
import { AppChipGroup } from "@/components/ui/AppChipGroup";
import { AppIcon } from "@/components/ui/AppIcon";
import { AppInput } from "@/components/ui/AppInput";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme";
import React from "react";
import { ActivityIndicator, ScrollView, StyleSheet, View } from "react-native";

export type StatementScope = "current" | "previous" | "allTime";

type AccountStatementModalProps = {
  visible: boolean;
  onClose: () => void;
  defaultPhone: string;
  recipientLabel: string;
  currentMonth: string;
  buildMessage: (scope: StatementScope) => Promise<string>;
  onSendMessage: (payload: { phone: string; message: string }) => Promise<void>;
};

const scopeOptions = [
  { key: "current", label: "This month" },
  { key: "previous", label: "Last month" },
  { key: "allTime", label: "All time" },
] as const;

export const AccountStatementModal: React.FC<AccountStatementModalProps> = ({
  visible,
  onClose,
  defaultPhone,
  recipientLabel,
  currentMonth,
  buildMessage,
  onSendMessage,
}) => {
  const { theme } = useAppTheme();
  const [scope, setScope] = React.useState<StatementScope>("current");
  const [phone, setPhone] = React.useState<string>(defaultPhone);
  const [messagePreview, setMessagePreview] = React.useState<string>("");
  const [isLoadingPreview, setIsLoadingPreview] = React.useState<boolean>(false);
  const [isSending, setIsSending] = React.useState<boolean>(false);

  const loadPreview = React.useCallback(
    async (nextScope: StatementScope): Promise<void> => {
      setIsLoadingPreview(true);
      try {
        const preview = await buildMessage(nextScope);
        setMessagePreview(preview);
      } finally {
        setIsLoadingPreview(false);
      }
    },
    [buildMessage],
  );

  React.useEffect(() => {
    if (!visible) {
      return;
    }
    setScope("current");
    setPhone(defaultPhone);
    loadPreview("current").catch((error) => {
      console.error(error);
      setMessagePreview("Could not build statement preview.");
    });
  }, [defaultPhone, loadPreview, visible]);

  const handleChangeScope = (nextScope: StatementScope): void => {
    setScope(nextScope);
    loadPreview(nextScope).catch((error) => {
      console.error(error);
      setMessagePreview("Could not build statement preview.");
    });
  };

  const handleSend = async (): Promise<void> => {
    if (!messagePreview.trim()) {
      return;
    }
    if (!phone.trim()) {
      return;
    }
    setIsSending(true);
    try {
      await onSendMessage({
        phone,
        message: messagePreview,
      });
      onClose();
    } finally {
      setIsSending(false);
    }
  };

  return (
    <AppModal visible={visible} onRequestClose={onClose}>
      <View style={styles.root}>
        <AppText variant="subtitle" weight="semibold">
          Account Statement
        </AppText>
        <AppText variant="caption" tone="secondary" style={styles.monthText}>
          Reference month: {currentMonth}
        </AppText>
        <AppChipGroup
          value={scope}
          onChange={(nextScope) => handleChangeScope(nextScope as StatementScope)}
          options={[...scopeOptions]}
          chipAccessibilityRole="tab"
          chipLabelPrefix="Statement scope"
          style={styles.scopeGroup}
        />
        <View
          style={[
            styles.previewWrap,
            {
              borderColor: theme.colors.border,
              backgroundColor: theme.colors.surface,
            },
          ]}
        >
          {isLoadingPreview ? (
            <View style={styles.previewLoading}>
              <ActivityIndicator size="small" color={theme.colors.primary} />
            </View>
          ) : (
            <ScrollView style={styles.previewScroll} showsVerticalScrollIndicator>
              <AppText variant="caption">{messagePreview}</AppText>
            </ScrollView>
          )}
        </View>
        <AppText variant="caption" tone="secondary" style={styles.inputLabel}>
          {recipientLabel}
        </AppText>
        <AppInput
          value={phone}
          onChangeText={setPhone}
          placeholder="Enter WhatsApp number"
          keyboardType="phone-pad"
          accessibilityLabel={recipientLabel}
          style={styles.input}
        />
        <View style={styles.actions}>
          <AppButton title="Close" variant="secondary" onPress={onClose} />
          <AppButton
            title="Send via WhatsApp"
            onPress={() => {
              handleSend().catch((error) => {
                console.error(error);
              });
            }}
            loading={isSending}
            disabled={!phone.trim() || !messagePreview.trim()}
            iconLeft={<AppIcon name="whatsapp" size={14} color="#ffffff" />}
          />
        </View>
      </View>
    </AppModal>
  );
};

const styles = StyleSheet.create({
  root: {
    gap: 10,
  },
  monthText: {
    marginTop: -4,
  },
  scopeGroup: {
    justifyContent: "center",
  },
  previewWrap: {
    borderWidth: 1,
    borderRadius: 10,
    minHeight: 220,
    maxHeight: 320,
  },
  previewLoading: {
    minHeight: 220,
    alignItems: "center",
    justifyContent: "center",
  },
  previewScroll: {
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  inputLabel: {
    marginTop: 4,
  },
  input: {
    marginTop: -2,
  },
  actions: {
    marginTop: 6,
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
  },
});
