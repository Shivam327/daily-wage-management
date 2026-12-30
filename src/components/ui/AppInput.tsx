import React from "react";
import { StyleSheet, TextInput, TextInputProps } from "react-native";
import { useAppTheme } from "@/theme/ThemeProvider";

type Props = TextInputProps & {
  error?: boolean;
};

export const AppInput: React.FC<Props> = ({ style, error, ...rest }) => {
  const { theme } = useAppTheme();
  const [isFocused, setIsFocused] = React.useState<boolean>(false);
  return (
    <TextInput
      accessible
      accessibilityLabel={rest.accessibilityLabel ?? rest.placeholder}
      onFocus={(event) => {
        setIsFocused(true);
        rest.onFocus?.(event);
      }}
      onBlur={(event) => {
        setIsFocused(false);
        rest.onBlur?.(event);
      }}
      style={[
        styles.base,
        {
          backgroundColor: theme.colors.inputBackground,
          borderColor: error
            ? theme.colors.error
            : isFocused
            ? theme.colors.primary
            : theme.colors.border,
          color: theme.colors.textPrimary,
        },
        style,
      ]}
      placeholderTextColor={theme.colors.textSecondary}
      {...rest}
    />
  );
};

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
});
