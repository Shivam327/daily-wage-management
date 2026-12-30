import React from "react";
import { View, ViewStyle } from "react-native";
import { useAppTheme } from "@/theme/ThemeProvider";
import { AppText } from "@/components/ui/AppText";

interface AppSectionProps {
  title?: string;
  children: React.ReactNode;
  style?: ViewStyle;
  showTopDivider?: boolean;
}

export const AppSection: React.FC<AppSectionProps> = ({
  title,
  children,
  style,
  showTopDivider = true,
}) => {
  const { theme } = useAppTheme();

  return (
    <View style={[{ marginTop: theme.spacing.lg }, style]}>
      {showTopDivider && (
        <View
          style={{
            height: 1,
            backgroundColor: theme.colors.border,
            marginBottom: theme.spacing.sm,
          }}
        />
      )}
      {title && (
        <AppText
          variant="subtitle"
          style={{
            color: theme.colors.textPrimary,
            marginBottom: theme.spacing.sm,
          }}
        >
          {title}
        </AppText>
      )}
      {children}
    </View>
  );
};


