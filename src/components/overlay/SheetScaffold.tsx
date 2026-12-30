import React from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { AppButton } from "@/components/ui/AppButton";
import { AppIcon } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { IconButton } from "@/components/ui/IconButton";
import { useAppTheme } from "@/theme/ThemeProvider";

export interface SheetScaffoldProps {
  title: string;
  onClose: () => void;
  onReset?: () => void; // shows a left "Reset" action when given
  children: React.ReactNode;
  primaryLabel?: string; // sticky bottom button (e.g. "Apply")
  onPrimaryPress?: () => void;
  primaryDisabled?: boolean;
  footer?: React.ReactNode; // replaces the primary button (used by FormSheet)
}

// Content of a bottom sheet. Render inside <AppModal variant="bottom">, which supplies the handle,
// the rounded surface and the bottom safe-area padding, so the sticky footer always clears the tab bar.
export const SheetScaffold: React.FC<SheetScaffoldProps> = ({
  title,
  onClose,
  onReset,
  children,
  primaryLabel,
  onPrimaryPress,
  primaryDisabled,
  footer,
}) => {
  const { theme } = useAppTheme();
  return (
    <View style={styles.root}>
      <View
        style={[
          styles.header,
          { paddingHorizontal: theme.spacing.lg, borderBottomColor: theme.colors.border },
        ]}
      >
        <View style={styles.side}>
          {onReset ? (
            <Pressable
              onPress={onReset}
              accessibilityRole="button"
              accessibilityLabel="Reset"
              style={styles.reset}
            >
              <AppText variant="body" weight="semibold" tone="link">
                Reset
              </AppText>
            </Pressable>
          ) : null}
        </View>
        <AppText variant="title" weight="semibold" numberOfLines={1} style={styles.title}>
          {title}
        </AppText>
        <View style={[styles.side, styles.sideEnd]}>
          <IconButton
            icon={<AppIcon name="close" size={22} color={theme.colors.textSecondary} />}
            onPress={onClose}
            accessibilityLabel="Close"
          />
        </View>
      </View>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ padding: theme.spacing.lg }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
      {footer ?? (primaryLabel && onPrimaryPress ? (
        <View
          style={[
            styles.footer,
            { padding: theme.spacing.lg, borderTopColor: theme.colors.border },
          ]}
        >
          <AppButton
            title={primaryLabel}
            size="lg"
            fullWidth
            disabled={primaryDisabled}
            onPress={onPrimaryPress}
          />
        </View>
      ) : null)}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { maxHeight: "100%", flexShrink: 1 },
  header: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  side: { width: 72, alignItems: "flex-start" },
  sideEnd: { alignItems: "flex-end" },
  title: { flex: 1, textAlign: "center" },
  reset: { minHeight: 44, justifyContent: "center" },
  scroll: { flexGrow: 0, flexShrink: 1 },
  footer: { borderTopWidth: StyleSheet.hairlineWidth },
});
