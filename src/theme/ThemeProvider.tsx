import React, { createContext, useContext, useEffect, useState } from "react";
import { Appearance } from "react-native";
import { executeSql } from "@/db/database";
import { darkTheme, lightTheme, Theme, ThemeName } from "./theme";

type EffectiveThemeName = "system" | ThemeName;

type ThemeContextValue = {
  theme: Theme;
  themeName: EffectiveThemeName;
  setThemeName: (name: EffectiveThemeName) => void;
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

const THEME_KEY = "ui_theme_preference";

const getStoredThemeName = async (): Promise<EffectiveThemeName> => {
  try {
    const res = await executeSql<any>("SELECT value FROM meta WHERE key = ?;", [
      THEME_KEY,
    ]);
    const rows = (res as any).rows;
    if (!rows || rows.length === 0) return "system";
    const row = rows.item ? rows.item(0) : (rows as any)._array?.[0];
    if (!row?.value) return "system";
    if (
      row.value === "light" ||
      row.value === "dark" ||
      row.value === "system"
    ) {
      return row.value;
    }
    return "system";
  } catch {
    return "system";
  }
};

const setStoredThemeName = async (name: EffectiveThemeName) => {
  try {
    await executeSql(
      "INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?);",
      [THEME_KEY, name]
    );
  } catch {
    // ignore
  }
};

const resolveTheme = (pref: EffectiveThemeName): Theme => {
  const systemScheme =
    Appearance.getColorScheme() === "dark" ? "dark" : "light";
  const effectiveName: ThemeName =
    pref === "system" ? (systemScheme as ThemeName) : pref;
  return effectiveName === "dark" ? darkTheme : lightTheme;
};

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [themeName, setThemeNameState] = useState<EffectiveThemeName>("system");
  const [theme, setTheme] = useState<Theme>(resolveTheme("system"));

  useEffect(() => {
    getStoredThemeName().then((stored) => {
      setThemeNameState(stored);
      setTheme(resolveTheme(stored));
    });
    const sub = Appearance.addChangeListener(() => {
      setTheme((current) => {
        // Re-resolve only when in system mode
        return resolveTheme(themeName);
      });
    });
    return () => sub.remove();
  }, [themeName]);

  const handleSetThemeName = (name: EffectiveThemeName) => {
    setThemeNameState(name);
    setTheme(resolveTheme(name));
    setStoredThemeName(name);
  };

  return (
    <ThemeContext.Provider
      value={{ theme, themeName, setThemeName: handleSetThemeName }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useAppTheme = (): ThemeContextValue => {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useAppTheme must be used within ThemeProvider");
  }
  return ctx;
};
