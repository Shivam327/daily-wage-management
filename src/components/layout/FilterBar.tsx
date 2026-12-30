import React from "react";
import { ScrollView, StyleProp, StyleSheet, ViewStyle } from "react-native";
import { AppIcon } from "@/components/ui/AppIcon";
import { Chip } from "@/components/ui/Chip";
import { useAppTheme } from "@/theme/ThemeProvider";

export interface FilterBarProps {
  period?: React.ReactNode; // a <PeriodPicker /> or anything else
  sortLabel?: string;
  onSortPress?: () => void;
  filterCount?: number;
  onFiltersPress?: () => void;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
}

// One scrollable row: period slot, Sort chip, Filters chip with count.
export const FilterBar: React.FC<FilterBarProps> = ({
  period,
  sortLabel,
  onSortPress,
  filterCount = 0,
  onFiltersPress,
  style,
  contentStyle,
}) => {
  const { theme } = useAppTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={style}
      contentContainerStyle={[styles.row, { columnGap: theme.spacing.sm }, contentStyle]}
    >
      {period}
      {onSortPress && sortLabel ? (
        <Chip
          label={`Sort: ${sortLabel}`}
          onPress={onSortPress}
          icon={<AppIcon name="sort" size={14} color={theme.colors.textSecondary} />}
          accessibilityLabel={`Sort by ${sortLabel}`}
        />
      ) : null}
      {onFiltersPress ? (
        <Chip
          label="Filters"
          count={filterCount}
          selected={filterCount > 0}
          onPress={onFiltersPress}
          icon={<AppIcon name="filter" size={14} color={theme.colors.primary} />}
          accessibilityLabel="Filters"
        />
      ) : null}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 8 },
});
