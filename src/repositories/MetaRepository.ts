import { executeSql } from "@/db/database";

export const MetaRepository = {
  async getValue(key: string): Promise<string | null> {
    const res = await executeSql<any>("SELECT value FROM meta WHERE key = ?;", [
      key,
    ]);
    const rows = (res as any).rows;
    if (!rows || rows.length === 0) return null;
    const row = rows.item ? rows.item(0) : (rows as any)._array?.[0];
    return row?.value ?? null;
  },

  async setValue(key: string, value: string): Promise<void> {
    await executeSql(
      "INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?);",
      [key, value]
    );
  },
};
