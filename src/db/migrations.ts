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

  // seed site type defaults
  const defaultSiteTypes: readonly { id: string; name: string }[] = [
    { id: "site-type-interior", name: "Interior" },
    { id: "site-type-building", name: "Building" },
    { id: "site-type-renovation", name: "Renovation" },
    { id: "site-type-maintenance", name: "Maintenance" },
  ];
  const now = new Date().toISOString();
  for (const siteType of defaultSiteTypes) {
    await executeSql(
      `INSERT OR IGNORE INTO site_types (id, name, isDefault, createdAt, updatedAt)
       VALUES (?, ?, 1, ?, ?);`,
      [siteType.id, siteType.name, now, now],
    );
  }

  // Migration: Remove defaultHomeTab column if it exists
  // SQLite doesn't support DROP COLUMN, so we recreate the table
  try {
    const checkRes = await executeSql<any>("PRAGMA table_info(app_settings);");
    const columns = checkRes.rows?._array || [];
    const hasDefaultHomeTab = columns.some(
      (col: any) => col.name === "defaultHomeTab",
    );

    if (hasDefaultHomeTab) {
      // Recreate table without defaultHomeTab
      await executeSql(`CREATE TABLE IF NOT EXISTS app_settings_new (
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
    }
  } catch (error) {
    // Migration failed, but continue - table might not exist yet
    console.warn("Migration to remove defaultHomeTab failed:", error);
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
  await executeSql("ALTER TABLE site_expenses ADD COLUMN category TEXT;");
  await executeSql("ALTER TABLE site_income ADD COLUMN paymentMode TEXT;");
  await executeSql("ALTER TABLE worker_payments ADD COLUMN paymentMode TEXT;");
};

const runMigration6 = async (): Promise<void> => {
  await executeSql("ALTER TABLE site_income ADD COLUMN paymentType TEXT;");
  await executeSql("ALTER TABLE worker_payments ADD COLUMN paymentType TEXT;");
};

export const runMigrations = async (): Promise<void> => {
  const currentVersion = await getCurrentVersion();
  let targetVersion = currentVersion;

  // Always run initial schema - it uses CREATE TABLE IF NOT EXISTS so it's safe
  // This ensures all tables and indexes are created with the latest schema
  // We run it every time to catch any new tables that were added
  await runInitialSchema();

  if (currentVersion < 1) {
    targetVersion = 1;
  }

  if (currentVersion < 2) {
    await runMigration2();
    targetVersion = 2;
  }

  if (currentVersion < 3) {
    await runMigration3();
    targetVersion = 3;
  }

  if (currentVersion < 4) {
    await runMigration4();
    targetVersion = 4;
  }

  if (currentVersion < 5) {
    await runMigration5();
    targetVersion = 5;
  }

  if (currentVersion < 6) {
    await runMigration6();
    targetVersion = 6;
  }

  // Update version if it changed
  if (targetVersion !== currentVersion) {
    await setCurrentVersion(targetVersion);
  }
};
