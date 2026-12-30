import { MetaRepository } from "@/repositories";

const PIN_ENABLED_KEY = "pinEnabled";
const PIN_CODE_KEY = "pinCode";

export const PinLockService = {
  async isEnabled(): Promise<boolean> {
    const value = await MetaRepository.getValue(PIN_ENABLED_KEY);
    return value === "true";
  },

  async setEnabled(enabled: boolean): Promise<void> {
    await MetaRepository.setValue(PIN_ENABLED_KEY, enabled ? "true" : "false");
  },

  async getPin(): Promise<string | null> {
    return MetaRepository.getValue(PIN_CODE_KEY);
  },

  async setPin(pin: string): Promise<void> {
    const trimmed = pin.trim();
    if (!trimmed) return;
    await MetaRepository.setValue(PIN_CODE_KEY, trimmed);
    await this.setEnabled(true);
  },

  async clearPin(): Promise<void> {
    await MetaRepository.setValue(PIN_CODE_KEY, "");
    await this.setEnabled(false);
  },
};
