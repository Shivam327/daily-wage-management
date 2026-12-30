import React from "react";
import { StyleSheet, TextInput, TextInputProps, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/ThemeProvider";

type Props = TextInputProps & {
  error?: boolean;
  label?: string;
};

export const AppInput: React.FC<Props> = ({
  style,
  error,
  label,
  onFocus,
  onBlur,
  editable = true,
  ...rest
}) => {
  const { theme } = useAppTheme();
  const [isFocused, setIsFocused] = React.useState<boolean>(false);
  const input = (
    <TextInput
      accessible
      accessibilityLabel={rest.accessibilityLabel ?? label ?? rest.placeholder}
      editable={editable}
      onFocus={(event) => {
        setIsFocused(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setIsFocused(false);
        onBlur?.(event);
      }}
      style={[
        styles.base,
        {
          backgroundColor: theme.colors.inputBackground,
          borderRadius: theme.radius.md,
          paddingHorizontal: theme.spacing.md,
          fontSize: theme.typography.subtitle,
          borderColor: error
            ? theme.colors.error
            : isFocused
            ? theme.colors.primary
            : theme.colors.border,
          borderWidth: isFocused || error ? 2 : 1,
          color: theme.colors.textPrimary,
          opacity: editable ? 1 : 0.5,
        },
        style,
      ]}
      placeholderTextColor={theme.colors.textTertiary}
      {...rest}
    />
  );
  if (!label) return input;
  return (
    <View style={{ gap: theme.spacing.xs }}>
      <AppText variant="caption" weight="semibold" tone="secondary">
        {label}
      </AppText>
      {input}
    </View>
  );
};

const styles = StyleSheet.create({
  base: { minHeight: 48 },
});
