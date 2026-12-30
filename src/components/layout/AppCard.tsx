import React, { PropsWithChildren } from "react";
import { StyleSheet, View, ViewProps } from "react-native";
import { useAppTheme } from "@/theme/ThemeProvider";

type Props = PropsWithChildren<ViewProps>;

// The single card base: surface1, radius lg, padding 16, elevation sm.
export const AppCard: React.FC<Props> = ({ style, children, ...rest }) => {
  const { theme } = useAppTheme();
  return (
    <View
      style={[
        styles.base,
        theme.elevation.sm,
        {
          backgroundColor: theme.colors.surface1,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.lg,
          padding: theme.spacing.lg,
        },
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  base: { borderWidth: StyleSheet.hairlineWidth },
});
