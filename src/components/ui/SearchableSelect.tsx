import React, { useState } from "react";
import { FlatList, StyleSheet, TextInput, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AppModal } from "@/components/overlay/AppModal";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/ThemeProvider";

type Option = {
  id: string;
  label: string;
  subtitle?: string;
};

type Props = {
  label: string;
  placeholder?: string;
  value: string;
  options: Option[];
  onSelect: (id: string) => void;
  searchPlaceholder?: string;
  disabled?: boolean;
};

export const SearchableSelect: React.FC<Props> = ({
  label,
  placeholder = "Select...",
  value,
  options,
  onSelect,
  searchPlaceholder = "Search...",
  disabled = false,
}) => {
  const { theme } = useAppTheme();
  const [modalVisible, setModalVisible] = useState<boolean>(false);
  const [search, setSearch] = useState<string>("");
  const selectedOption = options.find((option) => option.id === value);
  const filteredOptions = options.filter((option) => {
    const searchTerm = search.trim().toLowerCase();
    if (!searchTerm) {
      return true;
    }
    return (
      option.label.toLowerCase().includes(searchTerm) ||
      (option.subtitle ?? "").toLowerCase().includes(searchTerm)
    );
  });
  const closeModal = (): void => {
    setModalVisible(false);
    setSearch("");
  };
  const handleSelect = (id: string): void => {
    onSelect(id);
    closeModal();
  };
  return (
    <>
      <AppText style={[styles.label, { color: theme.colors.textSecondary }]}>{label}</AppText>
      <TouchableOpacity
        onPress={() => !disabled && setModalVisible(true)}
        disabled={disabled}
        style={[
          styles.selectBox,
          disabled && styles.selectBoxDisabled,
          { borderColor: theme.colors.border, backgroundColor: theme.colors.background },
        ]}
      >
        <AppText
          variant="body"
          style={{
            flex: 1,
            color: selectedOption ? theme.colors.textPrimary : theme.colors.textSecondary,
          }}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </AppText>
        <Ionicons name="chevron-down" size={20} color={theme.colors.textSecondary} />
      </TouchableOpacity>
      <AppModal visible={modalVisible} onRequestClose={closeModal} variant="bottom" animationType="slide">
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <AppText variant="subtitle" style={styles.modalTitle}>
              {label}
            </AppText>
            <TouchableOpacity onPress={closeModal} style={styles.closeButton}>
              <Ionicons name="close" size={22} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <TextInput
            style={[
              styles.searchInput,
              {
                borderColor: theme.colors.border,
                color: theme.colors.textPrimary,
                backgroundColor: theme.colors.background,
              },
            ]}
            placeholder={searchPlaceholder}
            placeholderTextColor={theme.colors.textSecondary}
            value={search}
            onChangeText={setSearch}
            autoFocus
          />
          <FlatList
            data={filteredOptions}
            keyExtractor={(item) => item.id}
            style={styles.list}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => {
              const isSelected = value === item.id;
              return (
                <TouchableOpacity
                  onPress={() => handleSelect(item.id)}
                  style={[
                    styles.listItem,
                    {
                      borderBottomColor: theme.colors.border,
                      backgroundColor: isSelected ? `${theme.colors.primary}10` : "transparent",
                    },
                  ]}
                >
                  <View style={styles.listItemContent}>
                    <AppText
                      variant="body"
                      style={{
                        color: isSelected ? theme.colors.primary : theme.colors.textPrimary,
                        fontWeight: isSelected ? "600" : "400",
                      }}
                      numberOfLines={1}
                      ellipsizeMode="tail"
                    >
                      {item.label}
                    </AppText>
                    {item.subtitle && (
                      <AppText
                        variant="caption"
                        style={{
                          marginTop: 4,
                          color: isSelected ? `${theme.colors.primary}CC` : theme.colors.textSecondary,
                        }}
                        numberOfLines={1}
                        ellipsizeMode="tail"
                      >
                        {item.subtitle}
                      </AppText>
                    )}
                  </View>
                  {isSelected && <Ionicons name="checkmark" size={20} color={theme.colors.primary} />}
                </TouchableOpacity>
              );
            }}
            ListEmptyComponent={
              <View style={styles.empty}>
                <AppText variant="caption" tone="secondary">
                  No results found
                </AppText>
              </View>
            }
          />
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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 8,
    minHeight: 44,
  },
  selectBoxDisabled: {
    opacity: 0.5,
  },
  modalContent: {
    maxHeight: "80%",
    minHeight: "50%",
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 16,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  modalTitle: {
    marginBottom: 8,
    fontWeight: "600",
  },
  closeButton: {
    padding: 4,
  },
  searchInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 12,
  },
  list: {
    maxHeight: 400,
  },
  listContent: {
    paddingBottom: 16,
  },
  listItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
  },
  listItemContent: {
    flex: 1,
  },
  empty: {
    padding: 16,
    alignItems: "center",
  },
});
