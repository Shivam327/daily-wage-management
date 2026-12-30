import React from "react";
import { StyleSheet, View } from "react-native";
import { AppButton } from "@/components/ui/AppButton";
import { AppIcon } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { AppModal } from "@/components/overlay/AppModal";
import { SheetScaffold } from "@/components/overlay/SheetScaffold";
import { useAppTheme } from "@/theme/ThemeProvider";

export interface FormSheetProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  onSave: () => void;
  children: React.ReactNode;
  saveLabel?: string;
  cancelLabel?: string;
  saving?: boolean;
  saveDisabled?: boolean;
  errorText?: string; // banner above the footer
  success?: { title: string; summary?: string }; // replaces the form with a confirmation
}

export const FormSheet: React.FC<FormSheetProps> = ({
  visible,
  title,
  onClose,
  onSave,
  children,
  saveLabel = "Save",
  cancelLabel = "Cancel",
  saving = false,
  saveDisabled = false,
  errorText,
  success,
}) => {
  const { theme } = useAppTheme();

  if (success) {
    return (
      <AppModal visible={visible} onRequestClose={onClose} variant="bottom" animationType="slide">
        <View
          style={[styles.success, { padding: theme.spacing.xl, rowGap: theme.spacing.sm }]}
          accessibilityLiveRegion="polite"
        >
          <View style={[styles.badge, { backgroundColor: theme.tones.success.bg }]}>
            <AppIcon name="check" size={32} color={theme.tones.success.fg} />
          </View>
          <AppText variant="title" weight="semibold" style={styles.center}>
            {success.title}
          </AppText>
          {success.summary ? (
            <AppText variant="body" tone="secondary" style={styles.center}>
              {success.summary}
            </AppText>
          ) : null}
          <AppButton title="Done" size="lg" fullWidth onPress={onClose} style={{ marginTop: theme.spacing.md }} />
        </View>
      </AppModal>
    );
  }

  return (
    <AppModal visible={visible} onRequestClose={onClose} variant="bottom" animationType="slide">
      <SheetScaffold
        title={title}
        onClose={onClose}
        footer={
          <View>
            {errorText ? (
              <View
                accessibilityRole="alert"
                style={[
                  styles.banner,
                  {
                    backgroundColor: theme.tones.error.bg,
                    borderColor: theme.tones.error.border,
                    padding: theme.spacing.md,
                    marginHorizontal: theme.spacing.lg,
                    borderRadius: theme.radius.md,
                  },
                ]}
              >
                <AppText variant="body" style={{ color: theme.tones.error.fg }}>
                  {errorText}
                </AppText>
              </View>
            ) : null}
            <View
              style={[
                styles.footer,
                {
                  padding: theme.spacing.lg,
                  columnGap: theme.spacing.md,
                  borderTopColor: theme.colors.border,
                },
              ]}
            >
              <AppButton
                title={cancelLabel}
                variant="secondary"
                size="lg"
                onPress={onClose}
                style={styles.flex}
              />
              <AppButton
                title={saveLabel}
                size="lg"
                loading={saving}
                disabled={saving || saveDisabled}
                onPress={onSave}
                style={styles.flex}
              />
            </View>
          </View>
        }
      >
        {children}
      </SheetScaffold>
    </AppModal>
  );
};

const styles = StyleSheet.create({
  footer: { flexDirection: "row", borderTopWidth: StyleSheet.hairlineWidth },
  flex: { flex: 1 },
  banner: { borderWidth: 1, marginBottom: 8 },
  success: { alignItems: "center" },
  badge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  center: { textAlign: "center" },
});
