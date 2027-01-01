import React from "react";
import * as Linking from "expo-linking";
import { NavigationContainer, NavigatorScreenParams, type LinkingOptions } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { AppTabBar } from "@/navigation/AppTabBar";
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
import { BillDetailScreen } from "@/screens/Billing/BillDetailScreen";
import { BillEditorScreen } from "@/screens/Billing/BillEditorScreen";
import { BusinessDetailsScreen } from "@/screens/Billing/BusinessDetailsScreen";
import { AllBillsScreen } from "@/screens/Billing/AllBillsScreen";
import { AreaTemplatesScreen } from "@/screens/Billing/AreaTemplatesScreen";
import { ItemCatalogueScreen } from "@/screens/Billing/ItemCatalogueScreen";
import { SiteTypesScreen } from "@/screens/More/SiteTypesScreen";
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
  SitesList: { status?: "active" | "completed" | "on_hold" } | undefined;
  SiteDetail: { siteId: string };
  BillDetail: { billId: string };
  BillEditor: { billId: string };
};

type MoreStackParamList = {
  MoreHome: undefined;
  Insights: undefined;
  Settings: undefined;
  Export: undefined;
  About: undefined;
  SiteTypes: undefined;
  ItemCatalogue: undefined;
  BusinessDetails: undefined;
  BillTemplates: undefined;
  AllBills: undefined;
  ImportWorkersFromContacts: undefined;
};

export type RootTabParamList = {
  Home: undefined;
  Attendance: { view?: "site" | "worker"; filter?: "present" | "absent" | "all" } | undefined;
  WorkersStack: NavigatorScreenParams<WorkersStackParamList> | undefined;
  SitesStack: NavigatorScreenParams<SitesStackParamList> | undefined;
  MoreStack: NavigatorScreenParams<MoreStackParamList> | undefined;
};

const WorkersStack = createNativeStackNavigator<WorkersStackParamList>();
const SitesStack = createNativeStackNavigator<SitesStackParamList>();
const MoreStack = createNativeStackNavigator<MoreStackParamList>();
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
    <SitesStack.Screen name={SITE_STACK_ROUTES.billDetail} component={BillDetailScreen} />
    <SitesStack.Screen name={SITE_STACK_ROUTES.billEditor} component={BillEditorScreen} />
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
    <MoreStack.Screen name={MORE_STACK_ROUTES.itemCatalogue} component={ItemCatalogueScreen} />
    <MoreStack.Screen name={MORE_STACK_ROUTES.businessDetails} component={BusinessDetailsScreen} />
    <MoreStack.Screen name={MORE_STACK_ROUTES.billTemplates} component={AreaTemplatesScreen} />
    <MoreStack.Screen name={MORE_STACK_ROUTES.allBills} component={AllBillsScreen} />
    <MoreStack.Screen
      name={MORE_STACK_ROUTES.importWorkersFromContacts}
      component={ImportWorkersFromContactsScreen}
    />
  </MoreStack.Navigator>
);

// Deep links (notification taps, widget buttons): contractorflow://attendance | home | bills
const linking: LinkingOptions<RootTabParamList> = {
  prefixes: [Linking.createURL("/")],
  config: {
    screens: {
      [ROOT_TAB_ROUTES.home]: { path: "home", parse: { quickAdd: String } },
      [ROOT_TAB_ROUTES.attendance]: "attendance",
      [ROOT_TAB_ROUTES.moreStack]: { screens: { [MORE_STACK_ROUTES.allBills]: "bills" } },
    },
  },
};

export const RootNavigator: React.FC = () => {
  return (
    <NavigationContainer linking={linking}>
      <Tab.Navigator
        initialRouteName={ROOT_TAB_ROUTES.home}
        tabBar={(props) => <AppTabBar {...props} />}
        screenOptions={{ headerShown: false }}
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
