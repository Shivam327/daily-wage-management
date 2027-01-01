/** Reminder times for the next `days` days at HH:mm, skipping times already passed and today when attendance is marked. */
export const nextReminderDates = (now: Date, hhmm: string, markedToday: boolean, days = 14): Date[] => {
  const [h, m] = hhmm.split(":").map(Number);
  const out: Date[] = [];
  for (let i = 0; i < days; i += 1) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, h, m, 0, 0);
    if (d.getTime() <= now.getTime() || (i === 0 && markedToday)) continue;
    out.push(d);
  }
  return out;
};
