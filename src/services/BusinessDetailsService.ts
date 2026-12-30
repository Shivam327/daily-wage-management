import { MetaRepository } from "@/repositories/MetaRepository";
import { OwnerProfileService } from "./OwnerProfileService";

export interface BusinessDetails {
  businessName: string;
  businessPhone: string;
  businessAddress: string;
  billNote: string;
  measure1Label: string;
  measure1Unit: string;
  measure2Label: string;
  measure2Unit: string;
}

export const MEASURE_DEFAULTS = {
  measure1Label: "Points",
  measure1Unit: "point",
  measure2Label: "Running ft",
  measure2Unit: "ft",
};
export type BillLabels = typeof MEASURE_DEFAULTS;
const STARTER_KEY = "billStarterChosen";

const TEXT_FIELDS = ["businessName", "businessPhone", "businessAddress", "billNote"] as const;
const MEASURE_FIELDS = ["measure1Label", "measure1Unit", "measure2Label", "measure2Unit"] as const;
const ALL_KEYS: string[] = [...TEXT_FIELDS, ...MEASURE_FIELDS, STARTER_KEY];

export const BusinessDetailsService = {
  async get(): Promise<BusinessDetails> {
    const out = { ...MEASURE_DEFAULTS } as BusinessDetails;
    for (const f of TEXT_FIELDS) out[f] = (await MetaRepository.getValue(f)) ?? "";
    for (const f of MEASURE_FIELDS) out[f] = (await MetaRepository.getValue(f))?.trim() || MEASURE_DEFAULTS[f];
    if (!out.businessName) out.businessName = (await OwnerProfileService.getOwnerName()) ?? "";
    return out;
  },

  async save(details: BusinessDetails): Promise<void> {
    for (const f of TEXT_FIELDS) await MetaRepository.setValue(f, (details[f] ?? "").trim());
    for (const f of MEASURE_FIELDS) await MetaRepository.setValue(f, (details[f] ?? "").trim() || MEASURE_DEFAULTS[f]);
  },

  async getLabels(): Promise<BillLabels> {
    const out = { ...MEASURE_DEFAULTS };
    for (const f of MEASURE_FIELDS) out[f] = (await MetaRepository.getValue(f))?.trim() || MEASURE_DEFAULTS[f];
    return out;
  },

  async isStarterChosen(): Promise<boolean> {
    return (await MetaRepository.getValue(STARTER_KEY)) === "1";
  },

  async setStarterChosen(): Promise<void> {
    await MetaRepository.setValue(STARTER_KEY, "1");
  },

  // Raw meta strings, for backup (no owner-name fallback).
  async exportAll(): Promise<Record<string, string>> {
    const out: Record<string, string> = {};
    for (const k of ALL_KEYS) {
      const v = await MetaRepository.getValue(k);
      if (v !== null) out[k] = v;
    }
    return out;
  },

  async importAll(map: Record<string, string> | undefined | null): Promise<void> {
    if (!map) return;
    for (const k of ALL_KEYS) if (typeof map[k] === "string") await MetaRepository.setValue(k, map[k]);
  },
};
