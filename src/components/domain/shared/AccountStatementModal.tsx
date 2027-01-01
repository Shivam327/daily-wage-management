import { showError, showSuccess } from "@/components/feedback";
import { PeriodPicker } from "@/components/layout/PeriodPicker";
import { ActionSheet } from "@/components/overlay/ActionSheet";
import { AppModal } from "@/components/overlay/AppModal";
import { SheetScaffold } from "@/components/overlay/SheetScaffold";
import { AppButton } from "@/components/ui/AppButton";
import { AppIcon } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { ChipGroup } from "@/components/ui/ChipGroup";
import { FormField } from "@/components/ui/FormField";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import type { DeliverMode } from "@/services/FileSaveService";
import { PdfService } from "@/services/PdfService";
import { useAppTheme } from "@/theme";
import { statementFileName } from "@/utils/formatters";
import { getMonthRange, getStatementPeriod, type StatementPeriod, type StatementScope } from "@/utils/statement";
import { buildStatementHtml } from "@/utils/statementPdf";
import React from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

export type { StatementScope };

type AccountStatementModalProps = {
  visible: boolean;
  onClose: () => void;
  defaultPhone: string;
  recipientLabel: string;
  currentMonth: string;
  subjectName: string; // worker or site name, used in the PDF file name
  buildMessage: (period: StatementPeriod) => Promise<string>;
  onSendMessage: (payload: { phone: string; message: string }) => Promise<void>;
};

const scopeOptions: { key: StatementScope; label: string }[] = [
  { key: "current", label: "This month" },
  { key: "previous", label: "Last month" },
  { key: "allTime", label: "All time" },
  { key: "custom", label: "Custom" },
];

// WhatsApp markers (*bold*, _italic_) mean nothing in a PDF.
const plain = (text: string): string => text.replace(/\*(.+?)\*/g, "$1").replace(/^_(.+)_$/gm, "$1");

