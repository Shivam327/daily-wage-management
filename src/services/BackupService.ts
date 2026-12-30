import type { BackupEnvelope } from "@/models";
import { BackupRepository } from "@/repositories";
import { useAppStore } from "@/store/appStore";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

const BACKUP_VERSION = 1;

export const BackupService = {
  async createBackupEnvelope(): Promise<BackupEnvelope> {
    const payload = await BackupRepository.getFullBackupPayload();
    return {
      version: BACKUP_VERSION,
      createdAt: new Date().toISOString(),
      payload,
    };
  },

  async exportBackupToJsonFile(): Promise<void> {
    const envelope = await this.createBackupEnvelope();
    const json = JSON.stringify(envelope, null, 2);
    const timestamp = new Date().toISOString().replace(/[:.-]/g, "");
    const file = new File(Paths.cache, `contracting-backup-${timestamp}.json`);

    await file.write(json);

    try {
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri, {
          mimeType: "application/json",
          dialogTitle: "Export business backup",
        });
      }
    } finally {
      // Backup holds all business data; don't leave a copy on disk.
      try {
        file.delete();
      } catch {}
    }
  },

  async importBackupFromJsonFile(fileUri: string): Promise<void> {
    const file = new File(fileUri);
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
