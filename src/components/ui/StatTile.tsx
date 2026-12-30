import React from "react";
import { StyleSheet, View, ViewStyle } from "react-native";
import { AppIcon, AppIconName } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/ThemeProvider";

interface StatTileProps {
  label: string;
  value: string;
  icon: AppIconName;
  tint?: string;
  style?: ViewStyle;
}

export const StatTile: React.FC<StatTileProps> = ({
  label,
  value,
  icon,
  tint,
  style,
}) => {
  const { theme } = useAppTheme();
  const accentColor: string = tint ?? theme.colors.primary;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.cardBackground,
          borderColor: theme.colors.border,
        },
        style,
      ]}
    >
      <View
        style={[
          styles.iconContainer,
          {
            backgroundColor: `${accentColor}1A`,
          },
        ]}
      >
        <AppIcon name={icon} color={accentColor} />
      </View>
      <View style={styles.textContainer}>
        <AppText variant="body" weight="bold" numberOfLines={1}>
          {value}
        </AppText>
        <AppText variant="caption" tone="secondary" numberOfLines={1}>
          {label}
        </AppText>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 68,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  textContainer: {
    flex: 1,
  },
});
