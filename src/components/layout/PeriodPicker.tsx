import DateTimePicker from "@react-native-community/datetimepicker";
import { format } from "date-fns";
import React, { useState } from "react";
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { AppModal } from "@/components/overlay/AppModal";
import { SheetScaffold } from "@/components/overlay/SheetScaffold";
import { AppIcon } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { Chip } from "@/components/ui/Chip";
import { IconButton } from "@/components/ui/IconButton";
import { useAppTheme } from "@/theme/ThemeProvider";
import { addMonthsToMonthString, formatMonthLabel, getCurrentMonth } from "@/utils/date";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

type MonthGridSheetProps = {
  visible: boolean;
  month: string; // YYYY-MM
  disableFuture: boolean;
  onApply: (month: string) => void;
  onClose: () => void;
};

const MonthGridSheet: React.FC<MonthGridSheetProps> = ({ visible, month, disableFuture, onApply, onClose }) => {
  const { theme } = useAppTheme();
  const current = getCurrentMonth();
  const curYear = Number(current.slice(0, 4));
  const curMonth = Number(current.slice(5, 7));
  const [year, setYear] = useState(Number(month.slice(0, 4)) || curYear);
  const [m, setM] = useState(Number(month.slice(5, 7)) || curMonth);
  // Re-sync with the selected month every time the sheet opens.
  React.useEffect(() => {
    if (visible) {
      setYear(Number(month.slice(0, 4)) || curYear);
      setM(Number(month.slice(5, 7)) || curMonth);
    }
  }, [visible, month, curYear, curMonth]);
  const isFuture = (y: number, mo: number) => disableFuture && (y > curYear || (y === curYear && mo > curMonth));
  return (
    <AppModal visible={visible} onRequestClose={onClose} variant="bottom" animationType="slide">
      <SheetScaffold
        title="Select month"
        onClose={onClose}
        primaryLabel="Apply"
        primaryDisabled={isFuture(year, m)}
        onPrimaryPress={() => onApply(`${year}-${String(m).padStart(2, "0")}`)}
      >
        <View style={[styles.yearRow, { marginBottom: theme.spacing.md }]}>
          <IconButton
            icon={<AppIcon name="back" size={20} color={theme.colors.textPrimary} />}
            onPress={() => setYear((y) => y - 1)}
            accessibilityLabel="Previous year"
          />
          <AppText variant="title" weight="semibold" style={styles.year}>
            {year}
          </AppText>
          <IconButton
            icon={<AppIcon name="forward" size={20} color={theme.colors.textPrimary} />}
            onPress={() => setYear((y) => y + 1)}
            disabled={disableFuture && year >= curYear}
            accessibilityLabel="Next year"
          />
        </View>
        <View style={[styles.grid, { gap: theme.spacing.sm }]}>
          {MONTHS.map((name, i) => (
            <Chip
              key={name}
              label={name}
              selected={i + 1 === m}
              disabled={isFuture(year, i + 1)}
              onPress={() => setM(i + 1)}
              style={styles.gridChip}
            />
          ))}
        </View>
      </SheetScaffold>
    </AppModal>
  );
};

const toDate = (iso?: string): Date | undefined => {
  const d = iso ? new Date(iso) : undefined;
  return d && !Number.isNaN(d.getTime()) ? d : undefined;
};
const shortDate = (iso: string): string => {
  const d = toDate(iso);
  return d ? format(d, "dd MMM") : iso;
};

type Base = { style?: StyleProp<ViewStyle> };
export type PeriodPickerProps =
  | (Base & { mode: "month"; month: string; onChange: (month: string) => void; disableFuture?: boolean })
  | (Base & { mode: "year-month"; month: string; onChange: (month: string) => void; label?: string })
  | (Base & {
      mode: "range";
      fromDate: string;
      toDate: string;
      onChangeFrom: (iso: string) => void;
      onChangeTo: (iso: string) => void;
      minDate?: string;
      maxDate?: string;
    });

