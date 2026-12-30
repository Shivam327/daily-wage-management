import React from "react";
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { AppIcon } from "@/components/ui/AppIcon";
import { AppText, type TextTone } from "@/components/ui/AppText";
import { StatusPill } from "@/components/ui/StatusPill";
import { useAppTheme } from "@/theme/ThemeProvider";
import type { ToneName } from "@/theme/theme";

export interface ListItemProps {
  title: string;
  subtitle?: string;
  leading?: React.ReactNode; // avatar / icon
  value?: string | React.ReactNode; // right-aligned, semibold
  valueTone?: TextTone;
  status?: { label: string; tone?: ToneName };
  statusInline?: boolean; // pill sits after the title instead of under the value (shorter rows)
  chevron?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export const ListItem: React.FC<ListItemProps> = ({
  title,
  subtitle,
  leading,
  value,
  valueTone = "primary",
  status,
  statusInline = false,
  chevron = false,
  onPress,
  style,
  accessibilityLabel,
}) => {
  const { theme } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={accessibilityLabel ?? [title, subtitle].filter(Boolean).join(", ")}
      style={({ pressed }) => [
        styles.row,
        {
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.md,
          columnGap: theme.spacing.md,
          backgroundColor: pressed ? theme.colors.surface2 : theme.colors.surface1,
        },
        style,
      ]}
    >
      {leading ? <View>{leading}</View> : null}
      <View style={styles.body}>
        {status && statusInline ? (
          <View style={[styles.titleRow, { columnGap: theme.spacing.sm }]}>
            <AppText variant="body" weight="semibold" numberOfLines={1} style={styles.title}>
              {title}
            </AppText>
            <StatusPill label={status.label} tone={status.tone} />
          </View>
        ) : (
          <AppText variant="body" weight="semibold" numberOfLines={1}>
            {title}
          </AppText>
        )}
        {subtitle ? (
          <AppText variant="caption" tone="secondary" numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {value !== undefined || (status && !statusInline) ? (
        <View style={[styles.trailing, { rowGap: theme.spacing.xs }]}>
          {typeof value === "string" || typeof value === "number" ? (
            <AppText variant="body" weight="semibold" tone={valueTone} numberOfLines={1} style={styles.value}>
              {value}
            </AppText>
          ) : (
            value
          )}
          {status && !statusInline ? <StatusPill label={status.label} tone={status.tone} /> : null}
        </View>
      ) : null}
      {chevron ? (
        <AppIcon name="forward" size={16} color={theme.colors.textTertiary} />
      ) : null}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: { minHeight: 64, flexDirection: "row", alignItems: "center" },
  body: { flex: 1, minWidth: 0 },
  trailing: { alignItems: "flex-end", flexShrink: 0, maxWidth: "45%" },
  titleRow: { flexDirection: "row", alignItems: "center" },
  title: { flexShrink: 1 },
  value: { textAlign: "right" },
});
