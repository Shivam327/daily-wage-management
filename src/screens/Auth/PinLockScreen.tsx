import {
  AppButton,
  AppContentContainer,
  AppScreen,
  AppText,
  showError,
} from "@/components";
import { PinLockService } from "@/services";
import { useAppTheme } from "@/theme/ThemeProvider";
import { Ionicons } from "@expo/vector-icons";
import React, { useRef, useState } from "react";
import { Animated, Pressable, StyleSheet, View } from "react-native";

type Props = {
  onUnlocked: () => void;
};

const MAX_LEN = 6;
const KEY_SIZE = 64;
const DIGIT_ROWS = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
];

const Key: React.FC<{
  label: string;
  onPress: () => void;
  disabled: boolean;
  children: React.ReactNode;
}> = ({ label, onPress, disabled, children }) => {
  const { theme } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.key,
        { backgroundColor: pressed ? theme.colors.surface2 : theme.colors.surface1 },
        theme.elevation.sm,
      ]}
    >
      {children}
    </Pressable>
  );
};

export const PinLockScreen: React.FC<Props> = ({ onUnlocked }) => {
  const { theme } = useAppTheme();
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const shake = useRef(new Animated.Value(0)).current;

  const runShake = () =>
    Animated.sequence(
      [10, -10, 8, -8, 0].map((toValue) =>
        Animated.timing(shake, { toValue, duration: 50, useNativeDriver: true }),
      ),
    ).start();

  const handleUnlock = async () => {
    const trimmed = pin.trim();
    if (!trimmed) {
      showError("Please enter PIN.");
      return;
    }
    setLoading(true);
    try {
      const res = await PinLockService.verifyPin(trimmed);
      if (!res.ok) {
        setError(
          res.lockedForMs > 0
            ? `Too many wrong tries. Please wait ${Math.ceil(res.lockedForMs / 1000)} seconds and try again.`
            : "That PIN is not right. Please try again.",
        );
        runShake();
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

  const addDigit = (d: string) => {
    setError(null);
    setPin((p) => (p.length < MAX_LEN ? p + d : p));
  };
  const backspace = () => setPin((p) => p.slice(0, -1));

  return (
    <AppScreen scroll>
      <AppContentContainer>
        <View style={[styles.top, { paddingTop: theme.spacing.xxxl, rowGap: theme.spacing.sm }]}>
          <AppText variant="display" weight="semibold">
            Welcome back
          </AppText>
          <AppText variant="body" tone="secondary">
            Enter your PIN to open the app.
          </AppText>
        </View>

        <Animated.View
          style={[
            styles.dots,
            { columnGap: theme.spacing.md, marginVertical: theme.spacing.xl, transform: [{ translateX: shake }] },
          ]}
          accessibilityLabel={`${pin.length} digits entered`}
        >
          {Array.from({ length: MAX_LEN }, (_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                {
                  borderColor: error ? theme.colors.error : theme.colors.primary,
                  backgroundColor:
                    i < pin.length
                      ? error
                        ? theme.colors.error
                        : theme.colors.primary
                      : "transparent",
                },
              ]}
            />
          ))}
        </Animated.View>

        <AppText
          variant="body"
          tone="error"
          accessibilityLiveRegion="polite"
          style={[styles.center, { minHeight: theme.spacing.xl }]}
        >
          {error ?? ""}
        </AppText>

        <View style={[styles.pad, { rowGap: theme.spacing.md, marginTop: theme.spacing.lg }]}>
          {DIGIT_ROWS.map((row) => (
            <View key={row[0]} style={[styles.padRow, { columnGap: theme.spacing.xl }]}>
              {row.map((d) => (
                <Key key={d} disabled={loading} label={d} onPress={() => addDigit(d)}>
                  <AppText variant="display">{d}</AppText>
                </Key>
              ))}
            </View>
          ))}
          <View style={[styles.padRow, { columnGap: theme.spacing.xl }]}>
            <View style={styles.key} />
            <Key disabled={loading} label="0" onPress={() => addDigit("0")}>
              <AppText variant="display">0</AppText>
            </Key>
            <Key disabled={loading} label="Delete" onPress={backspace}>
              <Ionicons name="backspace-outline" size={28} color={theme.colors.textPrimary} />
            </Key>
          </View>
        </View>

        <AppButton
          title="Unlock"
          size="lg"
          fullWidth
          onPress={handleUnlock}
          loading={loading}
          disabled={pin.length < 4}
          style={{ marginTop: theme.spacing.xl }}
        />

        <View
          style={[
            styles.warning,
            {
              backgroundColor: theme.tones.warning.bg,
              borderColor: theme.tones.warning.border,
              borderRadius: theme.radius.md,
              padding: theme.spacing.md,
              marginTop: theme.spacing.xl,
              rowGap: theme.spacing.xs,
            },
          ]}
        >
          <AppText variant="body" weight="semibold" style={{ color: theme.tones.warning.fg }}>
            Forgot your PIN?
          </AppText>
          <AppText variant="caption" style={{ color: theme.tones.warning.fg }}>
            The only way back in is to clear all data from Settings. That permanently deletes all
            workers, sites, attendance, incomes, expenses and payments on this phone. If you have a
            backup file, you can restore it afterwards.
          </AppText>
        </View>
      </AppContentContainer>
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  top: { alignItems: "center" },
  center: { textAlign: "center" },
  dots: { flexDirection: "row", justifyContent: "center" },
  dot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2 },
  pad: { alignItems: "center" },
  padRow: { flexDirection: "row" },
  key: {
    width: KEY_SIZE,
    height: KEY_SIZE,
    borderRadius: KEY_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  warning: { borderWidth: 1 },
});
