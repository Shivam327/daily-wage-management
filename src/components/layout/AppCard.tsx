import React, { PropsWithChildren } from "react";
import { StyleSheet, View, ViewProps } from "react-native";
import { useAppTheme } from "@/theme/ThemeProvider";

type Props = PropsWithChildren<ViewProps>;

export const AppCard: React.FC<Props> = ({ style, children, ...rest }) => {
  const { theme } = useAppTheme();
  return (
    <View
      style={[
        styles.base,
        {
          backgroundColor: theme.colors.cardBackground,
          borderColor: theme.colors.border,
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
  base: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
});
