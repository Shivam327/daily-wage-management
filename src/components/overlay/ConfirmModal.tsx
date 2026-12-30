import React from "react";
import { StyleSheet, View } from "react-native";
import { AppModal } from "@/components/overlay/AppModal";
import { AppText } from "@/components/ui/AppText";
import { AppButton } from "@/components/ui/AppButton";
import { hapticWarning } from "@/utils/haptics";

type Props = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  variant?: "default" | "destructive";
  disabled?: boolean;
};

export const ConfirmModal: React.FC<Props> = ({
  visible,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  onConfirm,
  onCancel,
  variant = "default",
  disabled = false,
}) => {
  const shouldShowCancel = cancelLabel.trim().length > 0;
  return (
    <AppModal visible={visible} onRequestClose={onCancel}>
      <View>
        <AppText variant="subtitle" style={styles.title}>
          {title}
        </AppText>
        <AppText variant="body" style={styles.message}>
          {message}
        </AppText>
        <View style={styles.buttonRow}>
          {shouldShowCancel && (
            <AppButton
              title={cancelLabel}
              variant="ghost"
              // fullWidth
              size="md"
              style={styles.secondaryButton}
              onPress={onCancel}
            />
          )}
          <AppButton
            title={confirmLabel}
            variant={variant === "destructive" ? "danger" : "primary"}
            // fullWidth
            size="md"
            onPress={() => {
              if (variant === "destructive") {
                hapticWarning();
              }
              onConfirm();
            }}
            disabled={disabled}
          />
        </View>
      </View>
    </AppModal>
  );
};

const styles = StyleSheet.create({
  title: {
    marginBottom: 12,
    fontWeight: "600",
  },
  message: {
    marginBottom: 16,
  },
  buttonRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    marginTop: 8,
  },
  secondaryButton: {
    marginRight: 8,
  },
});
