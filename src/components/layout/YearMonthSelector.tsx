import React, { useState } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { AppModal } from "@/components/overlay/AppModal";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/ThemeProvider";
import { formatMonthLabel } from "@/utils/date";

type Props = {
  label?: string;
  month: string; // YYYY-MM
  onChange: (month: string) => void;
};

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
];

export const YearMonthSelector: React.FC<Props> = ({
  label,
  month,
  onChange,
}) => {
  const { theme } = useAppTheme();
  const [modalVisible, setModalVisible] = useState(false);

  const [tempYear, setTempYear] = useState<number>(
    Number(month.slice(0, 4)) || new Date().getFullYear()
  );
  const [tempMonth, setTempMonth] = useState<number>(
    Number(month.slice(5, 7)) || new Date().getMonth() + 1
  );

  const openModal = () => {
    const year = Number(month.slice(0, 4)) || new Date().getFullYear();
    const m = Number(month.slice(5, 7)) || new Date().getMonth() + 1;
    setTempYear(year);
    setTempMonth(m);
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
  };

  const applySelection = () => {
    const mm = String(tempMonth).padStart(2, "0");
    const value = `${tempYear}-${mm}`;
    onChange(value);
    setModalVisible(false);
  };

  return (
    <>
      {label && <AppText style={[styles.label, { color: theme.colors.textSecondary }]}>{label}</AppText>}
      <TouchableOpacity
        style={[
          styles.selectBox,
          {
            borderColor: theme.colors.border,
            backgroundColor: theme.colors.background,
          },
        ]}
        onPress={openModal}
      >
        <AppText variant="body" style={[styles.selectText, { color: theme.colors.textPrimary }]}>
          {formatMonthLabel(month)}
        </AppText>
      </TouchableOpacity>

      <AppModal
        visible={modalVisible}
        onRequestClose={closeModal}
        variant="bottom"
        animationType="slide"
      >
        <View style={styles.modalContent}>
          <AppText variant="subtitle" style={styles.modalTitle}>
            Select month
          </AppText>

          <View style={styles.yearRow}>
            <TouchableOpacity
              style={styles.yearButton}
              onPress={() => setTempYear((y) => y - 1)}
            >
              <AppText style={styles.yearButtonText}>{"<"}</AppText>
            </TouchableOpacity>
            <AppText variant="body" style={styles.yearLabel}>
              {tempYear}
            </AppText>
            <TouchableOpacity
              style={styles.yearButton}
              onPress={() => setTempYear((y) => y + 1)}
            >
              <AppText style={styles.yearButtonText}>{">"}</AppText>
            </TouchableOpacity>
          </View>

          <View style={styles.monthGrid}>
            {monthNames.map((name, index) => {
              const m = index + 1;
              const selected = m === tempMonth;
              return (
                <TouchableOpacity
                  key={name}
                  style={[
                    styles.monthChip,
                    {
                      borderColor: theme.colors.border,
                      backgroundColor: theme.colors.surface,
                    },
                    selected && styles.monthChipSelected,
                    selected && {
                      borderColor: theme.colors.primary,
                      backgroundColor: `${theme.colors.primary}10`,
                    },
                  ]}
                  onPress={() => setTempMonth(m)}
                >
                  <AppText
                    variant="body"
                    style={[
                      styles.monthChipText,
                      { color: theme.colors.textPrimary },
                      selected && styles.monthChipTextSelected,
                      selected && { color: theme.colors.primary },
                    ]}
                  >
                    {name}
                  </AppText>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.modalButtons}>
            <TouchableOpacity style={styles.cancelButton} onPress={closeModal}>
              <AppText variant="body" style={[styles.cancelButtonText, { color: theme.colors.textSecondary }]}>
                Cancel
              </AppText>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.applyButton, { backgroundColor: theme.colors.primary }]}
              onPress={applySelection}
            >
              <AppText variant="body" style={styles.applyButtonText}>
                Apply
              </AppText>
            </TouchableOpacity>
          </View>
        </View>
      </AppModal>
    </>
  );
};

const styles = StyleSheet.create({
  label: {
    marginTop: 12,
    marginBottom: 4,
    fontSize: 12,
  },
  selectBox: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 8,
    minHeight: 44,
    justifyContent: "center",
  },
  selectText: {},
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
  monthChipTextSelected: { fontWeight: "600" },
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
