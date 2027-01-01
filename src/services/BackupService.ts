import type { BackupEnvelope } from "@/models";
import { BackupRepository } from "@/repositories";
import { MetaRepository } from "@/repositories/MetaRepository";
import { useAppStore } from "@/store/appStore";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { saveToDevice, type DeliverMode } from "./FileSaveService";

const BACKUP_VERSION = 1;
const LAST_BACKUP_KEY = "lastBackupAt";

export const BackupService = {
  async getLastBackupAt(): Promise<string | null> {
    return MetaRepository.getValue(LAST_BACKUP_KEY);
  },

  async createBackupEnvelope(): Promise<BackupEnvelope> {
    const payload = await BackupRepository.getFullBackupPayload();
    return {
      version: BACKUP_VERSION,
      createdAt: new Date().toISOString(),
      payload,
    };
  },

  // Returns the folder name when saved, null when shared or the save was cancelled.
  async exportBackupToJsonFile(mode: DeliverMode = "share"): Promise<string | null> {
    const envelope = await this.createBackupEnvelope();
    const json = JSON.stringify(envelope, null, 2);
    const timestamp = new Date().toISOString().replace(/[:.-]/g, "");
    const file = new File(Paths.cache, `contracting-backup-${timestamp}.json`);

    await file.write(json);

    try {
      let folder: string | null = null;
      if (mode === "save") {
        folder = await saveToDevice(file.uri, file.name, "application/json");
        if (!folder) return null;
      } else if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri, {
          mimeType: "application/json",
          dialogTitle: "Export business backup",
        });
      } else {
        return null;
      }
      // Local note only (not part of the backup file); the share sheet gives no "saved" signal, so for "share" this means "shared".
      await MetaRepository.setValue(LAST_BACKUP_KEY, new Date().toISOString());
      return folder;
    } finally {
      // Backup holds all business data; don't leave a copy on disk.
      try {
        file.delete();
      } catch {}
    }
  },

  async importBackupFromJsonFile(file: File): Promise<void> {
    const json = await file.text();
    const parsed = JSON.parse(json) as BackupEnvelope;

    if (!parsed || typeof parsed.version !== "number" || !parsed.payload) {
      throw new Error("Invalid backup file format");
    }

    if (parsed.version !== BACKUP_VERSION) {
      // For now, only support same version.
      throw new Error("Unsupported backup version");
    }

    await BackupRepository.restoreFromBackupPayload(parsed.payload);

    // Reload in-memory state so UI reflects restored data.
    const { loadContractingData } = useAppStore.getState();
    await loadContractingData();
  },
};
