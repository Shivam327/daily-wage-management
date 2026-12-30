import {
  AppCard,
  AppContentContainer,
  AppHeader,
  AppIcon,
  AppScreen,
  AppText,
} from "@/components";
import { useAppTheme } from "@/theme";
import { StackScreenProps } from "@react-navigation/stack";
import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";

type MoreStackParamList = {
  MoreHome: undefined;
  Insights: undefined;
  Settings: undefined;
  Export: undefined;
  About: undefined;
  SiteTypes: undefined;
  ImportWorkersFromContacts: undefined;
};

type Props = StackScreenProps<MoreStackParamList, "MoreHome">;

export const MoreHomeScreen: React.FC<Props> = ({ navigation }) => {
  const { theme } = useAppTheme();

  return (
    <AppScreen>
      <AppContentContainer>
        <AppHeader title="More" />
        <View style={styles.cardsContainer}>
          <TouchableOpacity
            onPress={() => navigation.navigate("Insights")}
            style={styles.cardWrapper}
          >
            <AppCard style={styles.card}>
              <View style={styles.cardContent}>
                <AppIcon
                  name="insights"
                  size={32}
                  color={theme.colors.primary}
                />
                <AppText variant="subtitle" style={styles.cardTitle}>
                  Insights
                </AppText>
                <AppText variant="caption" style={styles.cardSubtitle}>
                  View analytics and reports
                </AppText>
              </View>
            </AppCard>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => navigation.navigate("Settings")}
            style={styles.cardWrapper}
          >
            <AppCard style={styles.card}>
              <View style={styles.cardContent}>
                <AppIcon
                  name="settings"
                  size={32}
                  color={theme.colors.primary}
                />
                <AppText variant="subtitle" style={styles.cardTitle}>
                  Settings
                </AppText>
                <AppText variant="caption" style={styles.cardSubtitle}>
                  Manage preferences and data
                </AppText>
              </View>
            </AppCard>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => navigation.navigate("Export")}
            style={styles.cardWrapper}
          >
            <AppCard style={styles.card}>
              <View style={styles.cardContent}>
                <AppIcon name="export" size={32} color={theme.colors.primary} />
                <AppText variant="subtitle" style={styles.cardTitle}>
                  Export data
                </AppText>
                <AppText variant="caption" style={styles.cardSubtitle}>
                  CSV exports for sites, workers, and finances
                </AppText>
              </View>
            </AppCard>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => navigation.navigate("SiteTypes")}
            style={styles.cardWrapper}
          >
            <AppCard style={styles.card}>
              <View style={styles.cardContent}>
                <AppIcon name="list" size={32} color={theme.colors.primary} />
                <AppText variant="subtitle" style={styles.cardTitle}>
                  Site types
                </AppText>
                <AppText variant="caption" style={styles.cardSubtitle}>
                  Manage site type master list
                </AppText>
              </View>
            </AppCard>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => navigation.navigate("ImportWorkersFromContacts")}
            style={styles.cardWrapper}
          >
            <AppCard style={styles.card}>
              <View style={styles.cardContent}>
                <AppIcon name="import" size={32} color={theme.colors.primary} />
                <AppText variant="subtitle" style={styles.cardTitle}>
                  Import workers
                </AppText>
                <AppText variant="caption" style={styles.cardSubtitle}>
                  Import workers directly from phone contacts
                </AppText>
              </View>
            </AppCard>
          </TouchableOpacity>
        </View>
      </AppContentContainer>
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  cardsContainer: {
    marginTop: 24,
  },
  cardWrapper: {
    marginBottom: 16,
  },
  card: {
    padding: 20,
  },
  cardContent: {
    alignItems: "center",
  },
  cardTitle: {
    marginTop: 12,
    marginBottom: 4,
  },
  cardSubtitle: {
    textAlign: "center",
  },
});
