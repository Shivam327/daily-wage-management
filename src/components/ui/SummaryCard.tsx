import React from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { AppText, type TextTone } from "@/components/ui/AppText";
import { AppCard } from "@/components/layout/AppCard";
import { useAppTheme } from "@/theme/ThemeProvider";
import { darkTheme, lightTheme } from "@/theme/theme";

export interface SummaryStat {
  label: string;
  value: string;
  tone?: TextTone;
}

export interface SummaryCardProps {
  label: string;
  value: string;
  tone?: TextTone; // colour of the value; in hero only success/error apply (light tints), else white
  stats?: SummaryStat[]; // up to 3
  footer?: React.ReactNode; // replaces stats: custom content under the divider
  variant?: "default" | "hero"; // hero = deep blue with onPrimary text
  style?: StyleProp<ViewStyle>;
}

export const SummaryCard: React.FC<SummaryCardProps> = ({
  label,
  value,
  tone = "primary",
  stats,
  footer,
  variant = "default",
  style,
}) => {
  const { theme } = useAppTheme();
  const hero = variant === "hero";
  // primaryDeep is the same in both themes, so the text must be the light-theme onPrimary (white) even in dark mode.
  const onHero = { color: lightTheme.colors.onPrimary };
  // Light tints from the dark tones stay >=4.5:1 on primaryDeep.
  const heroValue =
    tone === "success" || tone === "error" ? { color: darkTheme.tones[tone].fg } : onHero;
  const shown = (stats ?? []).slice(0, 3);
  const body = (
    <>
      <AppText variant="caption" tone="secondary" style={hero ? onHero : undefined}>
        {label}
      </AppText>
      <AppText
        variant="display"
        weight="semibold"
        tone={tone}
        style={hero ? heroValue : undefined}
        accessibilityLabel={`${label}: ${value}`}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </AppText>
      {footer ? (
        <View
          style={{
            marginTop: theme.spacing.md,
            paddingTop: theme.spacing.md,
            borderTopWidth: StyleSheet.hairlineWidth,
            borderTopColor: theme.colors.border,
          }}
        >
          {footer}
        </View>
      ) : shown.length > 0 ? (
        <View
          style={[
            styles.stats,
            {
              marginTop: theme.spacing.md,
              paddingTop: theme.spacing.md,
              columnGap: theme.spacing.md,
              borderTopColor: hero ? darkTheme.tones.primary.border : theme.colors.border,
            },
          ]}
        >
          {shown.map((s) => (
            <View key={s.label} style={styles.stat}>
              <AppText variant="caption" tone="secondary" style={hero ? onHero : undefined}>
                {s.label}
              </AppText>
              <AppText
                variant="body"
                weight="semibold"
                tone={s.tone}
                style={hero ? onHero : undefined}
                numberOfLines={1}
              >
                {s.value}
              </AppText>
            </View>
          ))}
        </View>
      ) : null}
    </>
  );
  if (hero) {
    return (
      <View
        style={[
          theme.elevation.md,
          {
            backgroundColor: theme.colors.primaryDeep,
            borderRadius: theme.radius.lg,
            padding: theme.spacing.lg,
            rowGap: theme.spacing.xs,
          },
          style,
        ]}
      >
        {body}
      </View>
    );
  }
  return (
    <AppCard style={[{ rowGap: theme.spacing.xs }, style]}>{body}</AppCard>
  );
};

const styles = StyleSheet.create({
  stats: { flexDirection: "row", borderTopWidth: StyleSheet.hairlineWidth },
  stat: { flex: 1 },
});
