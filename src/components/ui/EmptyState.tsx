import React from "react";
import { StyleSheet, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { AppIcon, type AppIconName } from "@/components/ui/AppIcon";
import { AppButton } from "@/components/ui/AppButton";
import { useAppTheme } from "@/theme/ThemeProvider";

export interface EmptyStateProps {
  title: string;
  message?: string;
  iconName?: AppIconName;
  actionLabel?: string;
  onActionPress?: () => void;
}

/**
 * Shared empty state component for consistent empty states across the app
 * Displays a centered message with optional icon and action button
 */
export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  message,
  iconName,
  actionLabel,
  onActionPress,
}) => {
  const { theme } = useAppTheme();

  return (
    <View style={styles.container}>
      {iconName && (
        <View style={styles.iconContainer}>
          <AppIcon
            name={iconName}
            size={48}
            color={theme.colors.textSecondary}
          />
        </View>
      )}
      <AppText
        variant="body"
        tone="primary"
        weight="semibold"
        style={styles.title}
      >
        {title}
      </AppText>
      {message && (
        <AppText variant="caption" tone="secondary" style={styles.message}>
          {message}
        </AppText>
      )}
      {actionLabel && onActionPress && (
        <AppButton
          title={actionLabel}
          variant="ghost"
          size="md"
          onPress={onActionPress}
          style={styles.actionButton}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  iconContainer: {
    marginBottom: 16,
  },
  title: {
    marginBottom: 8,
    textAlign: "center",
  },
  message: {
    marginBottom: 24,
    textAlign: "center",
  },
  actionButton: {
    marginTop: 8,
    alignSelf: "center",
  },
});
