import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { getFocusedRouteNameFromRoute } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppIcon, type AppIconName } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { ROOT_TAB_ROUTES, SITE_STACK_ROUTES } from "@/constants/routes";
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
  // Full-screen bill flows have their own action bar, so the tab bar steps aside.
  const focusedName = getFocusedRouteNameFromRoute(state.routes[state.index]);
  if (focusedName === SITE_STACK_ROUTES.billDetail || focusedName === SITE_STACK_ROUTES.billEditor) return null;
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
        const color = focused ? theme.tones.primary.fg : theme.colors.textSecondary;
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
            <View
              style={[
                styles.pill,
                { borderRadius: theme.radius.pill, backgroundColor: focused ? theme.tones.primary.bg : "transparent" },
              ]}
            >
              <AppIcon name={iconByRoute[route.name] ?? "more"} size={24} color={color} />
            </View>
            <AppText
              variant="caption"
              weight={focused ? "semibold" : "regular"}
              style={{ color, marginTop: 2 }}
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
  pill: { width: 56, height: 30, alignItems: "center", justifyContent: "center" },
  tab: { flex: 1, minHeight: 44, alignItems: "center", justifyContent: "center" },
});
