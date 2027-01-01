import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { format } from "date-fns";
import { Platform } from "react-native";
import { AttendanceRepository } from "@/repositories/AttendanceRepository";
import { MetaRepository } from "@/repositories/MetaRepository";
import { nextReminderDates } from "@/utils/reminders";

export type ReminderSettings = {
  attendanceOn: boolean;
  attendanceTime: string; // HH:mm
  paydayOn: boolean;
  paydayDay: number; // 0 = Sunday .. 6 = Saturday
};

const KEY = "reminder_settings";
const PREFIX = "reminder-";
const CHANNEL = "reminders";
const PAYDAY_HOUR = 18;
const DEFAULTS: ReminderSettings = { attendanceOn: false, attendanceTime: "09:00", paydayOn: false, paydayDay: 6 };

// The channel is created natively before expo-notifications fails to hand its (partly empty) settings
// back to JS ("null object reference" in setNotificationChannelAsync), so that error is safe to ignore.
const ensureChannel = async (): Promise<void> => {
  if (Platform.OS !== "android") return;
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: "Reminders",
      importance: AndroidImportance.DEFAULT,
      description: "Attendance and payday reminders",
      groupId: CHANNEL,
      sound: "default",
      vibrationPattern: [0, 250],
    });
  } catch {
    // channel exists; continue
  }
};

export const ReminderService = {
  async get(): Promise<ReminderSettings> {
    try {
      const raw = await MetaRepository.getValue(KEY);
      return { ...DEFAULTS, ...(raw ? JSON.parse(raw) : {}) };
    } catch {
      return DEFAULTS;
    }
  },

  /** Asks once (Android 13+); true when reminders may be shown. */
  async ensurePermission(): Promise<boolean> {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    return (await Notifications.requestPermissionsAsync()).granted;
  },

  async save(settings: ReminderSettings): Promise<void> {
    await MetaRepository.setValue(KEY, JSON.stringify(settings));
    await this.sync();
  },

  /** Rebuilds every reminder from the saved settings. Safe to call often; never throws. */
  async sync(): Promise<void> {
    try {
      const scheduled = await Notifications.getAllScheduledNotificationsAsync();
      await Promise.all(
        scheduled
          .filter((n) => n.identifier.startsWith(PREFIX))
          .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
      );
      const s = await this.get();
      if (!s.attendanceOn && !s.paydayOn) return;
      if (!(await Notifications.getPermissionsAsync()).granted) return;
      await ensureChannel();

      if (s.attendanceOn) {
        // A scheduled notification can't look at the database when it fires, so schedule a rolling
        // window and rebuild it on app start and after attendance is saved (drops today's once marked).
        const day = await AttendanceRepository.getDailySummary(format(new Date(), "yyyy-MM-dd"));
        const dates = nextReminderDates(new Date(), s.attendanceTime, day.present + day.absent > 0);
        await Promise.all(
          dates.map((date) =>
            Notifications.scheduleNotificationAsync({
              identifier: `${PREFIX}att-${format(date, "yyyyMMdd")}`,
              content: { title: "Who worked today?", body: "Mark today's attendance so wages stay accurate.", data: { path: "attendance" } },
              trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL },
            }),
          ),
        );
      }
      if (s.paydayOn) {
        await Notifications.scheduleNotificationAsync({
          identifier: `${PREFIX}payday`,
          content: { title: "Payday: settle your workers", body: "See what each worker is owed and record their payments.", data: { path: "home" } },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
            weekday: s.paydayDay + 1, // expo: 1 = Sunday
            hour: PAYDAY_HOUR,
            minute: 0,
            channelId: CHANNEL,
          },
        });
      }
    } catch (error) {
      console.error("Reminder sync failed", error);
    }
  },
};
