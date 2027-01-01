import React from "react";
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/ThemeProvider";

export interface SectionHeaderProps {
  title: string;
  actionLabel?: string;
  onActionPress?: () => void;
  /** Optional second action, shown to the left of the main one. */
  secondaryLabel?: string;
  onSecondaryPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  actionLabel,
  onActionPress,
  secondaryLabel,
  onSecondaryPress,
  style,
}) => {
  const { theme } = useAppTheme();
  return (
    <View style={[styles.row, { paddingVertical: theme.spacing.sm }, style]}>
      <AppText variant="title" weight="semibold" accessibilityRole="header" style={styles.title}>
        {title}
      </AppText>
      {secondaryLabel && onSecondaryPress ? (
        <Pressable
          onPress={onSecondaryPress}
          accessibilityRole="button"
          accessibilityLabel={secondaryLabel}
          style={styles.action}
        >
          <AppText variant="body" weight="semibold" tone="link">
            {secondaryLabel}
          </AppText>
        </Pressable>
      ) : null}
      {actionLabel && onActionPress ? (
        <Pressable
          onPress={onActionPress}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          style={styles.action}
        >
          <AppText variant="body" weight="semibold" tone="link">
            {actionLabel}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  title: { flex: 1 },
  action: { minHeight: 44, justifyContent: "center", paddingLeft: 12 },
});
