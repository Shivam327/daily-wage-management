import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { format } from "date-fns";
import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { AppIcon } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/ThemeProvider";
import { formatDateLong } from "@/utils/formatters";

export interface DateFieldProps {
  label: string;
  value: string; // yyyy-MM-dd
  onChange: (iso: string) => void;
  minDate?: string;
  maxDate?: string;
  errorText?: string;
}

const toDate = (iso?: string): Date | undefined => {
  const m = iso ? /^(\d{4})-(\d{2})-(\d{2})/.exec(iso) : null;
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : undefined;
};

export const DateField: React.FC<DateFieldProps> = ({
  label,
  value,
  onChange,
  minDate,
  maxDate,
  errorText,
}) => {
  const { theme } = useAppTheme();
  const [open, setOpen] = useState(false);
  const handleChange = (_e: DateTimePickerEvent, selected?: Date): void => {
    setOpen(false);
    if (selected) onChange(format(selected, "yyyy-MM-dd"));
  };
  return (
    <View style={{ gap: theme.spacing.xs }}>
      <AppText variant="caption" weight="semibold" tone="secondary">
        {label}
      </AppText>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${formatDateLong(value)}. Change date`}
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
        <AppText variant="subtitle" style={styles.text}>
          {formatDateLong(value)}
        </AppText>
        <AppIcon name="calendar" size={20} color={theme.colors.textSecondary} />
      </Pressable>
      {errorText ? (
        <AppText variant="caption" tone="error">
          {errorText}
        </AppText>
      ) : null}
      {open ? (
        <DateTimePicker
          mode="date"
          value={toDate(value) ?? new Date()}
          minimumDate={toDate(minDate)}
          maximumDate={toDate(maxDate)}
          onChange={handleChange}
        />
      ) : null}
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