// One compact row for choosing a period. month: [<] Month YYYY [>]; year-month: one chip; range: From / To chips.
export const PeriodPicker: React.FC<PeriodPickerProps> = (props) => {
  const { theme } = useAppTheme();
  const [sheet, setSheet] = useState(false);
  const [target, setTarget] = useState<"from" | "to" | null>(null);

  if (props.mode === "range") {
    const { fromDate, toDate: to, onChangeFrom, onChangeTo, minDate, maxDate, style } = props;
    const handle = (_e: unknown, selected: Date): void => {
      const t = target;
      setTarget(null);
      if (t) (t === "to" ? onChangeTo : onChangeFrom)(format(selected, "yyyy-MM-dd"));
    };
    return (
      <View style={[styles.row, { columnGap: theme.spacing.sm }, style]}>
        <Chip
          label={`From: ${shortDate(fromDate)}`}
          icon={<AppIcon name="calendar" size={14} color={theme.colors.textSecondary} />}
          onPress={() => setTarget("from")}
          style={styles.rangeChip}
          accessibilityLabel={`From date ${shortDate(fromDate)}`}
        />
        <Chip
          label={`To: ${shortDate(to)}`}
          icon={<AppIcon name="calendar" size={14} color={theme.colors.textSecondary} />}
          onPress={() => setTarget("to")}
          style={styles.rangeChip}
          accessibilityLabel={`To date ${shortDate(to)}`}
        />
        {target ? (
          <DateTimePicker
            mode="date"
            value={toDate(target === "to" ? to : fromDate) ?? new Date()}
            minimumDate={toDate(minDate)}
            maximumDate={toDate(maxDate)}
            onValueChange={handle}
            onDismiss={() => setTarget(null)}
          />
        ) : null}
      </View>
    );
  }

  const { month, onChange, style } = props;
  const disableFuture = props.mode === "month" ? (props.disableFuture ?? true) : false;
  const atCurrent = disableFuture && month >= getCurrentMonth();
  const grid = (
    <MonthGridSheet
      visible={sheet}
      month={month}
      disableFuture={disableFuture}
      onClose={() => setSheet(false)}
      onApply={(next) => {
        onChange(next);
        setSheet(false);
      }}
    />
  );
  const monthChip = (
    <Pressable
      onPress={() => setSheet(true)}
      accessibilityRole="button"
      accessibilityLabel={`Month: ${formatMonthLabel(month)}. Change month`}
      style={({ pressed }) => [
        styles.monthChip,
        {
          columnGap: theme.spacing.sm,
          paddingHorizontal: theme.spacing.md,
          borderRadius: theme.radius.pill,
          backgroundColor: theme.tones.primary.bg,
          borderColor: theme.colors.primary,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <AppIcon name="calendar" size={14} color={theme.tones.primary.fg} />
      <AppText variant="body" weight="semibold" numberOfLines={1} style={{ color: theme.tones.primary.fg }}>
        {formatMonthLabel(month)}
      </AppText>
    </Pressable>
  );

  if (props.mode === "year-month") {
    return (
      <View style={style}>
        {props.label ? (
          <AppText variant="caption" tone="secondary" style={{ marginBottom: theme.spacing.xs }}>
            {props.label}
          </AppText>
        ) : null}
        <View style={styles.row}>{monthChip}</View>
        {grid}
      </View>
    );
  }

  return (
    <View style={[styles.row, { columnGap: theme.spacing.sm }, style]}>
      <IconButton
        icon={<AppIcon name="back" size={20} color={theme.colors.textPrimary} />}
        onPress={() => onChange(addMonthsToMonthString(month, -1))}
        variant="outline"
        style={styles.arrow}
        accessibilityLabel="Previous month"
      />
      {monthChip}
      <IconButton
        icon={<AppIcon name="forward" size={20} color={theme.colors.textPrimary} />}
        onPress={() => onChange(addMonthsToMonthString(month, 1))}
        disabled={atCurrent}
        variant="outline"
        style={[styles.arrow, atCurrent && styles.dimmed]}
        accessibilityLabel="Next month"
      />
      {grid}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "center" },
  monthChip: {
    minWidth: 148,
    height: 36,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  rangeChip: { flex: 1 },
  arrow: { width: 36, height: 36 },
  dimmed: { opacity: 0.25 },
  yearRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  year: { textAlign: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  gridChip: { width: "31%", height: 44 },
});
