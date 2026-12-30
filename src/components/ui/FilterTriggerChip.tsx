import React from "react";
import { AppIcon } from "@/components/ui/AppIcon";
import { Chip } from "@/components/ui/Chip";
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
  return (
    <Chip
      label={label}
      count={activeCount}
      selected={activeCount > 0}
      onPress={onPress}
      icon={<AppIcon name="filter" size={14} color={theme.colors.primary} />}
      accessibilityLabel={`${label} button`}
    />
  );
};
