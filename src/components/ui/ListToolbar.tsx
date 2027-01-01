import React from "react";
import { StyleSheet, View } from "react-native";
import { AppInput } from "@/components/ui/AppInput";
import { ChipGroup, type ChipGroupOption } from "@/components/ui/ChipGroup";
import { FilterBar } from "@/components/layout/FilterBar";
import { useAppTheme } from "@/theme/ThemeProvider";

export interface ListToolbarProps {
  search: string;
  onSearchChange: (text: string) => void;
  searchPlaceholder?: string;
  sortLabel: string; // current sort, e.g. "Name A-Z"; shown beside the Sort & filter chip
  onSortPress: () => void;
  statusOptions?: ChipGroupOption[];
  statusValue?: string;
  onStatusChange?: (key: string) => void;
  filterCount?: number;
}

// Search, optional status chips (selector), then one Sort & filter chip (action).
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
      {statusOptions && onStatusChange ? (
        <ChipGroup options={statusOptions} value={statusValue} onChange={onStatusChange} wrap />
      ) : null}
      <FilterBar sortLabel={sortLabel} filterCount={filterCount} onPress={onSortPress} />
    </View>
  );
};

const styles = StyleSheet.create({
  search: { minHeight: 44 },
});
