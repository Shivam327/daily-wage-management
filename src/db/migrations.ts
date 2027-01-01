import { DEFAULT_SITE_TYPES } from "@/constants/siteTypes";
import {
  DEFAULT_BILL_CATALOG,
  DEFAULT_BILL_TEMPLATES,
  LEGACY_BILL_CATALOG_IDS,
} from "@/constants/billCatalog";
import { db, executeSql } from "./database";

const SCHEMA_VERSION_KEY = "schema_version";

const ensureMetaTable = (): Promise<void> =>
  new Promise((resolve, reject) => {
    try {
      const statement = db.prepareSync(
        "CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);",
      );
      statement.executeSync([]);
      resolve();
    } catch (error) {
      console.error("Failed to create meta table", error);
      reject(error);
    }
  });

const getCurrentVersion = async (): Promise<number> => {
  await ensureMetaTable();
  const result = await executeSql<any>(
    "SELECT value FROM meta WHERE key = ?;",
    [SCHEMA_VERSION_KEY],
  );
  const row = result.rows.item?.(0);
  if (!row) return 0;
  const parsed = parseInt(row.value, 10);
  return Number.isNaN(parsed) ? 0 : parsed;
};

const setCurrentVersion = async (version: number): Promise<void> => {
  await executeSql("INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?);", [
    SCHEMA_VERSION_KEY,
    String(version),
  ]);
};

// Not re-entrant: never call a method that opens its own transaction from inside fn.
export const inTransaction = async <T = void>(fn: () => Promise<T>): Promise<T> => {
  await executeSql("BEGIN;");
  try {
    const result = await fn();
    await executeSql("COMMIT;");
    return result;
  } catch (error) {
    // SQLite may already have rolled back; keep the original error.
    try {
      await executeSql("ROLLBACK;");
    } catch {}
    throw error;
  }
};

const addColumn = async (table: string, column: string, type: string) => {
  const info = await executeSql<any>(`PRAGMA table_info(${table});`);
  if (!info.rows._array.some((c: any) => c.name === column)) {
    await executeSql(`ALTER TABLE ${table} ADD COLUMN ${column} ${type};`);
  }
};

