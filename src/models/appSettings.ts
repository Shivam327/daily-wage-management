export type ThemePreference = "system" | "light" | "dark";

export interface AppSettings {
  id: string;
  ownerName: string;
  themePreference: ThemePreference;
  createdAt: string;
  updatedAt: string;
}


