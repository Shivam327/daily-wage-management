import {
  AppContentContainer,
  AppScreen,
  ListItem,
  ScreenHeader,
} from "@/components";
import { NativeStackScreenProps as StackScreenProps } from "@react-navigation/native-stack";
import React from "react";
import { RowGroup, RowIcon } from "../Settings/RowGroup";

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

type Props = StackScreenProps<MoreStackParamList, "MoreHome">;

export const MoreHomeScreen: React.FC<Props> = ({ navigation }) => (
  <AppScreen scroll>
    <ScreenHeader title="More" />
    <AppContentContainer>
      <RowGroup title="Reports">
        <ListItem
          leading={<RowIcon name="insights" />}
          title="Insights"
          subtitle="See how your sites and workers are doing"
          chevron
          onPress={() => navigation.navigate("Insights")}
        />
        <ListItem
          leading={<RowIcon name="export" />}
          title="Export"
          subtitle="Save your records as spreadsheet files"
          chevron
          onPress={() => navigation.navigate("Export")}
        />
      </RowGroup>
      <RowGroup title="Data">
        <ListItem
          leading={<RowIcon name="import" />}
          title="Import workers"
          subtitle="Add workers from your phone contacts"
          chevron
          onPress={() => navigation.navigate("ImportWorkersFromContacts")}
        />
        <ListItem
          leading={<RowIcon name="list" />}
          title="Site types"
          subtitle="Edit the types you can pick for a site"
          chevron
          onPress={() => navigation.navigate("SiteTypes")}
        />
      </RowGroup>
      <RowGroup title="Billing">
        <ListItem
          leading={<RowIcon name="statement" />}
          title="All bills"
          subtitle="Every bill across your sites"
          chevron
          onPress={() => navigation.navigate("AllBills")}
        />
        <ListItem
          leading={<RowIcon name="list" />}
          title="Area templates"
          subtitle="Standard lists to copy into a bill area"
          chevron
          onPress={() => navigation.navigate("BillTemplates")}
        />
        <ListItem
          leading={<RowIcon name="money" />}
          title="Item catalogue"
          subtitle="Items you reuse on bills"
          chevron
          onPress={() => navigation.navigate("ItemCatalogue")}
        />
        <ListItem
          leading={<RowIcon name="statement" />}
          title="Business details"
          subtitle="Name and phone shown on bill PDFs"
          chevron
          onPress={() => navigation.navigate("BusinessDetails")}
        />
      </RowGroup>
      <RowGroup title="App">
        <ListItem
          leading={<RowIcon name="settings" />}
          title="Settings"
          subtitle="Theme, PIN lock, backup"
          chevron
          onPress={() => navigation.navigate("Settings")}
        />
      </RowGroup>
    </AppContentContainer>
  </AppScreen>
);