const runInitialSchema = async () => {
  // app_settings - single row for global app preferences
  await executeSql(
    `CREATE TABLE IF NOT EXISTS app_settings (
      id TEXT PRIMARY KEY NOT NULL,
      ownerName TEXT NOT NULL,
      themePreference TEXT NOT NULL,
      whatsappMessageStyle TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );`,
  );

  // site_types
  await executeSql(
    `CREATE TABLE IF NOT EXISTS site_types (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL UNIQUE,
      isDefault INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );`,
  );

  // workers
  await executeSql(
    `CREATE TABLE IF NOT EXISTS workers (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      dailyWage REAL NOT NULL,
      notes TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );`,
  );
  await executeSql(
    "CREATE INDEX IF NOT EXISTS idx_workers_name ON workers (name);",
  );

  // sites
  await executeSql(
    `CREATE TABLE IF NOT EXISTS sites (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      clientName TEXT NOT NULL,
      clientPhone TEXT,
      address TEXT,
      siteTypeId TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      startDate TEXT,
      endDate TEXT,
      contractAmount REAL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      FOREIGN KEY (siteTypeId) REFERENCES site_types (id) ON DELETE RESTRICT
    );`,
  );
  await executeSql(
    "CREATE INDEX IF NOT EXISTS idx_sites_status_createdAt ON sites (status, createdAt);",
  );

  // attendance
  await executeSql(
    `CREATE TABLE IF NOT EXISTS attendance (
      id TEXT PRIMARY KEY NOT NULL,
      workerId TEXT NOT NULL,
      siteId TEXT NOT NULL,
      date TEXT NOT NULL,
      status TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      FOREIGN KEY (workerId) REFERENCES workers (id) ON DELETE CASCADE,
      FOREIGN KEY (siteId) REFERENCES sites (id) ON DELETE CASCADE
    );`,
  );
  await executeSql(
    "CREATE UNIQUE INDEX IF NOT EXISTS idx_attendance_worker_site_date ON attendance (workerId, siteId, date);",
  );
  await executeSql(
    "CREATE INDEX IF NOT EXISTS idx_attendance_site_date ON attendance (siteId, date);",
  );
  // Home / Attendance filter by date alone; no other attendance index leads with date.
  await executeSql(
    "CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance (date);",
  );

  // site_income
  await executeSql(
    `CREATE TABLE IF NOT EXISTS site_income (
      id TEXT PRIMARY KEY NOT NULL,
      siteId TEXT NOT NULL,
      amount REAL NOT NULL,
      date TEXT NOT NULL,
      month TEXT NOT NULL,
      description TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      FOREIGN KEY (siteId) REFERENCES sites (id) ON DELETE CASCADE
    );`,
  );
  await executeSql(
    "CREATE INDEX IF NOT EXISTS idx_site_income_site_month ON site_income (siteId, month);",
  );
  await executeSql(
    "CREATE INDEX IF NOT EXISTS idx_site_income_month ON site_income (month);",
  );

  // site_expenses
  await executeSql(
    `CREATE TABLE IF NOT EXISTS site_expenses (
      id TEXT PRIMARY KEY NOT NULL,
      siteId TEXT NOT NULL,
      amount REAL NOT NULL,
      date TEXT NOT NULL,
      month TEXT NOT NULL,
      description TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      FOREIGN KEY (siteId) REFERENCES sites (id) ON DELETE CASCADE
    );`,
  );
  await executeSql(
    "CREATE INDEX IF NOT EXISTS idx_site_expenses_site_month ON site_expenses (siteId, month);",
  );
  await executeSql(
    "CREATE INDEX IF NOT EXISTS idx_site_expenses_month ON site_expenses (month);",
  );

  // worker_payments
  await executeSql(
    `CREATE TABLE IF NOT EXISTS worker_payments (
      id TEXT PRIMARY KEY NOT NULL,
      workerId TEXT NOT NULL,
      siteId TEXT,
      amount REAL NOT NULL,
      date TEXT NOT NULL,
      month TEXT NOT NULL,
      description TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      FOREIGN KEY (workerId) REFERENCES workers (id) ON DELETE CASCADE,
      FOREIGN KEY (siteId) REFERENCES sites (id) ON DELETE SET NULL
    );`,
  );
  await executeSql(
    "CREATE INDEX IF NOT EXISTS idx_worker_payments_worker_month ON worker_payments (workerId, month);",
  );
  await executeSql(
    "CREATE INDEX IF NOT EXISTS idx_worker_payments_site_month ON worker_payments (siteId, month);",
  );
  await executeSql(
    "CREATE INDEX IF NOT EXISTS idx_worker_payments_month ON worker_payments (month);",
  );

  // billing tables (site_income.billId + seed are added by migration 8)
  await executeSql(
    `CREATE TABLE IF NOT EXISTS bills (
      id TEXT PRIMARY KEY NOT NULL,
      siteId TEXT NOT NULL,
      billNumber TEXT NOT NULL UNIQUE,
      title TEXT,
      billDate TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft',
      notes TEXT,
      pdfUri TEXT,
      sentAt TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      FOREIGN KEY (siteId) REFERENCES sites (id) ON DELETE CASCADE
    );`,
  );
  await executeSql(
    "CREATE INDEX IF NOT EXISTS idx_bills_site_date ON bills (siteId, billDate);",
  );
  await executeSql(
    `CREATE TABLE IF NOT EXISTS bill_areas (
      id TEXT PRIMARY KEY NOT NULL,
      billId TEXT NOT NULL,
      name TEXT NOT NULL,
      sortOrder INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (billId) REFERENCES bills (id) ON DELETE CASCADE
    );`,
  );
  await executeSql(
    "CREATE INDEX IF NOT EXISTS idx_bill_areas_bill ON bill_areas (billId);",
  );
  await executeSql(
    `CREATE TABLE IF NOT EXISTS bill_items (
      id TEXT PRIMARY KEY NOT NULL,
      billId TEXT NOT NULL,
      areaId TEXT NOT NULL,
      name TEXT NOT NULL,
      unit TEXT NOT NULL,
      qty REAL NOT NULL,
      rate REAL NOT NULL,
      amount REAL NOT NULL,
      sortOrder INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (billId) REFERENCES bills (id) ON DELETE CASCADE
    );`,
  );
  await executeSql(
    "CREATE INDEX IF NOT EXISTS idx_bill_items_bill_area ON bill_items (billId, areaId);",
  );
  await executeSql(
    `CREATE TABLE IF NOT EXISTS bill_catalog_items (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      unit TEXT NOT NULL,
      defaultRate REAL NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );`,
  );
  await executeSql(
    `CREATE TABLE IF NOT EXISTS bill_templates (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      sortOrder INTEGER NOT NULL DEFAULT 0
    );`,
  );
  await executeSql(
    `CREATE TABLE IF NOT EXISTS bill_template_items (
      id TEXT PRIMARY KEY NOT NULL,
      templateId TEXT NOT NULL,
      name TEXT NOT NULL,
      kind TEXT NOT NULL DEFAULT 'point',
      groupLabel TEXT,
      sortOrder INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (templateId) REFERENCES bill_templates (id) ON DELETE CASCADE
    );`,
  );
  await executeSql(
    "CREATE INDEX IF NOT EXISTS idx_bill_template_items_template ON bill_template_items (templateId);",
  );

  // seed site type defaults
  const now = new Date().toISOString();
  for (const siteType of DEFAULT_SITE_TYPES) {
    await executeSql(
      `INSERT OR IGNORE INTO site_types (id, name, isDefault, createdAt, updatedAt)
       VALUES (?, ?, 1, ?, ?);`,
      [siteType.id, siteType.name, now, now],
    );
  }

  // Remove legacy defaultHomeTab column. SQLite can't DROP COLUMN, so rebuild atomically.
  const columns = (await executeSql<any>("PRAGMA table_info(app_settings);"))
    .rows._array;
  if (columns.some((col: any) => col.name === "defaultHomeTab")) {
    await inTransaction(async () => {
      await executeSql(`CREATE TABLE app_settings_new (
        id TEXT PRIMARY KEY NOT NULL,
        ownerName TEXT NOT NULL,
        themePreference TEXT NOT NULL,
        whatsappMessageStyle TEXT NOT NULL,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      );`);
      await executeSql(`INSERT INTO app_settings_new
        (id, ownerName, themePreference, whatsappMessageStyle, createdAt, updatedAt)
        SELECT id, ownerName, themePreference, whatsappMessageStyle, createdAt, updatedAt
        FROM app_settings;`);
      await executeSql(`DROP TABLE app_settings;`);
      await executeSql(`ALTER TABLE app_settings_new RENAME TO app_settings;`);
    });
  }

  // sync_queue (legacy table kept for backward compatibility; no longer used)
};

