"use client";

import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import {
  Check,
  Contrast,
  KeyRound,
  Moon,
  Palette,
  Settings2,
  ShieldCheck,
  Sun,
  Type,
  X,
} from "lucide-react";
import { useTheme } from "../../providers/ThemeProvider";
import styles from "./AuthPageShell.module.css";

type ThemeMode = "dark" | "light";
type AuthVariant = "login" | "recovery";
type FontScale = "compact" | "normal" | "comfortable";
type TextTone = "default" | "highContrast" | "soft";

type PaletteOption = {
  value: string;
  label: string;
  color: string;
};

type AppearanceThemeContext = {
  theme?: string;
  setTheme?: (theme: ThemeMode) => void;
  setMode?: (theme: ThemeMode) => void;
  toggleTheme?: () => void;
  palette?: string;
  palettes?: PaletteOption[];
  setPalette?: (palette: string) => void;
  fontScale?: FontScale;
  setFontScale?: (scale: FontScale) => void;
  textTone?: TextTone;
  setTextTone?: (tone: TextTone) => void;
};

type FeatureItem = {
  title: string;
  description: string;
  icon: ReactNode;
};

type AuthPageShellProps = {
  variant: AuthVariant;
  heroBadge: string;
  heroTitle: string;
  heroDescription?: string;
  heroVisual?: ReactNode;
  features: FeatureItem[];
  children: ReactNode;
};

const fallbackPalettes: PaletteOption[] = [
  { value: "blue", label: "آبی", color: "#4A6CF7" },
  { value: "violet", label: "بنفش", color: "#7C3AED" },
  { value: "emerald", label: "سبز", color: "#10B981" },
  { value: "rose", label: "قرمز", color: "#EF4444" },
  { value: "orange", label: "نارنجی", color: "#F59E0B" },
  { value: "pink", label: "صورتی", color: "#EC4899" },
];

const fontScaleLabels: Array<{ value: FontScale; label: string }> = [
  { value: "compact", label: "فشرده" },
  { value: "normal", label: "استاندارد" },
  { value: "comfortable", label: "خواناتر" },
];

const textToneLabels: Array<{ value: TextTone; label: string }> = [
  { value: "default", label: "پیش‌فرض" },
  { value: "highContrast", label: "کنتراست بالا" },
  { value: "soft", label: "نرم" },
];

