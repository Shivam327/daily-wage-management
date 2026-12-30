import { AppModal } from "@/components/overlay/AppModal";
import { SheetScaffold } from "@/components/overlay/SheetScaffold";
import { AppButton } from "@/components/ui/AppButton";
import { AppIcon } from "@/components/ui/AppIcon";
import { FormField } from "@/components/ui/FormField";
import { AppText } from "@/components/ui/AppText";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { showError } from "@/components/feedback";
import { PdfService } from "@/services/PdfService";
import { buildStatementHtml } from "@/utils/statementPdf";
import { useAppTheme } from "@/theme";
import React from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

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
  { value: "current", label: "This month" },
  { value: "previous", label: "Last month" },
  { value: "allTime", label: "All time" },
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

  const handleSharePdf = async (): Promise<void> => {
    setIsSending(true);
    try {
      const uri = await PdfService.htmlToPdfFile(buildStatementHtml(messagePreview), "statements", "statement.pdf");
      await PdfService.sharePdf(uri, "Account statement");
    } catch (error) {
      console.error(error);
      showError("Could not share PDF.");
    } finally {
      setIsSending(false);
    }
  };

  const canSend = !!phone.trim() && !!messagePreview.trim();
  return (
    <AppModal visible={visible} onRequestClose={onClose} variant="bottom" animationType="slide">
      <SheetScaffold
        title="Account statement"
        onClose={onClose}
        footer={
          <View
            style={[
              styles.footer,
              { padding: theme.spacing.lg, borderTopColor: theme.colors.border },
            ]}
          >
            <AppButton
              title="Send via WhatsApp"
              size="lg"
              fullWidth
              onPress={() => {
                handleSend().catch((error) => {
                  console.error(error);
                });
              }}
              loading={isSending}
              disabled={!canSend}
              iconLeft={<AppIcon name="whatsapp" size={16} color={theme.colors.onPrimary} />}
            />
            <AppButton
              title="Share as PDF"
              variant="secondary"
              size="lg"
              fullWidth
              onPress={() => void handleSharePdf()}
              loading={isSending}
              disabled={!messagePreview.trim()}
            />
          </View>
        }
      >
        <View style={{ rowGap: theme.spacing.lg }}>
          <View style={{ rowGap: theme.spacing.sm }}>
            <AppText variant="caption" tone="secondary">
              Reference month: {currentMonth}
            </AppText>
            <SegmentedControl
              options={[...scopeOptions]}
              value={scope}
              onChange={(next) => handleChangeScope(next as StatementScope)}
            />
          </View>
          <View
            style={[
              styles.preview,
              {
                borderColor: theme.colors.border,
                backgroundColor: theme.colors.surface1,
                borderRadius: theme.radius.md,
                padding: theme.spacing.lg,
              },
            ]}
          >
            {isLoadingPreview ? (
              <ActivityIndicator size="small" color={theme.colors.primary} />
            ) : (
              <AppText variant="body">{messagePreview}</AppText>
            )}
          </View>
          <FormField
            label={recipientLabel}
            inputProps={{
              value: phone,
              onChangeText: setPhone,
              placeholder: "Enter WhatsApp number",
              keyboardType: "phone-pad",
            }}
          />
        </View>
      </SheetScaffold>
    </AppModal>
  );
};

const styles = StyleSheet.create({
  footer: { borderTopWidth: StyleSheet.hairlineWidth, rowGap: 8 },
  preview: { borderWidth: 1, minHeight: 160, justifyContent: "center" },
});
