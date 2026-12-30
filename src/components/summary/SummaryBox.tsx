import React from "react";
import { StyleSheet, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/ThemeProvider";

type Props = {
  label: string;
  value: string;
};

export const SummaryBox: React.FC<Props> = ({ label, value }) => (
  <SummaryBoxContent label={label} value={value} />
);

const SummaryBoxContent: React.FC<Props> = ({ label, value }) => {
  const { theme } = useAppTheme();
  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.surface,
          borderRadius: theme.radius.md,
          padding: theme.spacing.md,
          marginHorizontal: theme.spacing.xs,
        },
      ]}
    >
      <AppText variant="caption" tone="secondary" style={styles.label}>
        {label}
      </AppText>
      <AppText variant="subtitle" weight="semibold">
        {value}
      </AppText>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  label: {
    marginBottom: 4,
  },
});


