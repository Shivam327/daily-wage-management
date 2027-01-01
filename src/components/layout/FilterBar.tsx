import React from "react";
import { ScrollView, StyleProp, StyleSheet, ViewStyle } from "react-native";
import { AppIcon } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { Chip } from "@/components/ui/Chip";
import { useAppTheme } from "@/theme/ThemeProvider";

export interface FilterBarProps {
  period?: React.ReactNode; // a <PeriodPicker /> or anything else
  sortLabel?: string; // current sort, shown beside the chip
  filterCount?: number;
  onPress: () => void; // one sheet holds both sort and filters
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
}

// One row: period slot, a single "Sort & filter" chip (count = active filters), current sort as a caption.
export const FilterBar: React.FC<FilterBarProps> = ({
  period,
  sortLabel,
  filterCount = 0,
  onPress,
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
      <Chip
        label="Sort & filter"
        count={filterCount}
        selected={filterCount > 0}
        onPress={onPress}
        icon={<AppIcon name="sort" size={14} color={filterCount > 0 ? theme.colors.primary : theme.colors.textSecondary} />}
        accessibilityLabel="Sort and filter"
      />
      {sortLabel ? (
        <AppText variant="caption" tone="secondary" numberOfLines={1}>
          {sortLabel}
        </AppText>
      ) : null}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 8 },
});
