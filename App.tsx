import { StatusBar } from "expo-status-bar";
import React, { useEffect, useState } from "react";
import { AppState, Pressable, Text, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import * as SplashScreen from "expo-splash-screen";
import * as Notifications from "expo-notifications";
import * as Linking from "expo-linking";
import Constants, { ExecutionEnvironment } from "expo-constants";
import { ReminderService } from "@/services/ReminderService";
import { refreshWidget } from "@/widget/widgetTask";
import { RootNavigator } from "@/navigation/RootNavigator";
import { runMigrations } from "@/db/migrations";
import { useAppStore } from "@/store/appStore";
import { ThemeProvider, useAppTheme } from "@/theme/ThemeProvider";
import { darkTheme } from "@/theme/theme";
import { OnboardingScreen } from "@/screens/Onboarding/OnboardingScreen";
import { OwnerProfileService } from "@/services/OwnerProfileService";
import { SettingsRepository } from "@/repositories/SettingsRepository";
import { PinLockService } from "@/services/PinLockService";
import { PinLockScreen } from "@/screens/Auth/PinLockScreen";
import { toastConfig } from "@/components/feedback/AppToast";
import { ErrorBoundary } from "@/components/feedback/ErrorBoundary";

// Follows the resolved app theme (not the OS scheme), light icons on the dark theme.
const ThemedStatusBar = () => {
  const { theme } = useAppTheme();
  return <StatusBar style={theme.colors.background === darkTheme.colors.background ? "light" : "dark"} />;
};

// Show reminders as a banner even while the app is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

// Keep the splash screen visible while we fetch resources
SplashScreen.preventAutoHideAsync();

// Configure splash screen animation
// (setOptions is not available in Expo Go, where it only logs a warning.)
if (Constants.executionEnvironment !== ExecutionEnvironment.StoreClient) {
  SplashScreen.setOptions({
    duration: 800,
    fade: true,
  });
}

export default function App() {
  const [isReady, setIsReady] = useState(false);
  const [ownerName, setOwnerName] = useState<string | null>(null);
  const [pinEnabled, setPinEnabled] = useState<boolean>(false);
  const [isUnlocked, setIsUnlocked] = useState<boolean>(false);
  const [initError, setInitError] = useState<Error | null>(null);
  const loadContractingData = useAppStore((s) => s.loadContractingData);

  const prepare = async () => {
      setInitError(null);
      try {
        await runMigrations();
        const settings = await SettingsRepository.getSettings();
        if (settings) {
          setOwnerName(settings.ownerName);
        } else {
          const name = await OwnerProfileService.getOwnerName();
          setOwnerName(name);
        }
        const enabled = await PinLockService.isEnabled();
        setPinEnabled(enabled);
        await loadContractingData();
        setIsReady(true);
      } catch (error) {
        console.error("App init failed", error);
        setInitError(error instanceof Error ? error : new Error(String(error)));
      }
    };

  useEffect(() => {
    prepare();
  }, []);

  useEffect(() => {
    if (isReady) {
      // Hide splash screen once app is ready
      SplashScreen.hideAsync();
    }
  }, [isReady]);

  // Reminders: rebuild the schedule on start, and open the right screen when one is tapped.
  // A tap that cold-starts the app behind the PIN screen just lands on Home after unlock.
  useEffect(() => {
    if (!isReady) return;
    void ReminderService.sync();
    const open = (response: Notifications.NotificationResponse | null): void => {
      const path = response?.notification.request.content.data?.path;
      if (typeof path === "string") void Linking.openURL(Linking.createURL(path));
    };
    void Notifications.getLastNotificationResponseAsync().then(open);
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    // Keep the home-screen widget fresh: re-render it whenever the app goes to background.
    const appState = AppState.addEventListener("change", (state) => {
      if (state === "background") void refreshWidget();
    });
    return () => {
      sub.remove();
      appState.remove();
    };
  }, [isReady]);

  if (initError) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24 }}>
        <Text style={{ fontSize: 18, fontWeight: "600", marginBottom: 8 }}>
          Something went wrong starting the app
        </Text>
        <Text style={{ marginBottom: 16, textAlign: "center" }}>{initError.message}</Text>
        <Pressable accessibilityRole="button" onPress={prepare}>
          <Text style={{ fontSize: 16, fontWeight: "600" }}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  if (!isReady) {
    return null;
  }

  const showOnboarding = !ownerName;
  const requirePin = ownerName && pinEnabled && !isUnlocked;

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <View style={{ flex: 1 }}>
          <ThemedStatusBar />
          <ErrorBoundary>
            {showOnboarding ? (
              <OnboardingScreen
                onDone={async () => {
                  const settings = await SettingsRepository.getSettings();
                  if (settings) {
                    setOwnerName(settings.ownerName);
                  } else {
                    const name = await OwnerProfileService.getOwnerName();
                    setOwnerName(name);
                  }
                }}
              />
            ) : requirePin ? (
              <PinLockScreen onUnlocked={() => setIsUnlocked(true)} />
            ) : (
              <RootNavigator />
            )}
          </ErrorBoundary>
          <Toast config={toastConfig} />
        </View>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
