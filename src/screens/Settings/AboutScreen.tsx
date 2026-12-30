import {
  AppContentContainer,
  AppHeader,
  AppScreen,
  AppSectionCard,
  AppText,
} from "@/components";
import { useAppTheme } from "@/theme";
import { Ionicons } from "@expo/vector-icons";
import { StackScreenProps } from "@react-navigation/stack";
import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";

type MoreStackParamList = {
  MoreHome: undefined;
  Insights: undefined;
  Settings: undefined;
  Export: undefined;
  About: undefined;
};

type Props = StackScreenProps<MoreStackParamList, "About">;

export const AboutScreen: React.FC<Props> = ({ navigation }) => {
  const { theme } = useAppTheme();
  // Version and name from app.json
  const appVersion = "1.0.0";
  const appName = "Contractor Flow";

  return (
    <AppScreen scroll>
      <AppContentContainer>
        <AppHeader
          title="About"
          leftElement={
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Ionicons
                name="chevron-back"
                size={22}
                color={theme.colors.textPrimary}
              />
            </TouchableOpacity>
          }
        />

        {/* Top Header Section */}
        <View style={styles.headerSection}>
          <View
            style={[
              styles.logoContainer,
              { backgroundColor: theme.colors.surface },
            ]}
          >
            <Ionicons name="business" size={48} color={theme.colors.primary} />
          </View>
          <AppText
            variant="title"
            tone="primary"
            weight="semibold"
            style={styles.appName}
          >
            Contractor Flow
          </AppText>
          <AppText variant="body" tone="secondary" style={styles.tagline}>
            Track sites, workers, attendance, and finances effortlessly.
          </AppText>
        </View>

        {/* About Section */}
        <AppSectionCard title="About">
          <AppText variant="body" tone="secondary" style={styles.description}>
            This app helps electrical contractors manage projects, worker
            attendance, site income, site expenses, and worker payments in one
            place. Built for simplicity, accuracy, and speed.
          </AppText>
        </AppSectionCard>

        {/* Developer Section */}
        <AppSectionCard title="Developer">
          <AppText
            variant="body"
            tone="primary"
            weight="semibold"
            style={styles.developerName}
          >
            Developed by Shivam Thaker
          </AppText>
          <AppText
            variant="caption"
            tone="secondary"
            style={styles.developerRole}
          >
            Software Developer
          </AppText>
          <AppText variant="caption" tone="secondary" style={styles.techNote}>
            Built with React Native + Expo
          </AppText>
        </AppSectionCard>

        {/* Version Information Section */}
        <AppSectionCard title="App Info">
          <AppText variant="body" tone="secondary" style={styles.infoRow}>
            Version: {appVersion}
          </AppText>
          <AppText variant="body" tone="secondary" style={styles.infoRow}>
            Build: {appName}
          </AppText>
          <AppText variant="caption" tone="secondary" style={styles.dataPolicy}>
            Your data stays on your device. Backup/restore available.
          </AppText>
        </AppSectionCard>

        {/* Technologies Section */}
        <AppSectionCard title="Technologies">
          <View style={styles.techList}>
            <AppText variant="body" tone="secondary" style={styles.techItem}>
              • React Native + Expo
            </AppText>
            <AppText variant="body" tone="secondary" style={styles.techItem}>
              • TypeScript
            </AppText>
            <AppText variant="body" tone="secondary" style={styles.techItem}>
              • SQLite
            </AppText>
            <AppText variant="body" tone="secondary" style={styles.techItem}>
              • React Navigation
            </AppText>
            <AppText variant="body" tone="secondary" style={styles.techItem}>
              • Zustand
            </AppText>
          </View>
        </AppSectionCard>
      </AppContentContainer>
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  headerSection: {
    alignItems: "center",
    marginTop: 16,
    marginBottom: 12,
  },
  logoContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  appName: {
    marginBottom: 4,
    textAlign: "center",
  },
  tagline: {
    textAlign: "center",
    paddingHorizontal: 16,
  },
  description: {
    lineHeight: 22,
  },
  developerName: {
    marginBottom: 4,
  },
  developerRole: {
    marginBottom: 4,
  },
  techNote: {
    marginTop: 8,
  },
  infoRow: {
    marginBottom: 8,
  },
  dataPolicy: {
    marginTop: 12,
    fontStyle: "italic",
  },
  techList: {
    gap: 4,
  },
  techItem: {
    marginBottom: 4,
  },
});
