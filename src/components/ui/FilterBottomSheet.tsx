import React from "react";
import { ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { AppModal } from "@/components/overlay/AppModal";
import { AppIcon } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/ThemeProvider";

type FilterBottomSheetProps = {
  visible: boolean;
  onClose: () => void;
  title?: string;
  onReset: () => void;
  hasActiveFilters: boolean;
  children: React.ReactNode;
};

export const FilterBottomSheet: React.FC<FilterBottomSheetProps> = ({
  visible,
  onClose,
  title = "Filters",
  onReset,
  hasActiveFilters,
  children,
}) => {
  const { theme } = useAppTheme();
  const childItems: React.ReactNode[] = React.Children.toArray(children).filter(
    Boolean,
  );
  return (
    <AppModal
      visible={visible}
      onRequestClose={onClose}
      variant="bottom"
      animationType="slide"
    >
      <View style={[styles.content, { backgroundColor: theme.colors.background }]}>
        <View style={[styles.header, { borderBottomColor: theme.colors.border }]}>
          <AppText variant="subtitle" style={styles.title}>
            {title}
          </AppText>
          <View style={styles.headerActions}>
            {hasActiveFilters && (
              <TouchableOpacity
                onPress={onReset}
                accessibilityRole="button"
                accessibilityLabel="Reset filters"
                style={styles.resetButton}
              >
                <AppText variant="caption" style={{ color: theme.colors.primary }}>
                  Reset
                </AppText>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close filters"
              style={styles.closeButton}
            >
              <AppIcon name="close" size={22} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>
        </View>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {childItems.map((item: React.ReactNode, index: number) => (
            <View key={`filter-section-${index}`}>
              {item}
              {index < childItems.length - 1 && (
                <View
                  style={[
                    styles.sectionDivider,
                    { backgroundColor: theme.colors.border },
                  ]}
                />
              )}
            </View>
          ))}
        </ScrollView>
      </View>
    </AppModal>
  );
};

const styles = StyleSheet.create({
  content: {
    maxHeight: "86%",
    minHeight: 320,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  title: {
    fontWeight: "600",
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
  },
  resetButton: {
    minHeight: 36,
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  closeButton: {
    marginLeft: 4,
    minHeight: 36,
    minWidth: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    paddingTop: 12,
  },
  sectionDivider: {
    height: 1,
    marginVertical: 12,
  },
});