// Migration 2 is no longer needed - all schema changes are in runInitialSchema
const runMigration2 = async (): Promise<void> => {
  // No-op
};

const runMigration3 = async (): Promise<void> => {
  // No-op
};

const runMigration4 = async (): Promise<void> => {
  await executeSql("DROP TABLE IF EXISTS payment_records;");
  await executeSql("DROP TABLE IF EXISTS pledges;");
  await executeSql("DROP TABLE IF EXISTS occasions;");
  await executeSql("DROP TABLE IF EXISTS donors;");
  await executeSql("DROP TABLE IF EXISTS occasion_expenses;");
  await executeSql("DROP TABLE IF EXISTS audit_log;");
};

const runMigration5 = async (): Promise<void> => {
  await addColumn("site_expenses", "category", "TEXT");
  await addColumn("site_income", "paymentMode", "TEXT");
  await addColumn("worker_payments", "paymentMode", "TEXT");
};

const runMigration6 = async (): Promise<void> => {
  await addColumn("site_income", "paymentType", "TEXT");
  await addColumn("worker_payments", "paymentType", "TEXT");
};

const runMigration7 = async (): Promise<void> => {
  const info = await executeSql<any>("PRAGMA table_info(attendance);");
  if (info.rows._array.some((c: any) => c.name === "wage")) return;
  await executeSql("ALTER TABLE attendance ADD COLUMN wage REAL;");
  await executeSql(
    "UPDATE attendance SET wage = (SELECT dailyWage FROM workers WHERE workers.id = attendance.workerId);",
  );
  await executeSql("DELETE FROM attendance WHERE status = 'absent';");
};

const runMigration8 = async (): Promise<void> => {
  // tables are created in runInitialSchema (CREATE TABLE IF NOT EXISTS)
  await addColumn("site_income", "billId", "TEXT");
  await executeSql(
    "CREATE INDEX IF NOT EXISTS idx_site_income_billId ON site_income (billId);",
  );
  const now = new Date().toISOString();
  // original generic starter rows; migration 9 swaps them for the real catalogue if untouched
  for (const id of LEGACY_BILL_CATALOG_IDS) {
    await executeSql(
      `INSERT OR IGNORE INTO bill_catalog_items (id, name, unit, defaultRate, createdAt, updatedAt)
       VALUES (?, ?, 'pcs', 0, ?, ?);`,
      [id, id.replace("bill-catalog-", ""), now, now],
    );
  }
};

const countRows = async (table: string): Promise<number> =>
  (await executeSql<any>(`SELECT COUNT(*) AS n FROM ${table};`)).rows._array?.[0]?.n ?? 0;

// Opt-in electrical starter pack (BillService.applyElectricalStarter); idempotent via deterministic ids.
// Returns how many rows were actually inserted.
export const seedBillCatalogV2 = async (): Promise<number> => {
  const before = await countRows("bill_catalog_items");
  const now = new Date().toISOString();
  for (const { id, name, kind } of DEFAULT_BILL_CATALOG) {
    await executeSql(
      `INSERT OR IGNORE INTO bill_catalog_items (id, name, kind, unit, defaultRate, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, 0, ?, ?);`,
      [id, name, kind, kind === "foot" ? "ft" : "point", now, now],
    );
  }
  return (await countRows("bill_catalog_items")) - before;
};

