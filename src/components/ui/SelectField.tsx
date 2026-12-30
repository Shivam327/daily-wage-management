import { AppIcon } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { SelectSheet, type SelectOption } from "@/components/ui/SelectSheet";
import { useAppTheme } from "@/theme/ThemeProvider";
import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

// Which control? Fixed list of 2-3: SegmentedControl. Fixed list of ~3-6 that never grows: ChipGroup.
// List that comes from user data or can grow (sites, workers, bills, types...): this dropdown, never chips.
// Typeahead suggestions next to a text field stay as chips.
export interface SelectFieldProps {
  label: string;
  value: string | null;
  options: SelectOption[];
  onChange: (key: string | null) => void;
  placeholder?: string;
  noneLabel?: string; // makes the field optional: adds a "None" row that clears it
  errorText?: string;
}

export const SelectField: React.FC<SelectFieldProps> = ({
  label,
  value,
  options,
  onChange,
  placeholder = "Select",
  noneLabel,
  errorText,
}) => {
  const { theme } = useAppTheme();
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.key === value);
  return (
    <View style={{ gap: theme.spacing.xs }}>
      <AppText variant="caption" weight="semibold" tone="secondary">
        {label}
      </AppText>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label ?? noneLabel ?? placeholder}. Change`}
        style={[
          styles.field,
          {
            backgroundColor: theme.colors.inputBackground,
            borderRadius: theme.radius.md,
            borderColor: errorText ? theme.colors.error : theme.colors.border,
            paddingHorizontal: theme.spacing.md,
          },
        ]}
      >
        <AppText
          variant="subtitle"
          tone={selected || noneLabel ? "primary" : "secondary"}
          numberOfLines={1}
          style={styles.text}
        >
          {selected?.label ?? noneLabel ?? placeholder}
        </AppText>
        <AppIcon name="down" size={20} color={theme.colors.textSecondary} />
      </Pressable>
      {errorText ? (
        <AppText variant="caption" tone="error">
          {errorText}
        </AppText>
      ) : null}
      <SelectSheet
        visible={open}
        title={label}
        options={options}
        value={value}
        noneLabel={noneLabel}
        onSelect={onChange}
        onClose={() => setOpen(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  field: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
  },
  text: { flex: 1 },
});
