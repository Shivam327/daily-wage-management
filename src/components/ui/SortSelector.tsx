import React, { useState } from "react";
import { FlatList, StyleSheet, TouchableOpacity, View } from "react-native";
import { AppModal } from "@/components/overlay/AppModal";
import { AppIcon } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/ThemeProvider";

type SortOption = {
  key: string;
  label: string;
};

type Props = {
  value: string;
  options: SortOption[];
  onChange: (key: string) => void;
  label?: string;
};

export const SortSelector: React.FC<Props> = ({ value, options, onChange, label = "Sort by" }) => {
  const { theme } = useAppTheme();
  const [modalVisible, setModalVisible] = useState<boolean>(false);
  const selectedOption = options.find((option) => option.key === value);
  const handleSelect = (key: string): void => {
    onChange(key);
    setModalVisible(false);
  };
  return (
    <>
      <TouchableOpacity
        onPress={() => setModalVisible(true)}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={[
          styles.button,
          {
            borderColor: theme.colors.border,
            backgroundColor: theme.colors.background,
          },
        ]}
        activeOpacity={0.7}
      >
        <View style={styles.buttonContent}>
          <View style={styles.icon}>
            <AppIcon name="sort" size={18} color={theme.colors.primary} />
          </View>
          <AppText variant="body" style={[styles.buttonText, { color: theme.colors.textPrimary }]}>
            {selectedOption ? selectedOption.label : label}
          </AppText>
        </View>
        <AppIcon name="forward" size={18} color={theme.colors.textSecondary} />
      </TouchableOpacity>
      <AppModal
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
        variant="bottom"
        animationType="slide"
      >
        <View style={[styles.modalContent, { backgroundColor: theme.colors.background }]}>
          <View style={styles.handleBar}>
            <View style={[styles.handle, { backgroundColor: theme.colors.border }]} />
          </View>
          <View
            style={[styles.header, { borderBottomColor: theme.colors.border }]}
          >
            <AppText variant="subtitle" style={styles.modalTitle}>
              {label}
            </AppText>
            <TouchableOpacity
              onPress={() => setModalVisible(false)}
              style={styles.closeButton}
              accessibilityRole="button"
              accessibilityLabel="Close sort options"
            >
              <AppIcon name="close" size={24} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <FlatList
            data={options}
            keyExtractor={(item) => item.key}
            style={styles.list}
            renderItem={({ item }) => {
              const isSelected = item.key === value;
              return (
                <TouchableOpacity onPress={() => handleSelect(item.key)} style={styles.listItem} activeOpacity={0.7}>
                  <View style={styles.radioContainer}>
                    <View
                      style={[
                        styles.radioOuter,
                        {
                          borderColor: isSelected ? theme.colors.primary : theme.colors.border,
                          backgroundColor: theme.colors.background,
                        },
                      ]}
                    >
                      {isSelected && (
                        <View style={[styles.radioInner, { backgroundColor: theme.colors.primary }]} />
                      )}
                    </View>
                  </View>
                  <AppText
                    variant="body"
                    style={[
                      styles.listItemText,
                      { color: isSelected ? theme.colors.primary : theme.colors.textPrimary },
                    ]}
                  >
                    {item.label}
                  </AppText>
                </TouchableOpacity>
              );
            }}
            ItemSeparatorComponent={() => <View style={[styles.separator, { backgroundColor: theme.colors.border }]} />}
          />
        </View>
      </AppModal>
    </>
  );
};

const styles = StyleSheet.create({
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 8,
    minHeight: 44,
  },
  buttonContent: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  icon: {
    marginRight: 8,
  },
  buttonText: {
    fontWeight: "500",
  },
  modalContent: {
    paddingBottom: 24,
    maxHeight: "80%",
  },
  handleBar: {
    alignItems: "center",
    paddingTop: 8,
    paddingBottom: 4,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontWeight: "600",
  },
  closeButton: {
    padding: 4,
  },
  list: {
    maxHeight: 400,
  },
  listItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    minHeight: 56,
  },
  radioContainer: {
    marginRight: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  listItemText: {
    fontSize: 14,
    flex: 1,
  },
  separator: {
    height: 1,
    marginLeft: 16,
  },
});
