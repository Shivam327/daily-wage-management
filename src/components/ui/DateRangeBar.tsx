import DateTimePicker, {
  type DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { format } from "date-fns";
import React, { useState } from "react";
import { StyleSheet, View, type ViewStyle } from "react-native";
import { AppButton } from "@/components/ui/AppButton";
import { AppText } from "@/components/ui/AppText";

type DateRangeBarProps = {
  fromDate: string;
  toDate: string;
  onChangeFrom: (date: string) => void;
  onChangeTo: (date: string) => void;
  minDate?: string;
  maxDate?: string;
  style?: ViewStyle;
};

type PickerTarget = "from" | "to" | null;

export const DateRangeBar: React.FC<DateRangeBarProps> = ({
  fromDate,
  toDate,
  onChangeFrom,
  onChangeTo,
  minDate,
  maxDate,
  style,
}) => {
  const [pickerTarget, setPickerTarget] = useState<PickerTarget>(null);
  const pickerValue: Date = getPickerValue(
    pickerTarget === "to" ? toDate : fromDate,
  );
  const handleChange = (_event: DateTimePickerEvent, selected?: Date): void => {
    setPickerTarget(null);
    if (!selected) {
      return;
    }
    const nextValue: string = format(selected, "yyyy-MM-dd");
    if (pickerTarget === "to") {
      onChangeTo(nextValue);
      return;
    }
    onChangeFrom(nextValue);
  };
  return (
    <View style={style}>
      <AppText variant="caption" tone="secondary">
        Date range
      </AppText>
      <View style={styles.row}>
        <AppButton
          title={`From: ${formatLabel(fromDate)}`}
          variant="secondary"
          size="sm"
          onPress={() => setPickerTarget("from")}
          style={styles.button}
        />
        <AppButton
          title={`To: ${formatLabel(toDate)}`}
          variant="secondary"
          size="sm"
          onPress={() => setPickerTarget("to")}
          style={styles.button}
        />
      </View>
      {!!pickerTarget && (
        <DateTimePicker
          mode="date"
          value={pickerValue}
          minimumDate={parseMaybeDate(minDate)}
          maximumDate={parseMaybeDate(maxDate)}
          onChange={handleChange}
        />
      )}
    </View>
  );
};

const getPickerValue = (value: string): Date => {
  const parsedDate: Date = new Date(value);
  if (Number.isNaN(parsedDate.getTime())) {
    return new Date();
  }
  return parsedDate;
};

const parseMaybeDate = (value?: string): Date | undefined => {
  if (!value) {
    return undefined;
  }
  const parsedDate: Date = new Date(value);
  if (Number.isNaN(parsedDate.getTime())) {
    return undefined;
  }
  return parsedDate;
};

const formatLabel = (value: string): string => {
  const parsedDate: Date = new Date(value);
  if (Number.isNaN(parsedDate.getTime())) {
    return value;
  }
  return format(parsedDate, "dd MMM");
};

const styles = StyleSheet.create({
  row: {
    marginTop: 8,
    flexDirection: "row",
    gap: 8,
  },
  button: {
    flex: 1,
  },
});
