import React from "react";
import { StyleSheet, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/ThemeProvider";

export interface AvatarProps {
  name: string;
  size?: 40 | 48 | 56;
}

// Single initial in a primary-tone circle. One colour everywhere so avatars never read as status.
export const Avatar: React.FC<AvatarProps> = ({ name, size = 40 }) => {
  const { theme } = useAppTheme();
  return (
    <View
      style={[
        styles.base,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: theme.tones.primary.bg },
      ]}
    >
      <AppText variant={size >= 56 ? "title" : "body"} weight="semibold" style={{ color: theme.tones.primary.fg }}>
        {name.trim().charAt(0).toUpperCase() || "?"}
      </AppText>
    </View>
  );
};

const styles = StyleSheet.create({ base: { alignItems: "center", justifyContent: "center" } });
