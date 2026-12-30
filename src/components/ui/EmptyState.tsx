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
  // "no-data": first-run, CTA is a primary button. "no-results": filtered to nothing, CTA is a quiet "Clear filters".
  variant?: "no-data" | "no-results";
  onClearFilters?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  message,
  iconName,
  actionLabel,
  onActionPress,
  variant = "no-data",
  onClearFilters,
}) => {
  const { theme } = useAppTheme();
  const isResults = variant === "no-results";
  const icon = iconName ?? (isResults ? "search" : undefined);
  const label = isResults && onClearFilters ? "Clear filters" : actionLabel;
  const onPress = isResults && onClearFilters ? onClearFilters : onActionPress;
  return (
    <View
      style={[
        styles.container,
        { paddingVertical: theme.spacing.xxxl, paddingHorizontal: theme.spacing.xl },
      ]}
    >
      {icon ? (
        <View
          style={[
            styles.iconCircle,
            { backgroundColor: theme.tones.primary.bg, marginBottom: theme.spacing.lg },
          ]}
        >
          <AppIcon name={icon} size={32} color={theme.tones.primary.fg} />
        </View>
      ) : null}
      <AppText variant="title" weight="semibold" style={styles.text}>
        {title}
      </AppText>
      {message ? (
        <AppText
          variant="body"
          tone="secondary"
          style={[styles.text, { marginTop: theme.spacing.xs }]}
        >
          {message}
        </AppText>
      ) : null}
      {label && onPress ? (
        <AppButton
          title={label}
          variant={isResults ? "secondary" : "primary"}
          size="md"
          onPress={onPress}
          style={{ marginTop: theme.spacing.lg, alignSelf: "center" }}
        />
      ) : null}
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
