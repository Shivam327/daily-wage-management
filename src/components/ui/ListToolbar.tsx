import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { AppIcon } from "@/components/ui/AppIcon";
import { AppInput } from "@/components/ui/AppInput";
import { Chip } from "@/components/ui/Chip";
import { ChipGroup, type ChipGroupOption } from "@/components/ui/ChipGroup";
import { useAppTheme } from "@/theme/ThemeProvider";

export interface ListToolbarProps {
  search: string;
  onSearchChange: (text: string) => void;
  searchPlaceholder?: string;
  sortLabel: string; // current sort, e.g. "Name A-Z"; shown as "Sort: Name A-Z"
  onSortPress: () => void;
  statusOptions?: ChipGroupOption[];
  statusValue?: string;
  onStatusChange?: (key: string) => void;
  filterCount?: number;
  onFiltersPress?: () => void;
}

// Search, then one scrollable row: Sort chip, optional status chips, optional Filters chip.
export const ListToolbar: React.FC<ListToolbarProps> = ({
  search,
  onSearchChange,
  searchPlaceholder = "Search",
  sortLabel,
  onSortPress,
  statusOptions,
  statusValue = "",
  onStatusChange,
  filterCount = 0,
  onFiltersPress,
}) => {
  const { theme } = useAppTheme();
  return (
    <View style={{ rowGap: theme.spacing.xs }}>
      <AppInput
        value={search}
        onChangeText={onSearchChange}
        placeholder={searchPlaceholder}
        accessibilityLabel={searchPlaceholder}
        returnKeyType="search"
        style={styles.search}
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.row, { columnGap: theme.spacing.sm }]}
      >
        <Chip
          label={`Sort: ${sortLabel}`}
          onPress={onSortPress}
          icon={<AppIcon name="sort" size={14} color={theme.colors.textSecondary} />}
          accessibilityLabel={`Sort by ${sortLabel}`}
        />
        {statusOptions && onStatusChange ? (
          <ChipGroup
            options={statusOptions}
            value={statusValue}
            onChange={onStatusChange}
            inline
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
    </View>
  );
};

const styles = StyleSheet.create({
  search: { minHeight: 44 },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 8 },
});
