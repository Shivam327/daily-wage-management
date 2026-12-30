import React from "react";
import { StyleProp, StyleSheet, TextInputProps, View, ViewStyle } from "react-native";
import { AppInput } from "@/components/ui/AppInput";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/ThemeProvider";

export interface FormFieldProps {
  label: string;
  helperText?: string;
  errorText?: string;
  prefix?: string; // e.g. "₹"
  inputProps?: TextInputProps;
  children?: React.ReactNode; // custom control instead of AppInput
  style?: StyleProp<ViewStyle>;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  helperText,
  errorText,
  prefix,
  inputProps,
  children,
  style,
}) => {
  const { theme } = useAppTheme();
  return (
    <View style={[{ gap: theme.spacing.xs }, style]}>
      <AppText variant="caption" weight="semibold" tone="secondary">
        {label}
      </AppText>
      {children ?? (
        <View style={styles.inputRow}>
          {prefix ? (
            <AppText
              variant="title"
              tone="secondary"
              style={{ marginRight: theme.spacing.sm }}
            >
              {prefix}
            </AppText>
          ) : null}
          <AppInput
            accessibilityLabel={label}
            {...inputProps}
            error={!!errorText}
            style={[styles.flex, inputProps?.style]}
          />
        </View>
      )}
      {errorText ? (
        <AppText variant="caption" tone="error" accessibilityLiveRegion="polite">
          {errorText}
        </AppText>
      ) : helperText ? (
        <AppText variant="caption" tone="secondary">
          {helperText}
        </AppText>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  inputRow: { flexDirection: "row", alignItems: "center" },
  flex: { flex: 1 },
});
