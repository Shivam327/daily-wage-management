import {
  AppButton,
  AppContentContainer,
  AppHeader,
  AppInput,
  AppScreen,
  AppText,
  showError,
  showSuccess,
} from "@/components";
import { type ThemePreference } from "@/models";
import { SettingsRepository } from "@/repositories";
import { OwnerProfileService } from "@/services";
import { useAppTheme } from "@/theme";
import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, View } from "react-native";

type Props = {
  onDone: () => void;
};

export const OnboardingScreen: React.FC<Props> = ({ onDone }) => {
  const { setThemeName, theme } = useAppTheme();

  const [ownerName, setOwnerName] = useState("");
  const [themePreference, setThemePreference] =
    useState<ThemePreference>("system");
  const [saving, setSaving] = useState(false);
  const [errorOwnerName, setErrorOwnerName] = useState<string | null>(null);

  const onContinue = async () => {
    const trimmed = ownerName.trim();
    if (!trimmed) {
      const err = "Please enter your name.";
      setErrorOwnerName(err);
      showError(err);
      return;
    }

    try {
      setSaving(true);

      await SettingsRepository.saveSettings({
        ownerName: trimmed,
        themePreference,
      });

      // Keep legacy owner profile in sync for existing screens
      await OwnerProfileService.setOwnerName(trimmed);

      // Apply theme preference immediately
      setThemeName(themePreference);

      showSuccess(`Welcome, ${trimmed}`);
      onDone();
    } catch (error) {
      console.error("Failed to save app settings:", error);
      showError("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppScreen scroll>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardAvoiding}
      >
        <AppContentContainer>
          <AppHeader title="Welcome" />
          <View style={styles.spacer} />
          <AppText variant="title" style={styles.title}>
            Let us set up your app
          </AppText>
          <AppText variant="body" style={styles.body}>
            Please tell us a few things so we can personalize the app.
          </AppText>

          <AppText variant="body" style={styles.label}>
            Your name
          </AppText>
          <AppInput
            placeholder="Enter your name"
            value={ownerName}
            onChangeText={(text) => {
              setOwnerName(text);
              if (errorOwnerName) setErrorOwnerName(null);
            }}
            style={styles.input}
          />
          {!!errorOwnerName && (
            <AppText
              variant="caption"
              style={[styles.errorText, { color: theme.colors.error }]}
            >
              {errorOwnerName}
            </AppText>
          )}

          <AppText variant="body" style={styles.label}>
            Theme
          </AppText>
          <View style={styles.segmentRow}>
            <AppButton
              title="System"
              variant={themePreference === "system" ? "primary" : "secondary"}
              onPress={() => setThemePreference("system")}
              style={styles.segmentButton}
            />
            <AppButton
              title="Light"
              variant={themePreference === "light" ? "primary" : "secondary"}
              onPress={() => setThemePreference("light")}
              style={styles.segmentButton}
            />
            <AppButton
              title="Dark"
              variant={themePreference === "dark" ? "primary" : "secondary"}
              onPress={() => setThemePreference("dark")}
              style={styles.segmentButton}
            />
          </View>

          <AppButton
            title="Get started"
            onPress={onContinue}
            disabled={saving}
            style={styles.primaryButton}
          />
        </AppContentContainer>
      </KeyboardAvoidingView>
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  keyboardAvoiding: { flex: 1 },
  spacer: { height: 40 },
  title: { marginBottom: 8 },
  body: { marginBottom: 16 },
  label: { marginTop: 16, marginBottom: 8 },
  input: { marginBottom: 4 },
  errorText: {},
  segmentRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  segmentButton: {
    flexGrow: 1,
    minWidth: 80,
  },
  primaryButton: {
    marginTop: 24,
  },
});
