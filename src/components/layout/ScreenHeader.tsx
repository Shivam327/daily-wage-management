import React from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppIcon, type AppIconName } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { IconButton } from "@/components/ui/IconButton";
import { useAppTheme } from "@/theme/ThemeProvider";

export interface ScreenHeaderAction {
  icon: AppIconName;
  onPress: () => void;
  accessibilityLabel: string;
}

export interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  actions?: ScreenHeaderAction[]; // first 2 are shown
  onOverflowPress?: () => void; // trailing "more" button
  style?: StyleProp<ViewStyle>;
}

export const ScreenHeader: React.FC<ScreenHeaderProps> = ({
  title,
  subtitle,
  onBack,
  actions = [],
  onOverflowPress,
  style,
}) => {
  const { theme } = useAppTheme();
  const { top } = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.row,
        {
          paddingTop: top + theme.spacing.sm,
          paddingBottom: theme.spacing.sm,
          paddingHorizontal: theme.spacing.lg,
          columnGap: theme.spacing.xs,
          backgroundColor: theme.colors.surface0,
        },
        style,
      ]}
    >
      {onBack ? (
        <IconButton
          icon={<AppIcon name="back" size={22} color={theme.colors.textPrimary} />}
          onPress={onBack}
          accessibilityLabel="Back"
          style={{ marginLeft: -theme.spacing.sm }}
        />
      ) : null}
      <View style={styles.titleWrap}>
        <AppText variant="display" weight="semibold" numberOfLines={1} accessibilityRole="header">
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="body" tone="secondary" numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {actions.slice(0, 2).map((a) => (
        <IconButton
          key={a.accessibilityLabel}
          icon={<AppIcon name={a.icon} size={22} color={theme.colors.textPrimary} />}
          onPress={a.onPress}
          accessibilityLabel={a.accessibilityLabel}
          variant="outline"
        />
      ))}
      {onOverflowPress ? (
        <IconButton
          icon={<AppIcon name="more" size={22} color={theme.colors.textPrimary} />}
          onPress={onOverflowPress}
          accessibilityLabel="More options"
          variant="outline"
        />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center" },
  titleWrap: { flex: 1 },
});
