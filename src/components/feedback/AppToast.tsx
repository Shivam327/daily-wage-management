import Toast, { type ToastConfig } from "react-native-toast-message";
import { useAppTheme } from "@/theme/ThemeProvider";
import React from "react";
import { AppText } from "@/components/ui/AppText";
import { StyleSheet, View } from "react-native";
import { AppIcon } from "@/components/ui/AppIcon";
import { IconButton } from "@/components/ui/IconButton";

type ToastKind = "success" | "error" | "info";

interface ToastMessageProps {
  text: string | undefined;
  kind: ToastKind;
}

const ToastMessage: React.FC<ToastMessageProps> = ({ text, kind }) => {
  const { theme } = useAppTheme();
  const borderColor =
    kind === "success"
      ? theme.colors.success
      : kind === "error"
      ? theme.colors.error
      : theme.colors.primaryMuted;
  return (
    <View
      style={[
        styles.container,
        {
          borderColor,
          backgroundColor: theme.colors.cardBackground,
        },
      ]}
    >
      <AppText weight="semibold" style={styles.text}>
        {text}
      </AppText>
      <IconButton
        accessibilityLabel="Dismiss"
        onPress={() => Toast.hide()}
        icon={<AppIcon name="close" size={20} color={theme.colors.textSecondary} />}
      />
    </View>
  );
};

export const toastConfig: ToastConfig = {
  success: ({ text1 }) => <ToastMessage text={text1} kind="success" />,
  error: ({ text1 }) => <ToastMessage text={text1} kind="error" />,
  info: ({ text1 }) => <ToastMessage text={text1} kind="info" />,
};

export function showSuccess(message: string) {
  Toast.show({
    type: "success",
    text1: message,
    position: "bottom",
    autoHide: true,
    visibilityTime: 3000,
  });
}

export function showError(message: string) {
  Toast.show({
    type: "error",
    text1: message,
    position: "bottom",
    autoHide: true,
    visibilityTime: 4000,
  });
}

export function showInfo(message: string) {
  Toast.show({
    type: "info",
    text1: message,
    position: "bottom",
    autoHide: true,
    visibilityTime: 3000,
  });
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  text: {
    flex: 1,
  },
});
