const mockCols: Record<string, string[]> = {};
const mockSql: string[] = [];
jest.mock("@/db/database", () => ({
  db: { prepareSync: () => ({ executeSync: () => {} }) },
  executeSql: jest.fn(async (sql: string, params?: any[]) => {
    mockSql.push(sql);
    const pragma = /PRAGMA table_info\((\w+)\)/.exec(sql);
    if (pragma) return { rows: { length: 0, _array: (mockCols[pragma[1]] ?? []).map((name) => ({ name })) } };
    if (sql.startsWith("SELECT value FROM meta")) return { rows: { length: 1, item: () => ({ value: "8" }), _array: [] } };
    if (sql.includes("COUNT(*)")) return { rows: { length: 1, _array: [{ n: 0 }] } };
    return { rows: { length: 0, _array: [] } };
  }),
}));

import { runMigrations } from "@/db/migrations";

const alters = () => mockSql.filter((s) => s.startsWith("ALTER TABLE"));

describe("migration 9", () => {
  it("adds the new columns once and never seeds", async () => {
    mockSql.length = 0;
    await runMigrations();
    const a = alters();
    expect(a).toEqual(
      expect.arrayContaining([
        "ALTER TABLE bills ADD COLUMN pointRate REAL DEFAULT 0;",
        "ALTER TABLE bills ADD COLUMN footRate REAL DEFAULT 0;",
        "ALTER TABLE bill_areas ADD COLUMN repeatCount INTEGER DEFAULT 1;",
        "ALTER TABLE bill_items ADD COLUMN kind TEXT DEFAULT 'point';",
        "ALTER TABLE bill_catalog_items ADD COLUMN kind TEXT DEFAULT 'point';",
      ]),
    );
    expect(mockSql.some((s) => s.includes("INSERT OR IGNORE INTO bill_catalog_items"))).toBe(false);
    expect(mockSql.some((s) => s.includes("INSERT OR IGNORE INTO bill_templates"))).toBe(false);
  });

  it("is idempotent when the columns already exist", async () => {
    Object.assign(mockCols, {
      bills: ["pointRate", "footRate", "docType", "sourceId"],
      bill_areas: ["repeatCount"],
      bill_items: ["kind", "feet", "groupLabel", "noteText"],
      bill_catalog_items: ["kind"],
    });
    mockSql.length = 0;
    await runMigrations();
    expect(alters()).toEqual([]);
  });
});

describe("migration 10", () => {
  it("adds docType/sourceId and backfills line rates from bill rates; idempotent", async () => {
    for (const k of Object.keys(mockCols)) delete mockCols[k];
    mockSql.length = 0;
    await runMigrations();
    expect(alters()).toEqual(
      expect.arrayContaining([
        "ALTER TABLE bills ADD COLUMN docType TEXT DEFAULT 'bill';",
        "ALTER TABLE bills ADD COLUMN sourceId TEXT;",
      ]),
    );
    const upd = mockSql.filter((s) => s.startsWith("UPDATE bill_items SET rate"));
    expect(upd).toHaveLength(2);
    expect(upd[0]).toContain("pointRate");
    expect(upd[0]).toContain("rate = 0");
    expect(upd[1]).toContain("footRate");

    Object.assign(mockCols, { bills: ["pointRate", "footRate", "docType", "sourceId"], bill_areas: ["repeatCount"], bill_items: ["kind", "feet", "groupLabel", "noteText"], bill_catalog_items: ["kind"] });
    mockSql.length = 0;
    await runMigrations();
    expect(alters()).toEqual([]);
  });
});
