// src/app/providers/ThemeProvider.tsx
"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  applyResponsiveUiScale,
  UI_SCALE_EVENT,
} from "../utils/uiScale";

export type ThemeMode = "light" | "dark";
export type ThemePalette =
  | "cyan"
  | "blue"
  | "emerald"
  | "violet"
  | "rose"
  | "ocean"
  | "orange"
  | "grape"
  | "pink"
  | "mint"
  | "amber"
  | "crimson"
  | "indigo"
  | "teal"
  | "gold";
export type AppFontFamily =
  | "vazir"
  | "tahoma"
  | "system"
  | "inter"
  | "roboto"
  | "poppins"
  | "lato"
  | "montserrat"
  | "vazirCode"
  | "shabnam"
  | "samim";
export type AppFontScale = "compact" | "normal" | "comfortable";
export type AppTextTone = "default" | "highContrast" | "soft";

export const themePalettes: {
  value: ThemePalette;
  label: string;
  icon: string;
  color: string;
}[] = [
  { value: "cyan", label: "Cyan", icon: "🩵", color: "#06b6d4" },
  { value: "blue", label: "آبی", icon: "🔵", color: "#4A6CF7" },
  { value: "emerald", label: "سبز", icon: "🟢", color: "#10B981" },
  { value: "violet", label: "بنفش", icon: "🟣", color: "#7C3AED" },
  { value: "rose", label: "قرمز", icon: "🔴", color: "#EF4444" },
  { value: "ocean", label: "Ocean", icon: "🌊", color: "#0ea5e9" },
  { value: "orange", label: "نارنجی", icon: "🟠", color: "#F59E0B" },
  { value: "grape", label: "Grape", icon: "🍇", color: "#a855f7" },
  { value: "pink", label: "صورتی", icon: "🩷", color: "#EC4899" },
  { value: "mint", label: "Mint", icon: "🌿", color: "#34d399" },
  { value: "amber", label: "Amber", icon: "☀️", color: "#f59e0b" },
  { value: "crimson", label: "Crimson", icon: "❤️", color: "#dc2626" },
  { value: "indigo", label: "Indigo", icon: "💜", color: "#6366f1" },
  { value: "teal", label: "Teal", icon: "🍃", color: "#14b8a6" },
  { value: "gold", label: "Gold", icon: "🌻", color: "#eab308" },
];

interface ThemeContextType {
  /** Old API: keep this so existing `theme === "dark"` code works. */
  theme: ThemeMode;

  /** New clearer name for light/dark mode. */
  mode: ThemeMode;

  /** New selected color palette. */
  palette: ThemePalette;

  /** User appearance preferences applied globally through CSS variables. */
  fontFamily: AppFontFamily;
  fontScale: AppFontScale;
  textTone: AppTextTone;

  isDark: boolean;
  activeTheme: `${ThemeMode}-${ThemePalette}`;

  /** Old API compatibility. */
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;

  /** New API. */
  setMode: (mode: ThemeMode) => void;
  setPalette: (palette: ThemePalette) => void;
  setFontFamily: (fontFamily: AppFontFamily) => void;
  setFontScale: (fontScale: AppFontScale) => void;
  setTextTone: (textTone: AppTextTone) => void;

