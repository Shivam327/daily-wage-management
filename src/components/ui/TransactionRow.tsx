import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/ThemeProvider";
import { formatShortDate } from "@/utils/date";
import { formatMoney } from "@/utils/formatters";

export type TransactionType = "income" | "expense" | "payment";

interface TransactionRowProps {
  type: TransactionType;
  amount: number;
  date: string;
  description?: string | null;
  badge?: string | null;
  siteName?: string | null;
  workerName?: string | null;
  action?: React.ReactNode;
  onPress?: () => void;
}

export const TransactionRow: React.FC<TransactionRowProps> = ({
  type,
  amount,
  date,
  description,
  badge,
  siteName,
  workerName,
  action,
  onPress,
}) => {
  const { theme } = useAppTheme();
  const { borderColor, backgroundColor, amountPrefix } = getTypeStyles(
    type,
    theme.colors.success,
    theme.colors.error,
    theme.colors.warning,
  );

  const content = (
    <View
      style={[
        styles.container,
        {
          borderLeftColor: borderColor,
          backgroundColor,
        },
      ]}
    >
      <View style={styles.headerRow}>
        <AppText variant="body" weight="semibold">
          {amountPrefix}
          {formatMoney(amount)}
        </AppText>
        <AppText variant="caption" tone="secondary">
          {formatShortDate(date)}
        </AppText>
      </View>
      {!!badge && (
        <AppText variant="caption" tone="secondary" style={styles.badge}>
          {badge}
        </AppText>
      )}
      {!!workerName && (
        <AppText variant="caption" tone="secondary" style={styles.metaText}>
          Worker: {workerName}
        </AppText>
      )}
      {!!siteName && (
        <AppText variant="caption" tone="secondary" style={styles.metaText}>
          Site: {siteName}
        </AppText>
      )}
      {!!description && (
        <AppText variant="caption" tone="secondary" style={styles.description}>
          {description}
        </AppText>
      )}
      {!!action && <View style={styles.action}>{action}</View>}
    </View>
  );
  if (!onPress) {
    return content;
  }
  return (
    <TouchableOpacity activeOpacity={0.8} onPress={onPress}>
      {content}
    </TouchableOpacity>
  );
};

const getTypeStyles = (
  type: TransactionType,
  successColor: string,
  errorColor: string,
  warningColor: string,
): { borderColor: string; backgroundColor: string; amountPrefix: string } => {
  if (type === "income") {
    return {
      borderColor: successColor,
      backgroundColor: `${successColor}0D`,
      amountPrefix: "+",
    };
  }
  if (type === "expense") {
    return {
      borderColor: errorColor,
      backgroundColor: `${errorColor}0D`,
      amountPrefix: "-",
    };
  }
  return {
    borderColor: warningColor,
    backgroundColor: `${warningColor}0D`,
    amountPrefix: "",
  };
};

const styles = StyleSheet.create({
  container: {
    borderLeftWidth: 4,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 10,
    marginTop: 4,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  description: {
    marginTop: 4,
  },
  badge: {
    marginTop: 4,
  },
  metaText: {
    marginTop: 4,
  },
  action: {
    marginTop: 8,
  },
});
