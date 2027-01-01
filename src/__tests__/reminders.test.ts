import { nextReminderDates } from "@/utils/reminders";

describe("nextReminderDates", () => {
  const at = (y: number, mo: number, d: number, h: number, mi = 0) => new Date(y, mo - 1, d, h, mi);

  it("gives 14 days including today when the time is still ahead", () => {
    const out = nextReminderDates(at(2027, 1, 1, 7), "09:00", false);
    expect(out).toHaveLength(14);
    expect(out[0]).toEqual(at(2027, 1, 1, 9));
  });

  it("skips today when the time has passed", () => {
    const out = nextReminderDates(at(2027, 1, 1, 10), "09:00", false);
    expect(out).toHaveLength(13);
    expect(out[0]).toEqual(at(2027, 1, 2, 9));
  });

  it("skips today when attendance is already marked", () => {
    const out = nextReminderDates(at(2027, 1, 1, 7), "09:00", true);
    expect(out[0]).toEqual(at(2027, 1, 2, 9));
  });

  it("rolls over the month and year", () => {
    const out = nextReminderDates(at(2026, 12, 30, 10), "09:00", false, 4);
    expect(out.map((d) => d.getDate())).toEqual([31, 1, 2]);
    expect(out[1].getFullYear()).toBe(2027);
  });
});