// Returns how many templates were actually inserted (lines of a restored template come with it).
export const seedBillTemplates = async (): Promise<number> => {
  const before = await countRows("bill_templates");
  for (const t of DEFAULT_BILL_TEMPLATES) {
    await executeSql("INSERT OR IGNORE INTO bill_templates (id, name, sortOrder) VALUES (?, ?, ?);", [
      t.id,
      t.name,
      t.sortOrder,
    ]);
    for (const i of t.items) {
      await executeSql(
        `INSERT OR IGNORE INTO bill_template_items (id, templateId, name, kind, groupLabel, sortOrder)
         VALUES (?, ?, ?, ?, ?, ?);`,
        [i.id, t.id, i.name, i.kind, i.groupLabel, i.sortOrder],
      );
    }
  }
  return (await countRows("bill_templates")) - before;
};

const runMigration9 = async (): Promise<void> => {
  // bill/template tables are created in runInitialSchema (CREATE TABLE IF NOT EXISTS)
  await addColumn("bills", "pointRate", "REAL DEFAULT 0");
  await addColumn("bills", "footRate", "REAL DEFAULT 0");
  await addColumn("bill_areas", "repeatCount", "INTEGER DEFAULT 1");
  await addColumn("bill_items", "kind", "TEXT DEFAULT 'point'");
  await addColumn("bill_items", "feet", "REAL");
  await addColumn("bill_items", "groupLabel", "TEXT");
  await addColumn("bill_items", "noteText", "TEXT");
  await addColumn("bill_catalog_items", "kind", "TEXT DEFAULT 'point'");
  await executeSql("UPDATE bill_items SET kind = 'point' WHERE kind IS NULL;");
  // drop the first-cut generic starter rows only if the owner never edited them
  for (const id of LEGACY_BILL_CATALOG_IDS) {
    await executeSql("DELETE FROM bill_catalog_items WHERE id = ? AND updatedAt = createdAt;", [id]);
  }
  // No forced seeding: the electrical pack is opt-in. A device that already holds
  // catalogue rows (edited first-cut data) counts as having chosen.
  const left = await executeSql<any>("SELECT COUNT(*) AS n FROM bill_catalog_items;");
  if ((left.rows._array?.[0]?.n ?? 0) > 0) {
    await executeSql("INSERT OR REPLACE INTO meta (key, value) VALUES ('billStarterChosen', '1');");
  }
};

const runMigration10 = async (): Promise<void> => {
  await addColumn("bills", "docType", "TEXT DEFAULT 'bill'");
  await addColumn("bills", "sourceId", "TEXT");
  await executeSql("UPDATE bills SET docType = 'bill' WHERE docType IS NULL;");
  // per-line rates replace bill-level rates: copy them onto lines that have none (totals unchanged)
  await executeSql(
    "UPDATE bill_items SET rate = COALESCE((SELECT pointRate FROM bills WHERE bills.id = bill_items.billId), 0) WHERE (rate IS NULL OR rate = 0) AND (kind = 'point' OR kind IS NULL);",
  );
  await executeSql(
    "UPDATE bill_items SET rate = COALESCE((SELECT footRate FROM bills WHERE bills.id = bill_items.billId), 0) WHERE (rate IS NULL OR rate = 0) AND kind = 'foot';",
  );
};

// Bill payments carry the bill number in their description so Income rows show which bill they paid.
const runMigration11 = async (): Promise<void> => {
  await executeSql(
    "UPDATE site_income SET description = 'Payment for ' || (SELECT billNumber FROM bills WHERE bills.id = site_income.billId) WHERE billId IS NOT NULL AND (description IS NULL OR description = '') AND EXISTS (SELECT 1 FROM bills WHERE bills.id = site_income.billId);",
  );
};

// Append new migrations here; version = index + 1.
const MIGRATIONS: (() => Promise<void>)[] = [
  async () => {}, // 1: initial schema (runInitialSchema)
  runMigration2,
  runMigration3,
  runMigration4,
  runMigration5,
  runMigration6,
  runMigration7,
  runMigration8,
  runMigration9,
  runMigration10,
  runMigration11,
];

export const runMigrations = async (): Promise<void> => {
  const currentVersion = await getCurrentVersion();

  // Always run initial schema - it uses CREATE TABLE IF NOT EXISTS so it's safe
  // and picks up any new tables.
  await runInitialSchema();

  for (let v = currentVersion + 1; v <= MIGRATIONS.length; v += 1) {
    await inTransaction(async () => {
      await MIGRATIONS[v - 1]();
      await setCurrentVersion(v);
    });
  }
};
