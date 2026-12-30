import { Avatar } from "@/components/ui/Avatar";
import { ListItem } from "@/components/ui/ListItem";
import { AppText } from "@/components/ui/AppText";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusPill } from "@/components/ui/StatusPill";
import { useAppTheme } from "@/theme/ThemeProvider";
import { formatMoney } from "@/utils/formatters";
import type { ToneName } from "@/theme/theme";
import type { Worker } from "@/models";
import React from "react";
import { StyleSheet, Switch, View } from "react-native";

interface AttendanceRowProps {
  worker: Worker;
  isPresent: boolean;
  onToggle: () => void;
}

// Worker row inside the mark-attendance sheet: explicit Present/Absent switch.
export const AttendanceRow: React.FC<AttendanceRowProps> = ({
  worker,
  isPresent,
  onToggle,
}) => {
  const { theme } = useAppTheme();
  return (
    <ListItem
      title={worker.name}
      subtitle={`${formatMoney(worker.dailyWage)} / day`}
      onPress={onToggle}
      accessibilityLabel={`${worker.name}, ${isPresent ? "present" : "absent"}. Tap to change.`}
      leading={<Avatar name={worker.name} />}
      value={
        <View style={styles.toggle}>
          <AppText
            variant="caption"
            weight="semibold"
            style={{
              color: isPresent ? theme.tones.success.fg : theme.colors.textSecondary,
              marginRight: theme.spacing.sm,
            }}
          >
            {isPresent ? "Present" : "Absent"}
          </AppText>
          <Switch
            value={isPresent}
            onValueChange={onToggle}
            trackColor={{ false: theme.colors.border, true: theme.colors.success }}
            accessibilityLabel={`${worker.name} present`}
          />
        </View>
      }
    />
  );
};

interface ExpandableRowProps {
  title: string;
  subtitle?: string;
  value?: string;
  expanded: boolean;
  loading: boolean;
  onPress: () => void;
  children: React.ReactNode; // detail lines, shown when expanded
}

// One expandable list row (replaces four copy-pasted blocks in the Attendance screen).
export const ExpandableRow: React.FC<ExpandableRowProps> = ({
  title,
  subtitle,
  value,
  expanded,
  loading,
  onPress,
  children,
}) => {
  const { theme } = useAppTheme();
  return (
    <View>
      <ListItem
        title={title}
        subtitle={subtitle}
        value={value}
        chevron
        onPress={onPress}
        accessibilityLabel={`${title}${subtitle ? `, ${subtitle}` : ""}, ${expanded ? "expanded" : "collapsed"}`}
      />
      {expanded ? (
        <View
          style={{
            backgroundColor: theme.colors.surface2,
            paddingHorizontal: theme.spacing.lg,
            paddingVertical: theme.spacing.md,
            rowGap: theme.spacing.md,
          }}
        >
          {loading ? <Skeleton height={20} /> : children}
        </View>
      ) : null}
    </View>
  );
};

interface DetailLineProps {
  label: string;
  sublabel?: string;
  right?: string;
  status?: { label: string; tone: ToneName };
}

export const DetailLine: React.FC<DetailLineProps> = ({
  label,
  sublabel,
  right,
  status,
}) => (
  <View style={styles.detail}>
    <View style={styles.detailLeft}>
      <AppText variant="body">{label}</AppText>
      {sublabel ? (
        <AppText variant="caption" tone="secondary">
          {sublabel}
        </AppText>
      ) : null}
    </View>
    {right ? (
      <AppText variant="body" weight="semibold">
        {right}
      </AppText>
    ) : null}
    {status ? <StatusPill label={status.label} tone={status.tone} /> : null}
  </View>
);

const styles = StyleSheet.create({
  toggle: { flexDirection: "row", alignItems: "center" },
  detail: { flexDirection: "row", alignItems: "center", columnGap: 8 },
  detailLeft: { flex: 1 },
});
