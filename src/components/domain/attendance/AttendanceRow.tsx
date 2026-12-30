import { AppIcon } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/ThemeProvider";
import { getAvatarColor } from "@/utils/avatar";
import type { Worker } from "@/models";
import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";

interface AttendanceRowProps {
  worker: Worker;
  isPresent: boolean;
  onToggle: () => void;
}

export const AttendanceRow: React.FC<AttendanceRowProps> = ({
  worker,
  isPresent,
  onToggle,
}) => {
  const { theme } = useAppTheme();
  const avatarColor: string = getAvatarColor(worker.name);
  return (
    <TouchableOpacity
      style={[
        styles.container,
        {
          backgroundColor: isPresent
            ? theme.colors.success + "0D"
            : "transparent",
          borderLeftColor: isPresent
            ? theme.colors.success
            : "transparent",
        },
      ]}
      onPress={onToggle}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={`${worker.name}, ${isPresent ? "present, tap to remove" : "tap to mark present"}`}
    >
      <View style={styles.leftSection}>
        <View
          style={[styles.avatar, { backgroundColor: `${avatarColor}26` }]}
        >
          <AppText
            variant="body"
            weight="semibold"
            style={{ color: avatarColor }}
          >
            {worker.name.charAt(0).toUpperCase()}
          </AppText>
        </View>
        <View style={styles.workerInfo}>
          <AppText variant="body" weight="semibold">
            {worker.name}
          </AppText>
          <AppText variant="caption" tone="secondary">
            Rs {worker.dailyWage} / day
          </AppText>
        </View>
      </View>
      <View style={styles.statusIcon}>
        {isPresent ? (
          <AppIcon name="check" size={24} color={theme.colors.success} />
        ) : (
          <AppIcon name="add" size={24} color={theme.colors.textSecondary} />
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    paddingLeft: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderLeftWidth: 3,
    borderRadius: 8,
    marginVertical: 2,
  },
  leftSection: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    paddingRight: 8,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  workerInfo: {
    flex: 1,
  },
  statusIcon: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
});
