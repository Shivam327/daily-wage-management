import * as SQLite from "expo-sqlite";

// Using the synchronous openDatabaseSync API from expo-sqlite for compatibility
// across platforms. See: https://docs.expo.dev/versions/latest/sdk/sqlite/
// Bump DB_NAME if the schema changes in a breaking way and you are okay
// with starting from a fresh local database.
export const DB_NAME = "contractor-flow-v1.db";

export const db = SQLite.openDatabaseSync(DB_NAME);

// Enable foreign keys; WAL + NORMAL sync makes writes much cheaper and stays crash-safe.
try {
  db.execSync("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL;");
} catch (error) {
  console.error("Failed to set database pragmas", error);
}

export const executeSql = <T = any>(
  sql: string,
  params: (string | number | null)[] = []
): Promise<T> =>
  new Promise((resolve, reject) => {
    let statement: SQLite.SQLiteStatement | undefined;
    try {
      statement = db.prepareSync(sql);
      const result = statement.executeSync(params as any);
      // getAllSync returns an array of row objects; wrap it in a shape that
      // mimics the old expo-sqlite { rows: { length, item(), _array } } API
      // so existing mapRows helpers keep working.
       
      const rawRows: any[] = (result as any).getAllSync?.() ?? [];
      const rowsWrapper = {
        length: rawRows.length,
        item: (index: number) => rawRows[index],
        _array: rawRows,
      };
      resolve({ rows: rowsWrapper } as unknown as T);
    } catch (error) {
      console.error("SQL error", { sql, params, error });
      reject(error);
    } finally {
      statement?.finalizeSync();
    }
  });
