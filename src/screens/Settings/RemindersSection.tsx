import { ChipGroup, ListItem, showError } from "@/components";
import { ReminderService, type ReminderSettings } from "@/services/ReminderService";
import { useAppTheme } from "@/theme";
import DateTimePicker from "@react-native-community/datetimepicker";
import React from "react";
import { Switch, View } from "react-native";
import { RowGroup, RowIcon } from "./RowGroup";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((label, i) => ({ key: String(i), label }));

const toDate = (hhmm: string): Date => {
  const [h, m] = hhmm.split(":").map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d;
};
const toHHmm = (d: Date): string => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
const label12 = (hhmm: string): string => new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true }).format(toDate(hhmm));

// Reminders group for Settings: daily attendance + weekly payday. Fixed wording, no amounts.
export const RemindersSection: React.FC = () => {
  const { theme } = useAppTheme();
  const [s, setS] = React.useState<ReminderSettings | null>(null);
  const [pickTime, setPickTime] = React.useState(false);

  React.useEffect(() => {
    void ReminderService.get().then(setS);
  }, []);
  if (!s) return null;

  const update = async (next: ReminderSettings, needsPermission = false): Promise<void> => {
    try {
      if (needsPermission && !(await ReminderService.ensurePermission())) {
        showError("Allow notifications for this app in phone settings to get reminders.");
        return;
      }
      setS(next);
      await ReminderService.save(next);
    } catch (error) {
      console.error(error);
      showError("Could not save reminders.");
    }
  };

  return (
    <RowGroup title="Reminders" note="Reminders stay on this phone and never show amounts.">
      <ListItem
        leading={<RowIcon name="attendance" />}
        title="Attendance reminder"
        subtitle={s.attendanceOn ? `Every day at ${label12(s.attendanceTime)}` : "Off"}
        value={
          <Switch
            value={s.attendanceOn}
            accessibilityLabel="Attendance reminder"
            onValueChange={(on) => void update({ ...s, attendanceOn: on }, on)}
          />
        }
      />
      {s.attendanceOn ? (
        <ListItem title="Reminder time" subtitle={label12(s.attendanceTime)} chevron onPress={() => setPickTime(true)} />
      ) : null}
      {pickTime ? (
        <DateTimePicker
          mode="time"
          value={toDate(s.attendanceTime)}
          onValueChange={(_e, picked) => {
            setPickTime(false);
            void update({ ...s, attendanceTime: toHHmm(picked) });
          }}
          onDismiss={() => setPickTime(false)}
        />
      ) : null}
      <ListItem
        leading={<RowIcon name="money" />}
        title="Payday reminder"
        subtitle={s.paydayOn ? `Every ${DAYS[s.paydayDay].label} at 6:00 PM` : "Off"}
        value={
          <Switch
            value={s.paydayOn}
            accessibilityLabel="Payday reminder"
            onValueChange={(on) => void update({ ...s, paydayOn: on }, on)}
          />
        }
      />
      {s.paydayOn ? (
        <View style={{ padding: theme.spacing.lg }}>
          <ChipGroup options={DAYS} value={String(s.paydayDay)} onChange={(k) => void update({ ...s, paydayDay: Number(k) })} />
        </View>
      ) : null}
    </RowGroup>
  );
};
