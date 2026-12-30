import React from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { Avatar } from "@/components/ui/Avatar";
import { StatusPill } from "@/components/ui/StatusPill";
import { useAppTheme } from "@/theme/ThemeProvider";
import type { ToneName } from "@/theme/theme";
import { formatPhoneDisplay } from "@/utils/formatters";

export interface ProfileHeaderProps {
  name: string;
  phone?: string | null;
  status?: { label: string; tone?: ToneName };
  subtext?: string;
  style?: StyleProp<ViewStyle>;
}

export const ProfileHeader: React.FC<ProfileHeaderProps> = ({
  name,
  phone,
  status,
  subtext,
  style,
}) => {
  const { theme } = useAppTheme();
  return (
    <View style={[styles.row, { columnGap: theme.spacing.md }, style]}>
      <Avatar name={name} size={56} />
      <View style={[styles.body, { rowGap: theme.spacing.xs }]}>
        <AppText variant="title" weight="semibold" numberOfLines={1}>
          {name}
        </AppText>
        {phone ? (
          <AppText variant="body" tone="secondary">
            {formatPhoneDisplay(phone)}
          </AppText>
        ) : null}
        {subtext ? (
          <AppText variant="caption" tone="secondary">
            {subtext}
          </AppText>
        ) : null}
        {status ? <StatusPill label={status.label} tone={status.tone} /> : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center" },
  body: { flex: 1 },
});
