import { StatusBar } from "expo-status-bar";
import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import * as SplashScreen from "expo-splash-screen";
import { RootNavigator } from "@/navigation/RootNavigator";
import { runMigrations } from "@/db/migrations";
import { useAppStore } from "@/store/appStore";
import { ThemeProvider } from "@/theme/ThemeProvider";
import { OnboardingScreen } from "@/screens/Onboarding/OnboardingScreen";
import { OwnerProfileService } from "@/services/OwnerProfileService";
import { SettingsRepository } from "@/repositories/SettingsRepository";
import { PinLockService } from "@/services/PinLockService";
import { PinLockScreen } from "@/screens/Auth/PinLockScreen";
import { toastConfig } from "@/components/feedback/AppToast";
import { ErrorBoundary } from "@/components/feedback/ErrorBoundary";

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
  const loadContractingData = useAppStore((s) => s.loadContractingData);

  useEffect(() => {
    const prepare = async () => {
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
      } finally {
        setIsReady(true);
      }
    };
    prepare();
  }, []);

  useEffect(() => {
    if (isReady) {
      // Hide splash screen once app is ready
      SplashScreen.hideAsync();
    }
  }, [isReady]);

  if (!isReady) {
    return null;
  }

  const showOnboarding = !ownerName;
  const requirePin = ownerName && pinEnabled && !isUnlocked;

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <View style={{ flex: 1 }}>
          <StatusBar style="auto" />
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
