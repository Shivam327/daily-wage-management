import { StatusBar } from "expo-status-bar";
import React, { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import * as SplashScreen from "expo-splash-screen";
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

// Keep the splash screen visible while we fetch resources
SplashScreen.preventAutoHideAsync();

// Configure splash screen animation
SplashScreen.setOptions({
  duration: 800,
  fade: true,
});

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
