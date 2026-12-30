import React from "react";
import { StyleSheet, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { AppButton } from "@/components/ui/AppButton";
import { useAppTheme } from "@/theme/ThemeProvider";

type Props = {
  message: string;
  onRetry?: () => void;
  onDismiss?: () => void;
};

export const AppErrorBanner: React.FC<Props> = ({
  message,
  onRetry,
  onDismiss,
}) => {
  const { theme } = useAppTheme();
  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.colors.error, borderColor: theme.colors.border },
      ]}
    >
      <AppText variant="caption" color="#ffffff" style={styles.message}>
        {message}
      </AppText>
      {onRetry && (
        <AppButton
          title="Retry"
          variant="secondary"
          onPress={onRetry}
          style={styles.button}
        />
      )}
      {onDismiss && (
        <AppButton
          title="Dismiss"
          variant="ghost"
          onPress={onDismiss}
          style={styles.button}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  message: {
    flex: 1,
    marginRight: 8,
  },
  button: {
    marginLeft: 4,
  },
});


