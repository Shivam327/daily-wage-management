import { AppInsetDivider } from "@/components/layout/AppDivider";
import { AppModal } from "@/components/overlay/AppModal";
import { AppButton } from "@/components/ui/AppButton";
import { AppIcon } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/ThemeProvider";
import { formatMoney } from "@/utils/formatters";
import { format, parseISO } from "date-fns";
import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";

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
  const typeTone = getTypeColor(transaction.type, {
    success: theme.colors.success,
    error: theme.colors.error,
    warning: theme.colors.warning,
  });
  const amountPrefix = getAmountPrefix(transaction.type);
  const typeLabel = getTypeLabel(transaction.type);
  const modeTypeValue =
    [transaction.row.paymentMode, transaction.row.paymentType]
      .filter(Boolean)
      .join(" · ") || null;
  return (
    <AppModal visible={visible} onRequestClose={onClose}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View
          style={[
            styles.typePill,
            {
              borderColor: typeTone,
              backgroundColor: `${typeTone}14`,
            },
          ]}
        >
          <AppIcon name="money" size={14} color={typeTone} />
          <AppText variant="caption" weight="semibold" color={typeTone}>
            {typeLabel}
          </AppText>
        </View>
        <AppText variant="title" weight="bold" style={styles.amountText}>
          {amountPrefix}
          {formatMoney(transaction.row.amount)}
        </AppText>
        <AppText variant="caption" tone="secondary">
          {format(parseISO(transaction.row.date), "dd MMM yyyy")}
        </AppText>
        <View style={styles.dividerWrap}>
          <AppInsetDivider inset={0} />
        </View>
        <View style={styles.detailList}>
          <DetailRow label="Date" value={format(parseISO(transaction.row.date), "dd MMM yyyy")} />
          {!!modeTypeValue && <DetailRow label="Mode and type" value={modeTypeValue} />}
          {transaction.type === "expense" && !!transaction.row.category && (
            <DetailRow label="Category" value={transaction.row.category} />
          )}
          {transaction.type === "payment" && !!transaction.row.workerName && (
            <DetailRow label="Worker" value={transaction.row.workerName} />
          )}
          {transaction.type === "payment" && !!transaction.row.siteName && (
            <DetailRow label="Site" value={transaction.row.siteName} />
          )}
          {!!transaction.row.description && (
            <DetailRow label="Description" value={transaction.row.description} />
          )}
        </View>
        <View style={styles.dividerWrap}>
          <AppInsetDivider inset={0} />
        </View>
        <View style={styles.detailList}>
          <DetailRow
            label="Created"
            value={format(parseISO(transaction.row.createdAt), "dd MMM yyyy, p")}
          />
          <DetailRow
            label="Updated"
            value={format(parseISO(transaction.row.updatedAt), "dd MMM yyyy, p")}
          />
        </View>
        <View style={styles.actions}>
          <AppButton title="Close" variant="secondary" onPress={onClose} />
          {!!onEdit && <AppButton title="Edit" variant="secondary" onPress={onEdit} />}
          {!!onDelete && (
            <AppButton
              title={isDeleting ? "Deleting..." : "Delete"}
              variant="danger"
              onPress={onDelete}
              disabled={isDeleting}
            />
          )}
        </View>
      </ScrollView>
    </AppModal>
  );
};

const DetailRow: React.FC<{ label: string; value: string }> = ({ label, value }) => {
  return (
    <View style={styles.detailRow}>
      <AppText variant="caption" tone="secondary" style={styles.detailLabel}>
        {label}
      </AppText>
      <AppText variant="caption" style={styles.detailValue}>
        {value}
      </AppText>
    </View>
  );
};

const getTypeColor = (
  type: TransactionType,
  colors: {
    success: string;
    error: string;
    warning: string;
  },
): string => {
  if (type === "income") {
    return colors.success;
  }
  if (type === "expense") {
    return colors.error;
  }
  return colors.warning;
};

const getAmountPrefix = (type: TransactionType): string => {
  if (type === "income") {
    return "+";
  }
  if (type === "expense") {
    return "-";
  }
  return "";
};

const getTypeLabel = (type: TransactionType): string => {
  if (type === "income") {
    return "Income";
  }
  if (type === "expense") {
    return "Expense";
  }
  return "Worker payment";
};

const styles = StyleSheet.create({
  typePill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  amountText: {
    marginTop: 10,
  },
  dividerWrap: {
    marginTop: 12,
    marginBottom: 12,
  },
  detailList: {
    gap: 8,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
  },
  detailLabel: {
    width: "36%",
  },
  detailValue: {
    flex: 1,
    textAlign: "right",
  },
  actions: {
    marginTop: 14,
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
  },
});
