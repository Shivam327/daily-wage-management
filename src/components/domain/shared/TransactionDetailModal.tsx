import { AppModal } from "@/components/overlay/AppModal";
import { SheetScaffold } from "@/components/overlay/SheetScaffold";
import { AppButton } from "@/components/ui/AppButton";
import { AppText, type TextTone } from "@/components/ui/AppText";
import { StatusPill } from "@/components/ui/StatusPill";
import { useAppTheme } from "@/theme/ThemeProvider";
import type { ToneName } from "@/theme/theme";
import { formatDateLong, formatMoney } from "@/utils/formatters";
import { format, parseISO } from "date-fns";
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";

type TransactionType = "income" | "expense" | "payment";

type TransactionDetailRow = {
  id: string;
  amount: number;
  date: string;
  createdAt: string;
  updatedAt: string;
  description?: string | null;
  paymentMode?: string | null;
  paymentType?: string | null;
  category?: string | null;
  workerName?: string;
  siteName?: string | null;
};

type TransactionDetails = {
  type: TransactionType;
  row: TransactionDetailRow;
};

type TransactionDetailModalProps = {
  visible: boolean;
  transaction: TransactionDetails | null;
  onClose: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  isDeleting?: boolean;
};

const META: Record<TransactionType, { label: string; sign: string; tone: ToneName; text: TextTone }> = {
  income: { label: "Income", sign: "+", tone: "success", text: "success" },
  expense: { label: "Expense", sign: "-", tone: "error", text: "error" },
  payment: { label: "Worker payment", sign: "", tone: "warning", text: "warning" },
};

const stamp = (iso: string): string => format(parseISO(iso), "dd MMM yyyy, p");

export const TransactionDetailModal: React.FC<TransactionDetailModalProps> = ({
  visible,
  transaction,
  onClose,
  onEdit,
  onDelete,
  isDeleting = false,
}) => {
  const { theme } = useAppTheme();
  if (!transaction) {
    return null;
  }
  const { type, row } = transaction;
  const meta = META[type];
  const rows: [string, string | null | undefined][] = [
    ["Date", formatDateLong(row.date)],
    ["Payment mode", row.paymentMode],
    ["Payment type", row.paymentType],
    ["Category", type === "expense" ? row.category : null],
    ["Worker", type === "payment" ? row.workerName : null],
    ["Site", type === "payment" ? row.siteName : null],
    ["Description", row.description],
  ];
  return (
    <AppModal visible={visible} onRequestClose={onClose} variant="bottom" animationType="slide">
      <SheetScaffold
        title="Transaction"
        onClose={onClose}
        footer={
          <View
            style={[
              styles.footer,
              {
                padding: theme.spacing.lg,
                rowGap: theme.spacing.sm,
                borderTopColor: theme.colors.border,
              },
            ]}
          >
            <AppButton title="Done" size="lg" fullWidth onPress={onClose} />
            {onEdit ? (
              <AppButton title="Edit" variant="secondary" size="lg" fullWidth onPress={onEdit} />
            ) : null}
            {onDelete ? (
              <Pressable
                onPress={onDelete}
                disabled={isDeleting}
                accessibilityRole="button"
                accessibilityLabel="Delete transaction"
                style={[styles.delete, { marginTop: theme.spacing.sm, opacity: isDeleting ? 0.5 : 1 }]}
              >
                <AppText variant="body" weight="semibold" tone="error">
                  {isDeleting ? "Deleting..." : "Delete"}
                </AppText>
              </Pressable>
            ) : null}
          </View>
        }
      >
        <View style={{ rowGap: theme.spacing.sm, marginBottom: theme.spacing.md }}>
          <StatusPill label={meta.label} tone={meta.tone} style={styles.pill} />
          <AppText
            variant="display"
            weight="semibold"
            tone={meta.text}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {meta.sign}
            {formatMoney(row.amount)}
          </AppText>
        </View>
        {rows.map(([label, value]) =>
          value ? (
            <View
              key={label}
              style={[
                styles.row,
                {
                  paddingVertical: theme.spacing.md,
                  columnGap: theme.spacing.md,
                  borderTopColor: theme.colors.border,
                },
              ]}
            >
              <AppText variant="body" tone="secondary" style={styles.label}>
                {label}
              </AppText>
              <AppText variant="body" weight="semibold" style={styles.value}>
                {value}
              </AppText>
            </View>
          ) : null,
        )}
        <AppText
          variant="caption"
          tone="muted"
          style={{ marginTop: theme.spacing.md }}
        >
          Added {stamp(row.createdAt)} · Updated {stamp(row.updatedAt)}
        </AppText>
      </SheetScaffold>
    </AppModal>
  );
};

const styles = StyleSheet.create({
  footer: { borderTopWidth: StyleSheet.hairlineWidth },
  pill: { alignSelf: "flex-start" },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  label: { width: "34%" },
  value: { flex: 1, textAlign: "right" },
  delete: { minHeight: 44, alignItems: "center", justifyContent: "center" },
});
