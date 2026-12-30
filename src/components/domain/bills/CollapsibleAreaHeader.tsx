import { AppIcon, AppText } from "@/components";
import { useAppTheme } from "@/theme";
import React from "react";
import { Pressable, View } from "react-native";

interface Props {
  name: string;
  summary: string; // "x N · points · feet · amount"
  collapsed: boolean;
  onToggle: () => void;
  right?: React.ReactNode; // stepper / overflow: sits outside the toggle press target
}

// Tappable area header; `right` is a sibling of the Pressable so its taps never toggle.
export const CollapsibleAreaHeader: React.FC<Props> = ({ name, summary, collapsed, onToggle, right }) => {
  const { theme } = useAppTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", columnGap: theme.spacing.xs }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name}, ${collapsed ? "collapsed" : "expanded"}`}
        onPress={onToggle}
        style={{ flex: 1, minHeight: 44, flexDirection: "row", alignItems: "center", columnGap: theme.spacing.sm }}
      >
        <View style={{ transform: [{ rotate: collapsed ? "0deg" : "90deg" }] }}>
          <AppIcon name="forward" size={18} color={theme.colors.textSecondary} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="body" weight="semibold" numberOfLines={1}>
            {name}
          </AppText>
          <AppText variant="caption" tone="secondary">
            {summary}
          </AppText>
        </View>
      </Pressable>
      {right}
    </View>
  );
};
