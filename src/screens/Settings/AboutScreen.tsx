import {
  AppContentContainer,
  AppScreen,
  AppCard,
  ScreenHeader,
  SectionHeader,
  AppText,
} from "@/components";
import { useAppTheme } from "@/theme";
import { Ionicons } from "@expo/vector-icons";
import { NativeStackScreenProps as StackScreenProps } from "@react-navigation/native-stack";
import React from "react";
import { StyleSheet, View } from "react-native";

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
      <ScreenHeader title="About" onBack={() => navigation.goBack()} />
      <AppContentContainer>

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
        <SectionHeader title="About" />
        <AppCard>
          <AppText variant="body" tone="secondary" style={styles.description}>
            This app helps electrical contractors manage projects, worker
            attendance, site income, site expenses, and worker payments in one
            place. Built for simplicity, accuracy, and speed.
          </AppText>
        </AppCard>

        {/* Developer Section */}
        <SectionHeader title="Developer" />
        <AppCard>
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
        </AppCard>

        {/* Version Information Section */}
        <SectionHeader title="App Info" />
        <AppCard>
          <AppText variant="body" tone="secondary" style={styles.infoRow}>
            Version: {appVersion}
          </AppText>
          <AppText variant="body" tone="secondary" style={styles.infoRow}>
            Build: {appName}
          </AppText>
          <AppText variant="caption" tone="secondary" style={styles.dataPolicy}>
            Your data stays on your device. Backup/restore available.
          </AppText>
        </AppCard>

        {/* Technologies Section */}
        <SectionHeader title="Technologies" />
        <AppCard>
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
        </AppCard>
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
