import React from "react";
import { AppChip } from "@/components/ui/AppChip";
import { AppIcon } from "@/components/ui/AppIcon";
import { useAppTheme } from "@/theme/ThemeProvider";

type FilterTriggerChipProps = {
  onPress: () => void;
  activeCount: number;
  label?: string;
};

export const FilterTriggerChip: React.FC<FilterTriggerChipProps> = ({
  onPress,
  activeCount,
  label = "Filters",
}) => {
  const { theme } = useAppTheme();
  const buttonLabel: string =
    activeCount > 0 ? `${label} (${activeCount})` : label;
  return (
    <AppChip
      label={buttonLabel}
      selected={activeCount > 0}
      onPress={onPress}
      iconLeft={<AppIcon name="filter" size={14} color={theme.colors.primary} />}
      accessibilityRole="button"
      accessibilityLabel={`${label} button`}
      style={{ minHeight: 32, paddingHorizontal: 10, paddingVertical: 4 }}
    />
  );
};
