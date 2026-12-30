import type {
  AppSettings,
  ThemePreference,
} from "@/models";
import { executeSql } from "@/db/database";

const SETTINGS_SINGLETON_ID = "app_settings_singleton";
const tableName = "app_settings";
const baseQuery = `SELECT * FROM ${tableName}`;

export type AppSettingsPayload = {
  ownerName: string;
  themePreference: ThemePreference;
};

export const SettingsRepository = {
  async getSettings(): Promise<AppSettings | null> {
    const res = await executeSql<any>(`${baseQuery} WHERE id = ?;`, [
      SETTINGS_SINGLETON_ID,
    ]);
    const rows = (res as any).rows;
    if (!rows || rows.length === 0) return null;
    const row = rows.item ? rows.item(0) : rows._array?.[0];
    if (!row) return null;

    const settings: AppSettings = {
      id: row.id,
      ownerName: row.ownerName,
      themePreference: row.themePreference as ThemePreference,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };

    return settings;
  },

  async saveSettings(payload: AppSettingsPayload): Promise<void> {
    const now = new Date().toISOString();
    await executeSql(
      `INSERT OR REPLACE INTO ${tableName} (
        id,
        ownerName,
        themePreference,
        whatsappMessageStyle,
        createdAt,
        updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?);`,
      [
        SETTINGS_SINGLETON_ID,
        payload.ownerName,
        payload.themePreference,
        "short",
        now,
        now,
      ],
    );
  },

  async updateSettings(partial: Partial<AppSettingsPayload>): Promise<void> {
    const existing = await this.getSettings();
    if (!existing) {
      // If no settings yet, create them with defaults plus partial
      const now = new Date().toISOString();
      const defaults: AppSettingsPayload = {
        ownerName: partial.ownerName ?? "",
        themePreference: partial.themePreference ?? "system",
      };
      await executeSql(
        `INSERT OR REPLACE INTO ${tableName} (
          id,
          ownerName,
          themePreference,
          whatsappMessageStyle,
          createdAt,
          updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?);`,
        [
          SETTINGS_SINGLETON_ID,
          defaults.ownerName,
          defaults.themePreference,
          "short",
          now,
          now,
        ],
      );
      return;
    }

    const now = new Date().toISOString();
    const updated: AppSettingsPayload = {
      ownerName: partial.ownerName ?? existing.ownerName,
      themePreference: partial.themePreference ?? existing.themePreference,
    };

    await executeSql(
      `UPDATE ${tableName} SET
        ownerName = ?,
        themePreference = ?,
        updatedAt = ?
      WHERE id = ?;`,
      [
        updated.ownerName,
        updated.themePreference,
        now,
        SETTINGS_SINGLETON_ID,
      ],
    );
  },
};
