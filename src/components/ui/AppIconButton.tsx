import React from "react";
import { Pressable, PressableProps, StyleSheet, ViewStyle } from "react-native";
import { useAppTheme } from "@/theme/ThemeProvider";
import { AppText } from "@/components/ui/AppText";

type Props = PressableProps & {
  icon: string;
  style?: ViewStyle;
};

export const AppIconButton: React.FC<Props> = ({ icon, style, ...rest }) => {
  const { theme } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rest.accessibilityLabel ?? "Icon button"}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          opacity: pressed ? 0.85 : 1,
        },
        style,
      ]}
      {...rest}
    >
      <AppText>{icon}</AppText>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
