import { workersOwed } from "@/utils/owed";

const t = (id: string, name: string, earned: number) => ({ workerId: id, workerName: name, totalEarned: earned });

describe("workersOwed", () => {
  it("sums positive balances over all time and lists the biggest first", () => {
    const r = workersOwed([t("a", "Asha", 2000), t("b", "Bhola", 800), t("c", "Chet", 500)], new Map([["a", 1000], ["b", 300]]));
    expect(r.total).toBe(1000 + 500 + 500);
    expect(r.top.map((x) => [x.workerName, x.owed])).toEqual([["Asha", 1000], ["Bhola", 500], ["Chet", 500]]);
  });

  it("ignores workers paid ahead and keeps only the top N", () => {
    const r = workersOwed([t("a", "A", 100), t("b", "B", 300), t("c", "C", 200), t("d", "D", 50)], new Map([["a", 500]]), 2);
    expect(r.total).toBe(550);
    expect(r.top.map((x) => x.workerName)).toEqual(["B", "C"]);
  });

  it("is zero with no data", () => {
    expect(workersOwed([], new Map())).toEqual({ total: 0, top: [] });
  });
});
