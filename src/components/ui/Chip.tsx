import React from "react";
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/ThemeProvider";

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: React.ReactNode;
  count?: number;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityRole?: "button" | "tab";
  accessibilityLabel?: string;
}

// Visual height 32, hitSlop extends the tap area to 48 (>= 44).
export const Chip: React.FC<ChipProps> = ({
  label,
  selected = false,
  onPress,
  icon,
  count,
  disabled = false,
  style,
  accessibilityRole = "button",
  accessibilityLabel,
}) => {
  const { theme } = useAppTheme();
  const tone = theme.tones.primary;
  const fg = selected ? tone.fg : theme.colors.textSecondary;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || !onPress}
      hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
      accessibilityRole={onPress ? accessibilityRole : undefined}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected, disabled }}
      style={({ pressed }) => [
        styles.base,
        {
          paddingHorizontal: theme.spacing.md,
          borderRadius: theme.radius.pill,
          backgroundColor: selected ? tone.bg : theme.colors.surface1,
          borderColor: selected ? theme.colors.primary : theme.colors.border,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      {icon ? <View style={{ marginRight: theme.spacing.xs }}>{icon}</View> : null}
      <AppText
        variant="caption"
        weight={selected ? "semibold" : "regular"}
        style={{ color: fg }}
        numberOfLines={1}
      >
        {label}
      </AppText>
      {count !== undefined && count > 0 ? (
        <View
          style={[
            styles.count,
            {
              backgroundColor: theme.colors.primary,
              borderRadius: theme.radius.pill,
              marginLeft: theme.spacing.xs,
            },
          ]}
        >
          <AppText
            variant="caption"
            weight="semibold"
            style={{ color: theme.colors.onPrimary }}
          >
            {count}
          </AppText>
        </View>
      ) : null}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    height: 32,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    alignSelf: "flex-start",
  },
  count: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    alignItems: "center",
    justifyContent: "center",
  },
});