  palettes: typeof themePalettes;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const MODE_STORAGE_KEY = "theme";
const PALETTE_STORAGE_KEY = "theme_palette";
const FONT_FAMILY_STORAGE_KEY = "app_font_family";
const FONT_SCALE_STORAGE_KEY = "app_font_scale";
const TEXT_TONE_STORAGE_KEY = "app_text_tone";

function isThemeMode(value: string | null): value is ThemeMode {
  return value === "light" || value === "dark";
}

function isThemePalette(value: string | null): value is ThemePalette {
  return themePalettes.some((item) => item.value === value);
}

const appFontFamilies: AppFontFamily[] = [
  "vazir",
  "tahoma",
  "system",
  "inter",
  "roboto",
  "poppins",
  "lato",
  "montserrat",
  "vazirCode",
  "shabnam",
  "samim",
];

function isAppFontFamily(value: string | null): value is AppFontFamily {
  return appFontFamilies.includes(value as AppFontFamily);
}

function isAppFontScale(value: string | null): value is AppFontScale {
  return value === "compact" || value === "normal" || value === "comfortable";
}

function isAppTextTone(value: string | null): value is AppTextTone {
  return value === "default" || value === "highContrast" || value === "soft";
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>("dark");
  const [palette, setPaletteState] = useState<ThemePalette>("blue");
  const [fontFamily, setFontFamilyState] = useState<AppFontFamily>("vazir");
  const [fontScale, setFontScaleState] = useState<AppFontScale>("normal");
  const [textTone, setTextToneState] = useState<AppTextTone>("default");

  useEffect(() => {
    const savedMode = localStorage.getItem(MODE_STORAGE_KEY);
    const savedPalette = localStorage.getItem(PALETTE_STORAGE_KEY);
    const savedFontFamily = localStorage.getItem(FONT_FAMILY_STORAGE_KEY);
    const savedFontScale = localStorage.getItem(FONT_SCALE_STORAGE_KEY);
    const savedTextTone = localStorage.getItem(TEXT_TONE_STORAGE_KEY);
    const systemPrefersDark = window.matchMedia(
      "(prefers-color-scheme: dark)",
    ).matches;

    if (isThemeMode(savedMode)) {
      setModeState(savedMode);
    } else {
      setModeState(systemPrefersDark ? "dark" : "light");
    }

    if (isThemePalette(savedPalette)) {
      setPaletteState(savedPalette);
    }

    if (isAppFontFamily(savedFontFamily)) {
      setFontFamilyState(savedFontFamily);
    }

    if (isAppFontScale(savedFontScale)) {
      setFontScaleState(savedFontScale);
    }

    if (isAppTextTone(savedTextTone)) {
      setTextToneState(savedTextTone);
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    let animationFrame: number | undefined;

    const updateScale = () => {
      if (animationFrame !== undefined) {
        cancelAnimationFrame(animationFrame);
      }

      animationFrame = requestAnimationFrame(() => {
        const viewport = window.visualViewport;
        const width = Math.round(viewport?.width ?? window.innerWidth);
        const height = Math.round(viewport?.height ?? window.innerHeight);
        const detail = applyResponsiveUiScale(root, fontScale, width, height);

        window.dispatchEvent(
          new CustomEvent(UI_SCALE_EVENT, { detail }),
        );
      });
    };

    updateScale();
    window.addEventListener("resize", updateScale, { passive: true });
    window.visualViewport?.addEventListener("resize", updateScale, { passive: true });

    return () => {
      window.removeEventListener("resize", updateScale);
      window.visualViewport?.removeEventListener("resize", updateScale);
      if (animationFrame !== undefined) {
        cancelAnimationFrame(animationFrame);
      }
    };
  }, [fontScale]);

  useEffect(() => {
    const root = document.documentElement;

    root.classList.remove("light", "dark");
    root.classList.add(mode);

    root.dataset.themeMode = mode;
    root.dataset.colorTheme = palette;
    root.dataset.theme = `${mode}-${palette}`;
    root.dataset.fontFamily = fontFamily;
    root.dataset.fontScale = fontScale;
    root.dataset.textTone = textTone;

    root.style.colorScheme = mode;

    localStorage.setItem(MODE_STORAGE_KEY, mode);
    localStorage.setItem(PALETTE_STORAGE_KEY, palette);
    localStorage.setItem(FONT_FAMILY_STORAGE_KEY, fontFamily);
    localStorage.setItem(FONT_SCALE_STORAGE_KEY, fontScale);
    localStorage.setItem(TEXT_TONE_STORAGE_KEY, textTone);
  }, [mode, palette, fontFamily, fontScale, textTone]);

  const setTheme = (nextMode: ThemeMode) => {
    setModeState(nextMode);
  };

  const setMode = (nextMode: ThemeMode) => {
    setModeState(nextMode);
  };

  const setPalette = (nextPalette: ThemePalette) => {
    setPaletteState(nextPalette);
  };

  const setFontFamily = (nextFontFamily: AppFontFamily) => {
    setFontFamilyState(nextFontFamily);
  };

  const setFontScale = (nextFontScale: AppFontScale) => {
    setFontScaleState(nextFontScale);
  };

  const setTextTone = (nextTextTone: AppTextTone) => {
    setTextToneState(nextTextTone);
  };

  const toggleTheme = () => {
    setModeState((prevMode) => (prevMode === "light" ? "dark" : "light"));
  };

  const value = useMemo<ThemeContextType>(
    () => ({
      theme: mode,
      mode,
      palette,
      fontFamily,
      fontScale,
      textTone,
      isDark: mode === "dark",
      activeTheme: `${mode}-${palette}`,
      toggleTheme,
      setTheme,
      setMode,
      setPalette,
      setFontFamily,
      setFontScale,
      setTextTone,
      palettes: themePalettes,
    }),
    [mode, palette, fontFamily, fontScale, textTone],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);

  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }

  return context;
}
