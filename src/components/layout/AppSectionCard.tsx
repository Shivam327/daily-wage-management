import React from "react";
import { View, ViewStyle } from "react-native";
import { useAppTheme } from "@/theme/ThemeProvider";
import { AppText } from "@/components/ui/AppText";

interface AppSectionCardProps {
  title?: string;
  children: React.ReactNode;
  style?: ViewStyle;
  headerRight?: React.ReactNode;
}

export const AppSectionCard: React.FC<AppSectionCardProps> = ({
  title,
  children,
  style,
  headerRight,
}) => {
  const { theme } = useAppTheme();

  return (
    <View
      style={[
        {
          marginTop: theme.spacing.lg,
          borderRadius: theme.radius.lg,
          backgroundColor: theme.colors.cardBackground,
          padding: theme.spacing.md,
        },
        style,
      ]}
    >
      {title && (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: theme.spacing.sm,
          }}
        >
          <AppText
            variant="subtitle"
            style={{ color: theme.colors.textPrimary }}
          >
            {title}
          </AppText>
          {headerRight}
        </View>
      )}
      {children}
    </View>
  );
};


