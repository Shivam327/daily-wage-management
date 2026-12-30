import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppIcon, type AppIconName } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { ROOT_TAB_ROUTES } from "@/constants/routes";
import { useAppTheme } from "@/theme/ThemeProvider";
import { TAB_BAR_HEIGHT } from "@/theme/layout";

const iconByRoute: Record<string, AppIconName> = {
  [ROOT_TAB_ROUTES.home]: "home",
  [ROOT_TAB_ROUTES.attendance]: "attendance",
  [ROOT_TAB_ROUTES.workersStack]: "workers",
  [ROOT_TAB_ROUTES.sitesStack]: "sites",
  [ROOT_TAB_ROUTES.moreStack]: "more",
};

export const AppTabBar: React.FC<BottomTabBarProps> = ({ state, descriptors, navigation }) => {
  const { theme } = useAppTheme();
  const { bottom } = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.bar,
        theme.elevation.sm,
        {
          backgroundColor: theme.colors.surface1,
          borderTopColor: theme.colors.border,
          paddingBottom: bottom,
          minHeight: TAB_BAR_HEIGHT + bottom,
        },
      ]}
    >
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const label = options.title ?? route.name;
        const focused = state.index === index;
        const color = focused ? theme.colors.primary : theme.colors.textSecondary;
        const onPress = () => {
          const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) navigation.navigate(route.name, route.params);
        };
        return (
          <Pressable
            key={route.key}
            onPress={onPress}
            onLongPress={() => navigation.emit({ type: "tabLongPress", target: route.key })}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected: focused }}
            style={styles.tab}
          >
            <AppIcon name={iconByRoute[route.name] ?? "more"} size={24} color={color} />
            <AppText
              variant="caption"
              weight={focused ? "semibold" : "regular"}
              style={{ color, marginTop: theme.spacing.xs }}
              numberOfLines={1}
            >
              {label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: { flexDirection: "row", borderTopWidth: StyleSheet.hairlineWidth },
  tab: { flex: 1, minHeight: 44, alignItems: "center", justifyContent: "center" },
});