export default function AuthPageShell({
  variant,
  heroBadge,
  heroTitle,
  heroDescription,
  heroVisual,
  features,
  children,
}: AuthPageShellProps) {
  const themeContext = useTheme() as unknown as AppearanceThemeContext;
  const providerTheme: ThemeMode = themeContext.theme === "light" ? "light" : "dark";

  const [localTheme, setLocalTheme] = useState<ThemeMode>(providerTheme);
  const [appearanceOpen, setAppearanceOpen] = useState(false);

  useEffect(() => {
    setLocalTheme(providerTheme);
  }, [providerTheme]);

  useEffect(() => {
    if (!appearanceOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setAppearanceOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [appearanceOpen]);

  const palettes = useMemo(() => {
    const providerPalettes = themeContext.palettes?.filter(
      (item): item is PaletteOption =>
        Boolean(item) &&
        typeof item.value === "string" &&
        typeof item.label === "string" &&
        typeof item.color === "string",
    );

    return providerPalettes?.length ? providerPalettes.slice(0, 12) : fallbackPalettes;
  }, [themeContext.palettes]);

  const activePalette = themeContext.palette ?? palettes[0]?.value ?? "blue";
  const activeFontScale = themeContext.fontScale ?? "normal";
  const activeTextTone = themeContext.textTone ?? "default";

  const applyTheme = (targetTheme: ThemeMode) => {
    if (targetTheme === localTheme) return;

    setLocalTheme(targetTheme);

    if (themeContext.setTheme) {
      themeContext.setTheme(targetTheme);
    } else if (themeContext.setMode) {
      themeContext.setMode(targetTheme);
    } else {
      themeContext.toggleTheme?.();
    }

    document.documentElement.setAttribute("data-theme", targetTheme);
    document.documentElement.classList.toggle("dark", targetTheme === "dark");
    localStorage.setItem("theme", targetTheme);
  };

  const applyPalette = (palette: string) => {
    themeContext.setPalette?.(palette);
    document.documentElement.dataset.colorTheme = palette;
  };

  const BrandIcon = variant === "login" ? ShieldCheck : KeyRound;

  return (
    <main className={styles.root} dir="rtl" data-theme={localTheme}>
      <div className={`${styles.ambientOrb} ${styles.ambientOrbPrimary}`} aria-hidden="true" />
      <div className={`${styles.ambientOrb} ${styles.ambientOrbSecondary}`} aria-hidden="true" />

      <header className={styles.topbar}>
        <div className={styles.appearanceWrap}>
          <button
            type="button"
            className={styles.appearanceButton}
            aria-expanded={appearanceOpen}
            aria-haspopup="dialog"
            onClick={() => setAppearanceOpen((current) => !current)}
          >
            <Settings2 size={19} strokeWidth={1.9} />
            <span>تنظیمات ظاهر</span>
          </button>

          {appearanceOpen && (
            <>
              <button
                type="button"
                className={styles.appearanceBackdrop}
                aria-label="بستن تنظیمات ظاهر"
                onClick={() => setAppearanceOpen(false)}
              />

              <section className={styles.appearancePanel} role="dialog" aria-label="تنظیمات ظاهر">
                <div className={styles.appearanceHeader}>
                  <div>
                    <strong>تنظیمات ظاهر</strong>
                    <span>نمایش صفحه ورود را با تنظیمات سامانه هماهنگ کنید.</span>
                  </div>
                  <button
                    type="button"
                    className={styles.closeAppearance}
                    aria-label="بستن"
                    onClick={() => setAppearanceOpen(false)}
                  >
                    <X size={16} />
                  </button>
                </div>

                <div className={styles.appearanceSection}>
                  <span className={styles.appearanceLabel}>حالت نمایش</span>
                  <div className={styles.modeGrid}>
                    <button
                      type="button"
                      className={styles.modeButton}
                      data-active={localTheme === "light"}
                      onClick={() => applyTheme("light")}
                    >
                      <Sun size={16} />
                      روشن
                    </button>
                    <button
                      type="button"
                      className={styles.modeButton}
                      data-active={localTheme === "dark"}
                      onClick={() => applyTheme("dark")}
                    >
                      <Moon size={16} />
                      تاریک
                    </button>
                  </div>
                </div>

                <div className={styles.appearanceSection}>
                  <span className={styles.appearanceLabel}>
                    <Palette size={14} /> رنگ پوسته
                  </span>
                  <div className={styles.paletteGrid} role="radiogroup" aria-label="رنگ پوسته">
                    {palettes.map((item) => {
                      const selected = activePalette === item.value;
                      return (
                        <button
                          key={item.value}
                          type="button"
                          className={styles.paletteButton}
                          data-active={selected}
                          role="radio"
                          aria-checked={selected}
                          aria-label={item.label}
                          title={item.label}
                          style={{ "--palette-color": item.color } as CSSProperties}
                          onClick={() => applyPalette(item.value)}
                        >
                          {selected && <Check size={15} strokeWidth={3} />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {themeContext.setFontScale && (
                  <div className={styles.appearanceSection}>
                    <span className={styles.appearanceLabel}>
                      <Type size={14} /> اندازه متن
                    </span>
                    <div className={styles.optionGrid}>
                      {fontScaleLabels.map((item) => (
                        <button
                          key={item.value}
                          type="button"
                          className={styles.optionButton}
                          data-active={activeFontScale === item.value}
                          onClick={() => themeContext.setFontScale?.(item.value)}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {themeContext.setTextTone && (
                  <div className={styles.appearanceSection}>
                    <span className={styles.appearanceLabel}>
                      <Contrast size={14} /> کنتراست نوشته‌ها
                    </span>
                    <div className={styles.optionGrid}>
                      {textToneLabels.map((item) => (
                        <button
                          key={item.value}
                          type="button"
                          className={styles.optionButton}
                          data-active={activeTextTone === item.value}
                          onClick={() => themeContext.setTextTone?.(item.value)}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </header>

      <section className={styles.shell}>
        <aside className={styles.heroPanel}>
          <span className={styles.heroBadge}>{heroBadge}</span>
          <h1 className={styles.heroTitle}>{heroTitle}</h1>
          {heroVisual ? heroVisual : heroDescription ? (
            <p className={styles.heroDescription}>{heroDescription}</p>
          ) : null}

          <div className={styles.featureList}>
            <div className={styles.processVisual} data-variant={variant} aria-hidden="true">
              <span className={`${styles.processOrbit} ${styles.processOrbitOuter}`} />
              <span className={`${styles.processOrbit} ${styles.processOrbitInner}`} />
              <span className={styles.processBeam} />
              <span className={styles.processCore}>
                <BrandIcon size={30} strokeWidth={1.7} />
              </span>
            </div>

            <div className={styles.processStatus}>
              <span className={styles.processStatusDot} />
              <span className={styles.processStatusCopy}>
                <strong>
                  {variant === "login"
                    ? "آماده دریافت اطلاعات ورود"
                    : "آماده ثبت درخواست بازیابی"}
                </strong>
                <span>
                  {variant === "login"
                    ? "پس از تکمیل فرم، دسترسی حساب بررسی می‌شود."
                    : "نام کاربری برای ارسال راهنمای بازیابی بررسی می‌شود."}
                </span>
              </span>
            </div>

            {features.map((feature) => (
              <article key={feature.title} className={styles.featureItem}>
                <span className={styles.featureIcon}>{feature.icon}</span>
                <strong>{feature.title}</strong>
                <span>{feature.description}</span>
              </article>
            ))}
          </div>
        </aside>

        <div className={styles.cardColumn}>
          <section className={styles.authCard}>{children}</section>
          <div className={styles.pageSecurityNote}>
            <ShieldCheck size={15} />
            ارتباط با سامانه در بستر امن انجام می‌شود.
          </div>
        </div>
      </section>
    </main>
  );
}

