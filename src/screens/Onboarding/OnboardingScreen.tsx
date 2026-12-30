import {
  AppButton,
  AppContentContainer,
  AppIcon,
  AppScreen,
  AppText,
  FormField,
  showError,
  showSuccess,
} from "@/components";
import { SettingsRepository } from "@/repositories";
import { OwnerProfileService } from "@/services";
import { useAppTheme } from "@/theme";
import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, View } from "react-native";

type Props = {
  onDone: () => void;
};

export const OnboardingScreen: React.FC<Props> = ({ onDone }) => {
  const { theme } = useAppTheme();

  const [ownerName, setOwnerName] = useState("");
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
        themePreference: "system", // theme is chosen later in Settings
      });

      // Keep legacy owner profile in sync for existing screens
      await OwnerProfileService.setOwnerName(trimmed);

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
    <AppScreen>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.flex}
      >
        <AppContentContainer>
          <View style={[styles.top, { paddingTop: theme.spacing.xxxl, rowGap: theme.spacing.md }]}>
            <View style={[styles.badge, { backgroundColor: theme.tones.primary.bg }]}>
              <AppIcon name="sites" size={40} color={theme.tones.primary.fg} />
            </View>
            <AppText variant="display" weight="semibold" style={styles.center}>
              Welcome to Contractor Flow
            </AppText>
            <AppText variant="body" tone="secondary" style={styles.center}>
              Keep track of your sites, workers and payments in one place. First, tell us your name.
            </AppText>
          </View>
          <View style={{ marginTop: theme.spacing.xl }}>
            <FormField
              label="Your name"
              errorText={errorOwnerName ?? undefined}
              inputProps={{
                placeholder: "Enter your name",
                value: ownerName,
                onChangeText: (text) => {
                  setOwnerName(text);
                  if (errorOwnerName) setErrorOwnerName(null);
                },
              }}
            />
          </View>
          <View style={styles.flex} />
          <AppButton
            title="Get started"
            size="lg"
            fullWidth
            onPress={onContinue}
            loading={saving}
          />
        </AppContentContainer>
      </KeyboardAvoidingView>
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  top: { alignItems: "center" },
  center: { textAlign: "center" },
  badge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
  },
});
