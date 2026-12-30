import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { AppIcon } from "@/components/ui/AppIcon";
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
  label?: string | null; // null hides the heading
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
      {label ? (
        <AppText variant="caption" tone="secondary">
          {label}
        </AppText>
      ) : null}
      <View
        style={[
          styles.list,
          {
            borderColor: theme.colors.border,
            borderRadius: theme.radius.md,
            marginTop: label ? theme.spacing.sm : 0,
          },
        ]}
      >
        {options.map((item, index) => {
          const selected = item.key === value;
          return (
            <Pressable
              key={item.key}
              onPress={() => onChange(item.key)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={item.label}
              style={({ pressed }) => [
                styles.item,
                {
                  paddingHorizontal: theme.spacing.lg,
                  columnGap: theme.spacing.md,
                  backgroundColor: pressed
                    ? theme.colors.surface2
                    : selected
                      ? theme.tones.primary.bg
                      : "transparent",
                  borderBottomWidth:
                    index < options.length - 1 ? StyleSheet.hairlineWidth : 0,
                  borderBottomColor: theme.colors.border,
                },
              ]}
            >
              <AppText
                variant="body"
                weight={selected ? "semibold" : "regular"}
                numberOfLines={1}
                style={styles.label}
              >
                {item.label}
              </AppText>
              <View style={styles.check}>
                {selected ? (
                  <AppIcon
                    name="check"
                    size={20}
                    color={theme.colors.primary}
                  />
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  list: { borderWidth: 1, overflow: "hidden" },
  item: { minHeight: 56, flexDirection: "row", alignItems: "center" },
  label: { flex: 1 },
  check: { width: 20, height: 20 },
});
