import React from "react";
import { NavigationContainer, NavigatorScreenParams } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createStackNavigator } from "@react-navigation/stack";
import { AppIcon } from "@/components/ui/AppIcon";
import { HomeScreen } from "@/screens/Home/HomeScreen";
import { AttendanceScreen } from "@/screens/Attendance/AttendanceScreen";
import { WorkersListScreen } from "@/screens/Workers/WorkersListScreen";
import { WorkerDetailScreen } from "@/screens/Workers/WorkerDetailScreen";
import { SitesListScreen } from "@/screens/Sites/SitesListScreen";
import { SiteDetailScreen } from "@/screens/Sites/SiteDetailScreen";
import { MoreHomeScreen } from "@/screens/More/MoreHomeScreen";
import { InsightsScreen } from "@/screens/Insights/InsightsScreen";
import { SettingsScreen } from "@/screens/Settings/SettingsScreen";
import { AboutScreen } from "@/screens/Settings/AboutScreen";
import { ExportScreen } from "@/screens/More/ExportScreen";
import { ImportWorkersFromContactsScreen } from "@/screens/More/ImportWorkersFromContactsScreen";
import { SiteTypesScreen } from "@/screens/More/SiteTypesScreen";
import { useAppTheme } from "@/theme/ThemeProvider";
import {
  MORE_STACK_ROUTES,
  ROOT_TAB_ROUTES,
  SITE_STACK_ROUTES,
  WORKER_STACK_ROUTES,
} from "@/constants/routes";

type WorkersStackParamList = {
  WorkersList: undefined;
  WorkerDetail: { workerId: string };
};

type SitesStackParamList = {
  SitesList: undefined;
  SiteDetail: { siteId: string };
};

type MoreStackParamList = {
  MoreHome: undefined;
  Insights: undefined;
  Settings: undefined;
  Export: undefined;
  About: undefined;
  SiteTypes: undefined;
  ImportWorkersFromContacts: undefined;
};

export type RootTabParamList = {
  Home: undefined;
  Attendance: undefined;
  WorkersStack: NavigatorScreenParams<WorkersStackParamList> | undefined;
  SitesStack: NavigatorScreenParams<SitesStackParamList> | undefined;
  MoreStack: NavigatorScreenParams<MoreStackParamList> | undefined;
};

const WorkersStack = createStackNavigator<WorkersStackParamList>();
const SitesStack = createStackNavigator<SitesStackParamList>();
const MoreStack = createStackNavigator<MoreStackParamList>();
const Tab = createBottomTabNavigator<RootTabParamList>();

const WorkersStackNavigator = () => (
  <WorkersStack.Navigator screenOptions={{ headerShown: false }}>
    <WorkersStack.Screen name={WORKER_STACK_ROUTES.list} component={WorkersListScreen} />
    <WorkersStack.Screen name={WORKER_STACK_ROUTES.detail} component={WorkerDetailScreen} />
  </WorkersStack.Navigator>
);

const SitesStackNavigator = () => (
  <SitesStack.Navigator screenOptions={{ headerShown: false }}>
    <SitesStack.Screen name={SITE_STACK_ROUTES.list} component={SitesListScreen} />
    <SitesStack.Screen name={SITE_STACK_ROUTES.detail} component={SiteDetailScreen} />
  </SitesStack.Navigator>
);

const MoreStackNavigator = () => (
  <MoreStack.Navigator screenOptions={{ headerShown: false }}>
    <MoreStack.Screen name={MORE_STACK_ROUTES.home} component={MoreHomeScreen} />
    <MoreStack.Screen name={MORE_STACK_ROUTES.insights} component={InsightsScreen} />
    <MoreStack.Screen name={MORE_STACK_ROUTES.settings} component={SettingsScreen} />
    <MoreStack.Screen name={MORE_STACK_ROUTES.about} component={AboutScreen} />
    <MoreStack.Screen name={MORE_STACK_ROUTES.export} component={ExportScreen} />
    <MoreStack.Screen name={MORE_STACK_ROUTES.siteTypes} component={SiteTypesScreen} />
    <MoreStack.Screen
      name={MORE_STACK_ROUTES.importWorkersFromContacts}
      component={ImportWorkersFromContactsScreen}
    />
  </MoreStack.Navigator>
);

export const RootNavigator: React.FC = () => {
  const { theme } = useAppTheme();

  return (
    <NavigationContainer>
      <Tab.Navigator
        initialRouteName={ROOT_TAB_ROUTES.home}
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarShowLabel: true,
          tabBarStyle: {
            borderTopLeftRadius: 16,
            borderTopRightRadius: 16,
            height: 60,
            position: "absolute",
          },
          tabBarIcon: ({ focused }) => {
            if (route.name === ROOT_TAB_ROUTES.home) {
              return (
                <AppIcon
                  name="home"
                  color={
                    focused ? theme.colors.primary : theme.colors.textSecondary
                  }
                />
              );
            }
            if (route.name === ROOT_TAB_ROUTES.attendance) {
              return (
                <AppIcon
                  name="attendance"
                  color={
                    focused ? theme.colors.primary : theme.colors.textSecondary
                  }
                />
              );
            }
            if (route.name === ROOT_TAB_ROUTES.workersStack) {
              return (
                <AppIcon
                  name="workers"
                  color={
                    focused ? theme.colors.primary : theme.colors.textSecondary
                  }
                />
              );
            }
            if (route.name === ROOT_TAB_ROUTES.sitesStack) {
              return (
                <AppIcon
                  name="sites"
                  color={
                    focused ? theme.colors.primary : theme.colors.textSecondary
                  }
                />
              );
            }
            return (
              <AppIcon
                name="more"
                color={
                  focused ? theme.colors.primary : theme.colors.textSecondary
                }
              />
            );
          },
          tabBarActiveTintColor: theme.colors.primary,
          tabBarInactiveTintColor: theme.colors.textSecondary,
          tabBarLabelStyle: { fontSize: 10 },
        })}
      >
        <Tab.Screen
          name={ROOT_TAB_ROUTES.home}
          component={HomeScreen}
          options={{ title: "Home" }}
        />
        <Tab.Screen
          name={ROOT_TAB_ROUTES.attendance}
          component={AttendanceScreen}
          options={{ title: "Attendance" }}
        />
        <Tab.Screen
          name={ROOT_TAB_ROUTES.workersStack}
          component={WorkersStackNavigator}
          options={{ title: "Workers" }}
        />
        <Tab.Screen
          name={ROOT_TAB_ROUTES.sitesStack}
          component={SitesStackNavigator}
          options={{ title: "Sites" }}
        />
        <Tab.Screen
          name={ROOT_TAB_ROUTES.moreStack}
          component={MoreStackNavigator}
          options={{ title: "More" }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
};
