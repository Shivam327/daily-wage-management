import React from "react";
import { StyleSheet, View, type ViewStyle } from "react-native";
import { AppChip } from "@/components/ui/AppChip";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/ThemeProvider";

type AppFilterChipOption = {
  key: string;
  label: string;
};

type AppFilterChipGroupProps = {
  options: AppFilterChipOption[];
  selectedKeys: string[];
  onChange: (keys: string[]) => void;
  label?: string;
  allLabel?: string;
  gap?: number;
  containerStyle?: ViewStyle;
  style?: ViewStyle;
  chipLabelPrefix?: string;
};

export const AppFilterChipGroup: React.FC<AppFilterChipGroupProps> = ({
  options,
  selectedKeys,
  onChange,
  label,
  allLabel = "All",
  gap,
  containerStyle,
  style,
  chipLabelPrefix,
}) => {
  const { theme } = useAppTheme();
  const resolvedGap: number = gap ?? theme.spacing.sm;
  const isAllSelected: boolean = selectedKeys.length === 0;
  const handleToggle = (key: string): void => {
    if (selectedKeys.includes(key)) {
      onChange(selectedKeys.filter((item: string) => item !== key));
      return;
    }
    onChange([...selectedKeys, key]);
  };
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
        <AppChip
          label={allLabel}
          selected={isAllSelected}
          onPress={() => onChange([])}
          style={styles.chip}
          accessibilityLabel={
            chipLabelPrefix ? `${chipLabelPrefix}: ${allLabel}` : allLabel
          }
        />
        {options.map((option: AppFilterChipOption) => (
          <AppChip
            key={option.key}
            label={option.label}
            selected={selectedKeys.includes(option.key)}
            onPress={() => handleToggle(option.key)}
            style={styles.chip}
            accessibilityLabel={
              chipLabelPrefix
                ? `${chipLabelPrefix}: ${option.label}`
                : option.label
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
  chip: {
    minHeight: 30,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
});
