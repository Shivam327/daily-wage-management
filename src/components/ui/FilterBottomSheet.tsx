import React from "react";
import { StyleSheet, View } from "react-native";
import { AppModal } from "@/components/overlay/AppModal";
import { SheetScaffold } from "@/components/overlay/SheetScaffold";
import { useAppTheme } from "@/theme/ThemeProvider";

type FilterBottomSheetProps = {
  visible: boolean;
  onClose: () => void;
  title?: string;
  onReset: () => void;
  hasActiveFilters: boolean;
  children: React.ReactNode;
};

// Sections are separated by a divider; the sticky "Apply" button just closes the sheet
// (filters apply live as they are picked).
export const FilterBottomSheet: React.FC<FilterBottomSheetProps> = ({
  visible,
  onClose,
  title = "Filters",
  onReset,
  hasActiveFilters,
  children,
}) => {
  const { theme } = useAppTheme();
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <AppModal visible={visible} onRequestClose={onClose} variant="bottom" animationType="slide">
      <SheetScaffold
        title={title}
        onClose={onClose}
        onReset={hasActiveFilters ? onReset : undefined}
        primaryLabel="Apply"
        onPrimaryPress={onClose}
      >
        {items.map((item, i) => (
          <View key={`filter-section-${i}`}>
            {item}
            {i < items.length - 1 ? (
              <View
                style={[
                  styles.divider,
                  { backgroundColor: theme.colors.border, marginVertical: theme.spacing.lg },
                ]}
              />
            ) : null}
          </View>
        ))}
      </SheetScaffold>
    </AppModal>
  );
};

const styles = StyleSheet.create({
  divider: { height: StyleSheet.hairlineWidth },
});
