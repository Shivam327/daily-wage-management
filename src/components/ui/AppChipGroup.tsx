import React from "react";
import { StyleSheet, View, type ViewStyle } from "react-native";
import { AppChip } from "@/components/ui/AppChip";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/ThemeProvider";

interface AppChipGroupOption {
  key: string;
  label: string;
}

interface AppChipGroupProps {
  options: AppChipGroupOption[];
  value: string;
  onChange: (key: string) => void;
  label?: string;
  gap?: number;
  containerStyle?: ViewStyle;
  style?: ViewStyle;
  chipAccessibilityRole?: "button" | "tab";
  chipLabelPrefix?: string;
}

export const AppChipGroup: React.FC<AppChipGroupProps> = ({
  options,
  value,
  onChange,
  label,
  gap,
  containerStyle,
  style,
  chipAccessibilityRole = "button",
  chipLabelPrefix,
}) => {
  const { theme } = useAppTheme();
  const resolvedGap: number = gap ?? theme.spacing.sm;
  return (
    <View style={containerStyle}>
      {!!label && (
        <AppText variant="caption" tone="secondary">
          {label}
        </AppText>
      )}
      <View
        style={[
          styles.row,
          { gap: resolvedGap },
          !!label && { marginTop: theme.spacing.sm },
          style,
        ]}
      >
        {options.map((option: AppChipGroupOption) => (
          <AppChip
            key={option.key}
            label={option.label}
            selected={option.key === value}
            onPress={() => onChange(option.key)}
            accessibilityRole={chipAccessibilityRole}
            accessibilityLabel={
              chipLabelPrefix ? `${chipLabelPrefix}: ${option.label}` : option.label
            }
          />
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
});
