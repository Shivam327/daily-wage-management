import React from "react";
import { StyleSheet, View } from "react-native";
import { AppButton } from "@/components/ui/AppButton";
import { AppIcon } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/ThemeProvider";

export interface ErrorStateProps {
  message?: string;
  title?: string;
  onRetry?: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = "Something went wrong",
  message,
  onRetry,
}) => {
  const { theme } = useAppTheme();
  return (
    <View
      style={[styles.container, { padding: theme.spacing.xl, rowGap: theme.spacing.sm }]}
      accessibilityRole="alert"
    >
      <View style={[styles.iconCircle, { backgroundColor: theme.tones.error.bg }]}>
        <AppIcon name="close" size={32} color={theme.tones.error.fg} />
      </View>
      <AppText variant="title" weight="semibold" style={styles.text}>
        {title}
      </AppText>
      {message ? (
        <AppText variant="body" tone="secondary" style={styles.text}>
          {message}
        </AppText>
      ) : null}
      {onRetry ? <AppButton title="Retry" variant="secondary" onPress={onRetry} /> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { alignItems: "center", justifyContent: "center" },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  text: { textAlign: "center" },
});