export const AccountStatementModal: React.FC<AccountStatementModalProps> = ({
  visible,
  onClose,
  defaultPhone,
  recipientLabel,
  currentMonth,
  subjectName,
  buildMessage,
  onSendMessage,
}) => {
  const { theme } = useAppTheme();
  const [scope, setScope] = React.useState<StatementScope>("current");
  const [range, setRange] = React.useState(() => ({ from: "", to: "" }));
  const [mode, setMode] = React.useState<"whatsapp" | "pdf">("whatsapp");
  const [phone, setPhone] = React.useState<string>(defaultPhone);
  const [messagePreview, setMessagePreview] = React.useState<string>("");
  const [isLoadingPreview, setIsLoadingPreview] = React.useState<boolean>(false);
  const [isSending, setIsSending] = React.useState<boolean>(false);
  const [isSharingPdf, setIsSharingPdf] = React.useState<boolean>(false);
  const [shareMenu, setShareMenu] = React.useState(false);

  const loadPreview = React.useCallback(
    async (period: StatementPeriod): Promise<void> => {
      setIsLoadingPreview(true);
      try {
        setMessagePreview(await buildMessage(period));
      } catch (error) {
        console.error(error);
        setMessagePreview("Could not build statement preview.");
      } finally {
        setIsLoadingPreview(false);
      }
    },
    [buildMessage],
  );

  // Open: reset to this month. Custom defaults to the whole reference month.
  React.useEffect(() => {
    if (!visible) return;
    const { startDate, endDate } = getMonthRange(currentMonth);
    setScope("current");
    setRange({ from: startDate, to: endDate });
    setMode("whatsapp");
    setPhone(defaultPhone);
    void loadPreview({ scope: "current" });
  }, [currentMonth, defaultPhone, loadPreview, visible]);

  const choose = (nextScope: StatementScope, nextRange = range): void => {
    setScope(nextScope);
    setRange(nextRange);
    void loadPreview({ scope: nextScope, ...nextRange });
  };

  // Keep From <= To: moving one past the other drags the other along.
  const setFrom = (from: string): void => choose("custom", { from, to: from > range.to ? from : range.to });
  const setTo = (to: string): void => choose("custom", { from: to < range.from ? to : range.from, to });

  const handleSend = async (): Promise<void> => {
    setIsSending(true);
    try {
      await onSendMessage({ phone, message: messagePreview });
      onClose();
    } finally {
      setIsSending(false);
    }
  };

  const handleSharePdf = async (mode: DeliverMode): Promise<void> => {
    setIsSharingPdf(true);
    try {
      const { period } = getStatementPeriod({ scope, ...range }, currentMonth);
      const fileName = statementFileName(subjectName, period);
      const uri = await PdfService.htmlToPdfFile(buildStatementHtml(messagePreview), "statements", fileName);
      const folder = await PdfService.deliverPdf(uri, fileName, `Statement - ${subjectName}`, mode);
      if (folder) showSuccess(`Saved to ${folder}.`);
    } catch (error) {
      console.error(error);
      showError("Could not share PDF.");
    } finally {
      setIsSharingPdf(false);
    }
  };

  const isPdf = mode === "pdf";
  const hasText = !!messagePreview.trim();
  return (
    <AppModal visible={visible} onRequestClose={onClose} variant="bottom" animationType="slide">
      <SheetScaffold
        title="Account statement"
        onClose={onClose}
        footer={
          <View style={[styles.footer, { padding: theme.spacing.lg, borderTopColor: theme.colors.border }]}>
            {isPdf ? (
              <AppButton
                title="Share PDF"
                size="lg"
                fullWidth
                onPress={() => setShareMenu(true)}
                loading={isSharingPdf}
                disabled={!hasText || isLoadingPreview}
              />
            ) : (
              <AppButton
                title="Send via WhatsApp"
                size="lg"
                fullWidth
                onPress={() => void handleSend().catch(console.error)}
                loading={isSending}
                disabled={!phone.trim() || !hasText}
                iconLeft={<AppIcon name="whatsapp" size={16} color={theme.colors.onPrimary} />}
              />
            )}
          </View>
        }
      >
        <View style={{ rowGap: theme.spacing.lg }}>
          <View style={{ rowGap: theme.spacing.sm }}>
            <AppText variant="caption" tone="secondary">
              Reference month: {currentMonth}
            </AppText>
            <ChipGroup
              wrap
              options={scopeOptions}
              value={scope}
              onChange={(key) => choose(key as StatementScope)}
            />
            {scope === "custom" ? (
              <PeriodPicker mode="range" fromDate={range.from} toDate={range.to} onChangeFrom={setFrom} onChangeTo={setTo} />
            ) : null}
          </View>
          <SegmentedControl
            options={[
              { value: "whatsapp", label: "WhatsApp" },
              { value: "pdf", label: "PDF" },
            ]}
            value={mode}
            onChange={(next) => setMode(next as "whatsapp" | "pdf")}
          />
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
              <AppText variant="body">{isPdf ? plain(messagePreview) : messagePreview}</AppText>
            )}
          </View>
          {isPdf ? null : (
            <FormField
              label={recipientLabel}
              inputProps={{
                value: phone,
                onChangeText: setPhone,
                placeholder: "Enter WhatsApp number",
                keyboardType: "phone-pad",
              }}
            />
          )}
        </View>
      </SheetScaffold>
      <ActionSheet
        visible={shareMenu}
        title="Share statement PDF"
        onClose={() => setShareMenu(false)}
        options={[
          { label: "Share", hint: "Send it from another app", onPress: () => void handleSharePdf("share") },
          { label: "Save to device", hint: "Keep a copy in a folder you choose", onPress: () => void handleSharePdf("save") },
        ]}
      />
    </AppModal>
  );
};

const styles = StyleSheet.create({
  footer: { borderTopWidth: StyleSheet.hairlineWidth },
  preview: { borderWidth: 1, minHeight: 160, justifyContent: "center" },
});
