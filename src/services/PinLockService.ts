import { MetaRepository } from "@/repositories";
import * as Crypto from "expo-crypto";

const PIN_ENABLED_KEY = "pinEnabled";
const MAX_LOCK_MS = 2 * 60 * 60 * 1000;
const PIN_CODE_KEY = "pinCode";
const FAILS_KEY = "pinFailedAttempts";
const LOCKED_UNTIL_KEY = "pinLockedUntil";
const MAX_FREE_ATTEMPTS = 5;
const BASE_LOCK_MS = 30_000;

const hash = (salt: string, pin: string) =>
  Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, salt + pin);

const hashPin = async (pin: string) => {
  const bytes = await Crypto.getRandomBytesAsync(16);
  const salt = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${salt}:${await hash(salt, pin)}`;
};

export type VerifyResult =
  | { ok: true }
  | { ok: false; lockedForMs: number };

export const PinLockService = {
  async isEnabled(): Promise<boolean> {
    const value = await MetaRepository.getValue(PIN_ENABLED_KEY);
    return value === "true";
  },

  async setEnabled(enabled: boolean): Promise<void> {
    await MetaRepository.setValue(PIN_ENABLED_KEY, enabled ? "true" : "false");
  },

  async setPin(pin: string): Promise<void> {
    const trimmed = pin.trim();
    if (!/^\d{4,6}$/.test(trimmed)) throw new Error("PIN must be 4 to 6 digits");
    await MetaRepository.setValue(PIN_CODE_KEY, await hashPin(trimmed));
    await this.resetAttempts();
    await this.setEnabled(true);
  },

  async clearPin(): Promise<void> {
    await MetaRepository.setValue(PIN_CODE_KEY, "");
    await this.resetAttempts();
    await this.setEnabled(false);
  },

  async resetAttempts(): Promise<void> {
    await MetaRepository.setValue(FAILS_KEY, "0");
    await MetaRepository.setValue(LOCKED_UNTIL_KEY, "0");
  },

  async verifyPin(pin: string): Promise<VerifyResult> {
    const lockedFor =
      Number((await MetaRepository.getValue(LOCKED_UNTIL_KEY)) ?? 0) - Date.now();
    // clamp: a device clock set far back must not lock the user out for good
    if (lockedFor > 0 && lockedFor <= MAX_LOCK_MS) return { ok: false, lockedForMs: lockedFor };

    const stored = (await MetaRepository.getValue(PIN_CODE_KEY)) ?? "";
    // no PIN stored (e.g. crash between enabling and saving): do not lock the user out
    if (!stored) return { ok: true };
    const trimmed = pin.trim();
    let match = false;
    if (stored.includes(":")) {
      const [salt, digest] = stored.split(":");
      match = (await hash(salt, trimmed)) === digest;
    } else if (stored) {
      // legacy plaintext PIN: upgrade to salted hash on first correct entry
      match = trimmed === stored;
      if (match) await MetaRepository.setValue(PIN_CODE_KEY, await hashPin(trimmed));
    }

    if (match) {
      await this.resetAttempts();
      return { ok: true };
    }
    const fails = Number((await MetaRepository.getValue(FAILS_KEY)) ?? 0) + 1;
    await MetaRepository.setValue(FAILS_KEY, String(fails));
    let ms = 0;
    if (fails >= MAX_FREE_ATTEMPTS) {
      // 30s, 60s, 120s... capped at ~1h
      ms = BASE_LOCK_MS * 2 ** Math.min(fails - MAX_FREE_ATTEMPTS, 7);
      await MetaRepository.setValue(LOCKED_UNTIL_KEY, String(Date.now() + ms));
    }
    return { ok: false, lockedForMs: ms };
  },
};
