import React from "react";
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/ThemeProvider";

export interface SegmentOption {
  value: string;
  label: string;
}

export interface SegmentedControlProps {
  options: SegmentOption[]; // 2 to 4
  value: string;
  onChange: (value: string) => void;
  style?: StyleProp<ViewStyle>;
}

export const SegmentedControl: React.FC<SegmentedControlProps> = ({
  options,
  value,
  onChange,
  style,
}) => {
  const { theme } = useAppTheme();
  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.track,
        {
          backgroundColor: theme.colors.surface2,
          borderRadius: theme.radius.pill,
          padding: theme.spacing.xs,
        },
        style,
      ]}
    >
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            onPress={() => onChange(opt.value)}
            accessibilityRole="tab"
            accessibilityLabel={opt.label}
            accessibilityState={{ selected }}
            style={[
              styles.segment,
              {
                borderRadius: theme.radius.pill,
                backgroundColor: selected ? theme.colors.surface1 : "transparent",
              },
              selected && theme.elevation.sm,
            ]}
          >
            <AppText
              variant="body"
              weight={selected ? "semibold" : "regular"}
              tone={selected ? "primary" : "secondary"}
              numberOfLines={1}
            >
              {opt.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  track: { flexDirection: "row", alignItems: "stretch" },
  segment: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 8,
    alignItems: "center",
    justifyContent: "center",
  },
});
