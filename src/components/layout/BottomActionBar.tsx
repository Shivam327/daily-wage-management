import React from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppButton, type ButtonVariant } from "@/components/ui/AppButton";
import { useAppTheme } from "@/theme/ThemeProvider";

export interface BottomActionBarProps {
  primaryLabel: string;
  onPrimaryPress: () => void;
  primaryDisabled?: boolean;
  primaryLoading?: boolean;
  primaryVariant?: ButtonVariant;
  secondaryLabel?: string;
  onSecondaryPress?: () => void;
  // The tab bar already covers the bottom safe area; skip our own inset padding when this bar sits right above it.
  aboveTabBar?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const BottomActionBar: React.FC<BottomActionBarProps> = ({
  primaryLabel,
  onPrimaryPress,
  primaryDisabled,
  primaryLoading,
  primaryVariant,
  secondaryLabel,
  onSecondaryPress,
  aboveTabBar = false,
  style,
}) => {
  const { theme } = useAppTheme();
  const { bottom } = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.bar,
        theme.elevation.md,
        {
          backgroundColor: theme.colors.surface1,
          borderTopColor: theme.colors.border,
          paddingHorizontal: theme.spacing.lg,
          paddingTop: theme.spacing.md,
          paddingBottom: theme.spacing.md + (aboveTabBar ? 0 : bottom),
          columnGap: theme.spacing.md,
        },
        style,
      ]}
    >
      {secondaryLabel && onSecondaryPress ? (
        <AppButton
          title={secondaryLabel}
          variant="secondary"
          size="lg"
          onPress={onSecondaryPress}
          style={styles.flex}
        />
      ) : null}
      <AppButton
        title={primaryLabel}
        size="lg"
        variant={primaryVariant}
        disabled={primaryDisabled}
        loading={primaryLoading}
        onPress={onPrimaryPress}
        style={styles.flex}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  bar: { flexDirection: "row", borderTopWidth: StyleSheet.hairlineWidth },
  flex: { flex: 1 },
});
