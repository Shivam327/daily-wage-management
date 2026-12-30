import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/ThemeProvider";

type SortOption = {
  key: string;
  label: string;
};

type SortOptionListProps = {
  value: string;
  options: SortOption[];
  onChange: (key: string) => void;
  label?: string;
};

export const SortOptionList: React.FC<SortOptionListProps> = ({
  value,
  options,
  onChange,
  label = "Sort by",
}) => {
  const { theme } = useAppTheme();
  return (
    <View>
      <AppText variant="caption" tone="secondary">
        {label}
      </AppText>
      <View style={[styles.list, { borderColor: theme.colors.border }]}>
        {options.map((item: SortOption, index: number) => {
          const isSelected: boolean = item.key === value;
          return (
            <View key={item.key}>
              <TouchableOpacity
                onPress={() => onChange(item.key)}
                style={styles.listItem}
                activeOpacity={0.7}
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={item.label}
              >
                <View style={styles.radioContainer}>
                  <View
                    style={[
                      styles.radioOuter,
                      {
                        borderColor: isSelected
                          ? theme.colors.primary
                          : theme.colors.border,
                        backgroundColor: theme.colors.background,
                      },
                    ]}
                  >
                    {isSelected && (
                      <View
                        style={[
                          styles.radioInner,
                          { backgroundColor: theme.colors.primary },
                        ]}
                      />
                    )}
                  </View>
                </View>
                <AppText
                  variant="body"
                  style={[
                    styles.listItemText,
                    {
                      color: isSelected
                        ? theme.colors.primary
                        : theme.colors.textPrimary,
                    },
                  ]}
                >
                  {item.label}
                </AppText>
              </TouchableOpacity>
              {index < options.length - 1 && (
                <View
                  style={[styles.separator, { backgroundColor: theme.colors.border }]}
                />
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  list: {
    marginTop: 8,
    borderWidth: 1,
    borderRadius: 12,
    overflow: "hidden",
  },
  listItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 12,
    minHeight: 52,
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
    marginLeft: 44,
  },
});
