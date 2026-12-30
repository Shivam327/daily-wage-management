import {
  AppButton,
  AppContentContainer,
  AppHeader,
  AppInput,
  AppScreen,
  AppText,
  showError,
} from "@/components";
import { PinLockService } from "@/services";
import { useAppTheme } from "@/theme/ThemeProvider";
import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, View } from "react-native";

type Props = {
  onUnlocked: () => void;
};

export const PinLockScreen: React.FC<Props> = ({ onUnlocked }) => {
  const { theme } = useAppTheme();
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);

  const handleUnlock = async () => {
    const trimmed = pin.trim();
    if (!trimmed) {
      showError("Please enter PIN.");
      return;
    }
    setLoading(true);
    try {
      const stored = await PinLockService.getPin();
      if (!stored || trimmed !== stored) {
        showError("Incorrect PIN. Please try again.");
        setPin("");
        return;
      }
      onUnlocked();
    } catch {
      showError("Could not verify PIN. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppScreen scroll>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardAvoiding}
      >
        <AppContentContainer>
          <AppHeader title="Enter PIN" />
          <View style={styles.spacer} />
          <AppText variant="title" style={styles.title}>
            Welcome back
          </AppText>
          <AppText variant="body" style={styles.body}>
            Please enter your PIN to unlock the app.
          </AppText>
          <AppInput
            value={pin}
            onChangeText={setPin}
            placeholder="••••"
            keyboardType="number-pad"
            secureTextEntry
            maxLength={6}
            style={[
              styles.pinInput,
              {
                borderColor: theme.colors.border,
              },
            ]}
          />
          <AppButton
            title="Unlock"
            onPress={handleUnlock}
            disabled={loading}
            style={styles.unlockButton}
          />
          <AppText variant="caption" tone="secondary" style={styles.hint}>
            If you forget your PIN, you can clear all data from Settings (this
            will reset the app).
          </AppText>
        </AppContentContainer>
      </KeyboardAvoidingView>
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  keyboardAvoiding: { flex: 1 },
  spacer: { height: 16 },
  title: { marginBottom: 4 },
  body: { marginBottom: 12 },
  pinInput: {
    marginBottom: 12,
    textAlign: "center",
    letterSpacing: 8,
    fontSize: 20,
  },
  unlockButton: {
    marginBottom: 8,
  },
  hint: {},
});
