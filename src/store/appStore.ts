import { SiteTypeRepository } from "@/repositories";
import { getCurrentMonth } from "@/utils/date";
import { create } from "zustand";

type AppState = {
  currentMonth: string;
  lastLoadedAt: string | null;
  lastError: string | null;
  loadContractingData: () => Promise<void>;
  setCurrentMonth: (month: string) => Promise<void>;
  clearError: () => void;
};

export const useAppStore = create<AppState>((set, get) => ({
  currentMonth: getCurrentMonth(),
  lastLoadedAt: null,
  lastError: null,
  loadContractingData: async () => {
    try {
      await SiteTypeRepository.seedDefaults();
      set({
        lastLoadedAt: new Date().toISOString(),
        lastError: null,
      });
    } catch (error) {
      console.error("loadContractingData failed", error);
      set({ lastError: "Could not load contracting data." });
    }
  },
  setCurrentMonth: async (month: string) => {
    try {
      set({ currentMonth: month, lastError: null });
      await get().loadContractingData();
    } catch (error) {
      console.error("setCurrentMonth failed", error);
      set({ lastError: "Could not load data for this month." });
    }
  },
  clearError: () => set({ lastError: null }),
}));
