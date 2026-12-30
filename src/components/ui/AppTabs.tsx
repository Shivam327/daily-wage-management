import React from "react";
import { View, TouchableOpacity, StyleSheet } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/ThemeProvider";

export type AppTabKey = string;

interface AppTabsProps {
  value: AppTabKey;
  tabs: { key: AppTabKey; label: string }[];
  onChange: (key: AppTabKey) => void;
  compact?: boolean; // smaller margins/padding for inside cards
}

export const AppTabs: React.FC<AppTabsProps> = ({
  value,
  tabs,
  onChange,
  compact = false,
}) => {
  const { theme } = useAppTheme();

  return (
    <View
      style={[
        styles.container,
        compact && styles.containerCompact,
        { borderBottomColor: theme.colors.border },
      ]}
    >
      {tabs.map((tab) => {
        const selected = tab.key === value;
        return (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tab, compact && styles.tabCompact]}
            onPress={() => onChange(tab.key)}
          >
            <AppText
              variant="body"
              style={{
                color: selected
                  ? theme.colors.textPrimary
                  : theme.colors.textSecondary,
                fontWeight: selected ? "600" : "400",
              }}
            >
              {tab.label}
            </AppText>
            {selected && (
              <View
                style={[
                  styles.indicator,
                  { backgroundColor: theme.colors.primary },
                ]}
              />
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    borderBottomWidth: StyleSheet.hairlineWidth,
    marginTop: 16,
    marginBottom: 8,
  },
  containerCompact: {
    marginTop: 8,
    marginBottom: 4,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 8,
  },
  tabCompact: {
    paddingVertical: 6,
  },
  indicator: {
    marginTop: 4,
    height: 2,
    width: "40%",
    borderRadius: 999,
  },
});
