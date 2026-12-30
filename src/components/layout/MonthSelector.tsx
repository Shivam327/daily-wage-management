import React, { useState } from "react";
import {
  StyleSheet,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";
import { AppModal } from "@/components/overlay/AppModal";
import { AppIcon } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/ThemeProvider";
import {
  addMonthsToMonthString,
  formatMonthLabel,
  getCurrentMonth,
} from "@/utils/date";

type Props = {
  month: string; // YYYY-MM
  onChange: (month: string) => void;
  disableFuture?: boolean;
  style?: ViewStyle;
};

export const MonthSelector: React.FC<Props> = ({
  month,
  onChange,
  disableFuture = true,
  style,
}) => {
  const { theme } = useAppTheme();
  const currentMonth = getCurrentMonth();
  const currentYear = Number(currentMonth.slice(0, 4));
  const currentMonthNumber = Number(currentMonth.slice(5, 7));
  const label = formatMonthLabel(month);
  const isAtCurrentMonth = month >= currentMonth;
  const [isPickerVisible, setIsPickerVisible] = useState<boolean>(false);
  const [tempYear, setTempYear] = useState<number>(
    Number(month.slice(0, 4)) || new Date().getFullYear(),
  );
  const [tempMonth, setTempMonth] = useState<number>(
    Number(month.slice(5, 7)) || new Date().getMonth() + 1,
  );
  const monthNames = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ] as const;
  const openPicker = (): void => {
    const year = Number(month.slice(0, 4)) || new Date().getFullYear();
    const selectedMonthNumber = Number(month.slice(5, 7)) || new Date().getMonth() + 1;
    setTempYear(year);
    setTempMonth(selectedMonthNumber);
    setIsPickerVisible(true);
  };
  const closePicker = (): void => {
    setIsPickerVisible(false);
  };
  const isFutureCandidate = (year: number, monthNumber: number): boolean => {
    if (!disableFuture) {
      return false;
    }
    if (year > currentYear) {
      return true;
    }
    if (year < currentYear) {
      return false;
    }
    return monthNumber > currentMonthNumber;
  };
  const applyPickerSelection = (): void => {
    if (isFutureCandidate(tempYear, tempMonth)) {
      return;
    }
    const formattedMonth = String(tempMonth).padStart(2, "0");
    onChange(`${tempYear}-${formattedMonth}`);
    setIsPickerVisible(false);
  };
  const handleChangeMonth = (delta: number): void => {
    if (delta > 0 && disableFuture && isAtCurrentMonth) {
      return;
    }
    onChange(addMonthsToMonthString(month, delta));
  };
  return (
    <View style={[styles.container, style]}>
      <TouchableOpacity
        style={[
          styles.button,
          {
            borderColor: theme.colors.border,
            backgroundColor: theme.colors.cardBackground,
          },
        ]}
        onPress={() => handleChangeMonth(-1)}
      >
        <AppIcon name="back" size={16} />
      </TouchableOpacity>
      <TouchableOpacity onPress={openPicker}>
        <AppText variant="body" weight="semibold" style={[styles.label, { color: theme.colors.textPrimary }]}>
          {label}
        </AppText>
      </TouchableOpacity>
      <TouchableOpacity
        style={[
          styles.button,
          {
            borderColor: theme.colors.border,
            backgroundColor: theme.colors.cardBackground,
          },
          disableFuture && isAtCurrentMonth && styles.buttonDisabled,
        ]}
        onPress={() => handleChangeMonth(1)}
        disabled={disableFuture && isAtCurrentMonth}
      >
        <AppIcon name="forward" size={16} />
      </TouchableOpacity>
      <AppModal visible={isPickerVisible} onRequestClose={closePicker} variant="bottom" animationType="slide">
        <View style={styles.modalContent}>
          <AppText variant="subtitle" style={styles.modalTitle}>
            Select month
          </AppText>
          <View style={styles.yearRow}>
            <TouchableOpacity style={styles.yearButton} onPress={() => setTempYear((value) => value - 1)}>
              <AppText style={styles.yearButtonText}>{"<"}</AppText>
            </TouchableOpacity>
            <AppText variant="body" style={styles.yearLabel}>
              {tempYear}
            </AppText>
            <TouchableOpacity
              style={[
                styles.yearButton,
                disableFuture && tempYear >= currentYear && styles.buttonDisabled,
              ]}
              onPress={() => setTempYear((value) => value + 1)}
              disabled={disableFuture && tempYear >= currentYear}
            >
              <AppText style={styles.yearButtonText}>{">"}</AppText>
            </TouchableOpacity>
          </View>
          <View style={styles.monthGrid}>
            {monthNames.map((name, index) => {
              const monthNumber = index + 1;
              const isSelected = monthNumber === tempMonth;
              const isDisabled = isFutureCandidate(tempYear, monthNumber);
              return (
                <TouchableOpacity
                  key={name}
                  style={[
                    styles.monthChip,
                    {
                      borderColor: theme.colors.border,
                      backgroundColor: theme.colors.surface,
                    },
                    isSelected && styles.monthChipSelected,
                    isSelected && {
                      borderColor: theme.colors.primary,
                      backgroundColor: `${theme.colors.primary}10`,
                    },
                    isDisabled && styles.buttonDisabled,
                  ]}
                  onPress={() => setTempMonth(monthNumber)}
                  disabled={isDisabled}
                >
                  <AppText
                    variant="body"
                    style={[
                      styles.monthChipText,
                      { color: theme.colors.textPrimary },
                      isSelected && styles.monthChipTextSelected,
                      isSelected && { color: theme.colors.primary },
                    ]}
                  >
                    {name}
                  </AppText>
                </TouchableOpacity>
              );
            })}
          </View>
          <View style={styles.modalButtons}>
            <TouchableOpacity style={styles.cancelButton} onPress={closePicker}>
              <AppText variant="body" style={[styles.cancelButtonText, { color: theme.colors.textSecondary }]}>
                Cancel
              </AppText>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.applyButton, { backgroundColor: theme.colors.primary }]}
              onPress={applyPickerSelection}
            >
              <AppText variant="body" style={styles.applyButtonText}>
                Apply
              </AppText>
            </TouchableOpacity>
          </View>
        </View>
      </AppModal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
    gap: 12,
  },
  label: {
    fontWeight: "600",
    minWidth: 84,
    textAlign: "center",
  },
  button: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonDisabled: {
    opacity: 0.45,
  },
  modalContent: {
    maxHeight: "80%",
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 16,
  },
  modalTitle: {
    marginBottom: 12,
    fontWeight: "600",
  },
  yearRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    gap: 16,
  },
  yearButton: {
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  yearButtonText: {
    fontSize: 16,
  },
  yearLabel: {
    fontSize: 16,
    fontWeight: "600",
  },
  monthGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  monthChip: {
    width: "30%",
    paddingVertical: 8,
    marginBottom: 8,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  monthChipSelected: {},
  monthChipText: {},
  monthChipTextSelected: {
    fontWeight: "600",
  },
  modalButtons: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
  },
  cancelButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  cancelButtonText: {},
  applyButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  applyButtonText: {
    color: "#ffffff",
    fontWeight: "600",
  },
});
