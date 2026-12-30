import React from "react";
import {
  ScrollView,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from "react-native";
import { AppText } from "@/components/ui/AppText";
import { Chip } from "@/components/ui/Chip";
import { useAppTheme } from "@/theme/ThemeProvider";

export interface ChipGroupOption {
  key: string;
  label: string;
}

type Common = {
  options: ChipGroupOption[];
  label?: string;
  gap?: number;
  containerStyle?: StyleProp<ViewStyle>;
  style?: StyleProp<ViewStyle>;
  chipAccessibilityRole?: "button" | "tab";
  chipLabelPrefix?: string;
  wrap?: boolean; // wrap onto lines instead of horizontal scroll
  inline?: boolean; // plain row, for placing inside another horizontal ScrollView
};

export type ChipGroupProps =
  | (Common & {
      mode?: "single";
      value: string;
      onChange: (key: string) => void;
      allLabel?: undefined;
    })
  | (Common & {
      mode: "multi";
      value: string[];
      onChange: (keys: string[]) => void;
      allLabel?: string;
    });

// Fixed lists only (about 3-6 options that never grow). Lists from user data or that can grow: use SelectField.
// Single: one selected key. Multi: selected keys, empty array means "All".
export const ChipGroup: React.FC<ChipGroupProps> = (props) => {
  const { theme } = useAppTheme();
  const {
    options,
    label,
    containerStyle,
    style,
    chipAccessibilityRole = "button",
    chipLabelPrefix,
    wrap = false,
    inline = false,
  } = props;
  const gap = props.gap ?? theme.spacing.sm;
  const a11y = (l: string) =>
    chipLabelPrefix ? `${chipLabelPrefix}: ${l}` : l;

  const chips: React.ReactNode[] = [];
  if (props.mode === "multi") {
    const { value, onChange, allLabel = "All" } = props;
    chips.push(
      <Chip
        key="__all"
        label={allLabel}
        selected={value.length === 0}
        onPress={() => onChange([])}
        accessibilityRole={chipAccessibilityRole}
        accessibilityLabel={a11y(allLabel)}
      />,
    );
    options.forEach((o) =>
      chips.push(
        <Chip
          key={o.key}
          label={o.label}
          selected={value.includes(o.key)}
          onPress={() =>
            onChange(
              value.includes(o.key)
                ? value.filter((k) => k !== o.key)
                : [...value, o.key],
            )
          }
          accessibilityRole={chipAccessibilityRole}
          accessibilityLabel={a11y(o.label)}
        />,
      ),
    );
  } else {
    const { value, onChange } = props;
    options.forEach((o) =>
      chips.push(
        <Chip
          key={o.key}
          label={o.label}
          selected={o.key === value}
          onPress={() => onChange(o.key)}
          accessibilityRole={chipAccessibilityRole}
          accessibilityLabel={a11y(o.label)}
        />,
      ),
    );
  }

  if (inline)
    return (
      <View style={[styles.inline, { columnGap: gap }, style]}>{chips}</View>
    );

  return (
    <View style={containerStyle}>
      {label ? (
        <AppText
          variant="caption"
          tone="secondary"
          style={{ marginBottom: theme.spacing.sm }}
        >
          {label}
        </AppText>
      ) : null}
      {wrap ? (
        <View style={[styles.wrap, { gap }, style]}>{chips}</View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.scroll, { columnGap: gap }, style]}
        >
          {chips}
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  inline: { flexDirection: "row", alignItems: "center" },
  wrap: { flexDirection: "row", flexWrap: "wrap" },
  scroll: { flexDirection: "row", alignItems: "center", paddingVertical: 8 },
});
