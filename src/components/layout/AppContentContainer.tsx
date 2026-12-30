import React, { PropsWithChildren } from "react";
import { View, StyleSheet } from "react-native";
import { useResponsiveLayout } from "@/hooks/useResponsiveLayout";
import { useAppTheme } from "@/theme/ThemeProvider";

export const AppContentContainer: React.FC<PropsWithChildren> = ({
  children,
}) => {
  const { contentWidth, isTablet } = useResponsiveLayout();
  const { theme } = useAppTheme();

  return (
    <View style={styles.outer}>
      <View
        style={[
          styles.inner,
          {
            paddingHorizontal: theme.spacing.lg,
            paddingBottom: theme.spacing.xl * 2, // global bottom padding so footer buttons clear nav/overlays
            width: isTablet ? contentWidth : "100%",
          },
        ]}
      >
        {children}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outer: { flex: 1, alignItems: "center" },
  inner: { flex: 1 },
});
