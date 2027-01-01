import { MetaRepository } from "@/repositories/MetaRepository";

const OWNER_NAME_KEY = "ownerName";

export const OwnerProfileService = {
  async getOwnerName(): Promise<string | null> {
    return MetaRepository.getValue(OWNER_NAME_KEY);
  },

  async setOwnerName(name: string): Promise<void> {
    const trimmed = name.trim();
    if (!trimmed) return;
    await MetaRepository.setValue(OWNER_NAME_KEY, trimmed);
  },
};
