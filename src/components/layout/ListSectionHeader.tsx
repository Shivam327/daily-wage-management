import React from "react";
import { View } from "react-native";
import { useAppTheme } from "@/theme/ThemeProvider";
import { AppText } from "@/components/ui/AppText";

interface ListSectionHeaderProps {
  label: string;
}

export const ListSectionHeader: React.FC<ListSectionHeaderProps> = ({
  label,
}) => {
  const { theme } = useAppTheme();

  return (
    <View
      style={{
        marginBottom: theme.spacing.xs,
        marginTop: theme.spacing.sm,
      }}
    >
      <AppText
        variant="caption"
        style={{
          color: theme.colors.textSecondary,
        }}
      >
        {label.toUpperCase()}
      </AppText>
    </View>
  );
};


