"use client";

import { useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { useRouter } from "next/navigation";
import {
  AlignJustify,
  Check,
  ChevronLeft,
  CircleCheck,
  Database,
  ExternalLink,
  Eye,
  Info,
  Laptop,
  Moon,
  Palette,
  RotateCcw,
  Settings2,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Type,
  UserRound,
} from "lucide-react";
import Layout from "../components/layout/Layout";
import {
  type AppFontFamily,
  type AppFontScale,
  type AppTextTone,
  type ThemeMode,
  type ThemePalette,
  useTheme,
} from "../providers/ThemeProvider";
import { useAuth } from "../providers/AuthProvider";
import { accessLevelLabel, canManageSystemSettings, hasAnyPermission } from "../utils/permissions";
import { alertSuccess, showAppAlert, toastError } from "../utils/alerts";
import styles from "./SettingsPage.module.css";

type SectionId = "appearance" | "readability" | "management";
type SaveState = "saved" | "saving";
type IconComponent = ComponentType<{
  size?: number;
  strokeWidth?: number;
  "aria-hidden"?: boolean | "true" | "false";
}>;

type NavigationItem = {
  id: SectionId;
  title: string;
  description: string;
  icon: IconComponent;
  count: number;
};

type StoredSettings = Record<string, unknown> & {
  general?: Record<string, unknown>;
  appearance?: Record<string, unknown>;
  backend?: Record<string, unknown>;
};

const LEGACY_SETTINGS_KEYS = [
  "faceDetection",
  "plateDetection",
  "fireDetection",
  "notification",
  "security",
  "storage",
] as const;

const navigationItems: NavigationItem[] = [
  {
    id: "appearance",
    title: "ظاهر و پوسته",
    description: "حالت نمایش و رنگ اصلی رابط کاربری",
    icon: Palette,
    count: 2,
  },
  {
    id: "readability",
    title: "خوانایی و تایپوگرافی",
    description: "فونت، اندازه و کنتراست نوشته‌ها",
    icon: Type,
    count: 3,
  },
  {
    id: "management",
    title: "مدیریت تنظیمات",
    description: "ذخیره محلی، بازنشانی و تنظیمات سراسری",
    icon: Database,
    count: 3,
  },
];

const fontFamilyOptions: Array<{
  value: AppFontFamily;
  label: string;
  sample: string;
}> = [
  { value: "vazir", label: "وزیر", sample: "مناسب رابط فارسی" },
  { value: "tahoma", label: "Tahoma", sample: "کلاسیک و جمع‌وجور" },
  { value: "system", label: "فونت سیستم", sample: "هماهنگ با دستگاه" },
  { value: "inter", label: "Inter", sample: "مدرن برای متن لاتین" },
  { value: "roboto", label: "Roboto", sample: "خوانا و متعادل" },
  { value: "poppins", label: "Poppins", sample: "هندسی و مدرن" },
  { value: "lato", label: "Lato", sample: "نرم و رسمی" },
  { value: "montserrat", label: "Montserrat", sample: "تیترهای مدرن" },
  { value: "vazirCode", label: "Vazir Code", sample: "مناسب داده و کد" },
  { value: "shabnam", label: "Shabnam", sample: "فارسی نرم و خوانا" },
  { value: "samim", label: "Samim", sample: "فارسی ساده و دوستانه" },
];

const fontScaleOptions: Array<{
  value: AppFontScale;
  title: string;
  description: string;
  previewClass: string;
}> = [
  {
    value: "compact",
    title: "فشرده",
    description: "نمایش اطلاعات بیشتر در فضای کمتر",
    previewClass: styles.scaleCompact,
  },
  {
    value: "normal",
    title: "استاندارد",
    description: "تعادل مناسب میان فضا و خوانایی",
    previewClass: styles.scaleNormal,
  },
  {
    value: "comfortable",
    title: "خواناتر",
    description: "فاصله و اندازه بیشتر برای مطالعه آسان",
    previewClass: styles.scaleComfortable,
  },
];

const textToneOptions: Array<{
  value: AppTextTone;
  title: string;
  description: string;
}> = [
  {
    value: "default",
    title: "پیش‌فرض",
    description: "کنتراست متعادل برای استفاده روزمره",
  },
  {
    value: "highContrast",
    title: "کنتراست بالا",
    description: "مرز واضح‌تر میان متن اصلی و پس‌زمینه",
  },
  {
    value: "soft",
    title: "نرم",
    description: "رنگ نوشته آرام‌تر برای استفاده طولانی",
  },
];

const paletteLabels: Partial<Record<ThemePalette, string>> = {
  cyan: "فیروزه‌ای",
  blue: "آبی",
  emerald: "زمردی",
  violet: "بنفش",
  rose: "رز",
  ocean: "اقیانوسی",
  orange: "نارنجی",
  grape: "انگوری",
  pink: "صورتی",
  mint: "نعنایی",
  amber: "کهربایی",
  crimson: "قرمز تیره",
  indigo: "نیلی",
  teal: "سبزآبی",
  gold: "طلایی",
};

const formatPersianTime = (date: Date | null) => {
  if (!date) return "بدون تغییر جدید";
  return date.toLocaleTimeString("fa-IR", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const readStoredSettings = (): StoredSettings => {
  if (typeof window === "undefined") return {};

  try {
    const raw = localStorage.getItem("app_settings");
    return raw ? (JSON.parse(raw) as StoredSettings) : {};
  } catch {
    return {};
  }
};

const countLegacySettings = (settings: StoredSettings) =>
  LEGACY_SETTINGS_KEYS.filter((key) => key in settings).length;

export default function SettingsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const {
    mode,
    palette,
    palettes,
    fontFamily,
    fontScale,
    textTone,
    setMode,
    setPalette,
    setFontFamily,
    setFontScale,
    setTextTone,
  } = useTheme();

  const [activeSection, setActiveSection] = useState<SectionId>("appearance");
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [lastChangedAt, setLastChangedAt] = useState<Date | null>(null);
  const [legacySettingsCount, setLegacySettingsCount] = useState(0);
  const [isCleaningLegacy, setIsCleaningLegacy] = useState(false);
  const saveTimerRef = useRef<number | null>(null);

  const canOpenSystemSettings = hasAnyPermission(user, ["application.read", "application.manage"]);
  const canManageGlobalSettings = canManageSystemSettings(user);
  const activePalette = palettes.find((item) => item.value === palette) ?? palettes[0];
  const activeFont = fontFamilyOptions.find((item) => item.value === fontFamily) ?? fontFamilyOptions[0];
  const activeSectionInfo = navigationItems.find((item) => item.id === activeSection) ?? navigationItems[0];

  const savedPreferenceCount = useMemo(
    () => [mode, palette, fontFamily, fontScale, textTone].filter(Boolean).length,
    [mode, palette, fontFamily, fontScale, textTone],
  );

  useEffect(() => {
    const legacyReadTimer = window.setTimeout(() => {
      setLegacySettingsCount(countLegacySettings(readStoredSettings()));
    }, 0);

    return () => {
      window.clearTimeout(legacyReadTimer);
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  const markPreferenceChanged = () => {
    setSaveState("saving");

    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = window.setTimeout(() => {
      setSaveState("saved");
      setLastChangedAt(new Date());
    }, 450);
  };

  const updateMode = (nextMode: ThemeMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    markPreferenceChanged();
  };

  const updatePalette = (nextPalette: ThemePalette) => {
    if (nextPalette === palette) return;
    setPalette(nextPalette);
    markPreferenceChanged();
  };

  const updateFontFamily = (nextFontFamily: AppFontFamily) => {
    if (nextFontFamily === fontFamily) return;
    setFontFamily(nextFontFamily);
    markPreferenceChanged();
  };

  const updateFontScale = (nextFontScale: AppFontScale) => {
    if (nextFontScale === fontScale) return;
    setFontScale(nextFontScale);
    markPreferenceChanged();
  };

  const updateTextTone = (nextTextTone: AppTextTone) => {
    if (nextTextTone === textTone) return;
    setTextTone(nextTextTone);
    markPreferenceChanged();
  };

  const resetAppearance = async () => {
    const confirmed = await showAppAlert({
      type: "warning",
      title: "بازنشانی ظاهر",
      message: "حالت نمایش براساس تنظیم دستگاه انتخاب می‌شود و رنگ پوسته به آبی بازمی‌گردد. ادامه می‌دهید؟",
      confirmText: "بازنشانی",
      cancelText: "انصراف",
      showCancel: true,
    });

    if (!confirmed) return;

    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    setMode(prefersDark ? "dark" : "light");
    setPalette("blue");
    markPreferenceChanged();
    void alertSuccess("ظاهر سامانه به مقادیر پیش‌فرض بازگشت.", "بازنشانی موفق");
  };

  const resetReadability = async () => {
    const confirmed = await showAppAlert({
      type: "warning",
      title: "بازنشانی خوانایی",
      message: "فونت وزیر، اندازه استاندارد و کنتراست پیش‌فرض فعال خواهد شد. ادامه می‌دهید؟",
      confirmText: "بازنشانی",
      cancelText: "انصراف",
      showCancel: true,
    });

    if (!confirmed) return;

    setFontFamily("vazir");
    setFontScale("normal");
    setTextTone("default");
    markPreferenceChanged();
    void alertSuccess("تنظیمات خوانایی به حالت پیش‌فرض بازگشت.", "بازنشانی موفق");
  };

  const resetAllPreferences = async () => {
    const confirmed = await showAppAlert({
      type: "warning",
      title: "بازنشانی همه ترجیحات شخصی",
      message: "تمام تنظیمات ظاهر و خوانایی این مرورگر به حالت اولیه بازمی‌گردد. این عملیات روی تنظیمات سراسری سامانه اثری ندارد.",
      confirmText: "بازنشانی همه",
      cancelText: "انصراف",
      showCancel: true,
    });

    if (!confirmed) return;

    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    setMode(prefersDark ? "dark" : "light");
    setPalette("blue");
    setFontFamily("vazir");
    setFontScale("normal");
    setTextTone("default");
    markPreferenceChanged();
    void alertSuccess("همه ترجیحات شخصی به حالت پیش‌فرض بازگشت.", "بازنشانی موفق");
  };

  const cleanLegacySettings = async () => {
    if (legacySettingsCount === 0 || isCleaningLegacy) return;

    const confirmed = await showAppAlert({
      type: "warning",
      title: "پاک‌سازی داده‌های آزمایشی قدیمی",
      message: "گزینه‌های قدیمی تشخیص، اعلان، امنیت و ذخیره‌سازی که فقط در مرورگر ذخیره می‌شدند و هیچ اثر عملیاتی نداشتند حذف می‌شوند. تنظیمات واقعی ظاهر و تنظیمات عمومی حفظ خواهند شد.",
      confirmText: "پاک‌سازی",
      cancelText: "انصراف",
      showCancel: true,
    });

    if (!confirmed) return;

    setIsCleaningLegacy(true);

    try {
      const stored = readStoredSettings();
      LEGACY_SETTINGS_KEYS.forEach((key) => {
        delete stored[key];
      });
      localStorage.setItem("app_settings", JSON.stringify(stored));
      window.dispatchEvent(new Event("storage"));
      setLegacySettingsCount(0);
      void alertSuccess("داده‌های آزمایشی قدیمی پاک‌سازی شدند.", "پاک‌سازی موفق");
    } catch (error) {
      console.error("Unable to clean legacy settings:", error);
      toastError("پاک‌سازی تنظیمات قدیمی انجام نشد.", "خطای ذخیره محلی");
    } finally {
      setIsCleaningLegacy(false);
    }
  };

  return (
    <Layout
      title="تنظیمات شخصی"
      subtitle="شخصی‌سازی ظاهر و خوانایی سامانه برای این مرورگر"
      showHeader
      showFooter
    >
      <main className={`app-page-full ${styles.page}`} dir="rtl">
        <section className={styles.hero}>
          <div className={styles.heroGlow} aria-hidden="true" />
          <div className={styles.heroMain}>
            <div className={styles.heroIcon}>
              <Settings2 size={26} strokeWidth={1.8} aria-hidden="true" />
            </div>
            <div className={styles.heroCopy}>
              <span className={styles.eyebrow}>
                <Sparkles size={16} aria-hidden="true" />
                مرکز ترجیحات شخصی
              </span>
              <h1 className={styles.heroTitle}>تنظیمات حساب و تجربه کاربری</h1>
              <p className={styles.heroDescription}>
                تغییرات این صفحه فوراً روی رابط کاربری اعمال می‌شوند و فقط در همین مرورگر ذخیره خواهند شد. تنظیمات پردازش و رفتار سراسری سامانه در بخش «تنظیمات عمومی» مدیریت می‌شوند.
              </p>
            </div>
          </div>

          <div className={styles.heroStatusGrid}>
            <div className={styles.statusCard}>
              <span className={styles.statusIcon} data-state={saveState}>
                {saveState === "saving" ? (
                  <span className={styles.savingSpinner} aria-hidden="true" />
                ) : (
                  <CircleCheck size={18} aria-hidden="true" />
                )}
              </span>
              <span>
                <strong>{saveState === "saving" ? "در حال ذخیره" : "ذخیره خودکار فعال"}</strong>
                <small>{saveState === "saving" ? "ثبت تغییر در مرورگر" : formatPersianTime(lastChangedAt)}</small>
              </span>
            </div>

            <div className={styles.statusCard}>
              <span className={styles.statusIcon}>
                <UserRound size={18} aria-hidden="true" />
              </span>
              <span>
                <strong>{user?.full_name || user?.username || "کاربر سامانه"}</strong>
                <small>{accessLevelLabel(user)} · تنظیم شخصی</small>
              </span>
            </div>

            <div className={styles.statusCard}>
              <span className={styles.statusIcon}>
                <Database size={18} aria-hidden="true" />
              </span>
              <span>
                <strong>{savedPreferenceCount.toLocaleString("fa-IR")} ترجیح فعال</strong>
                <small>ذخیره‌شده در مرورگر</small>
              </span>
            </div>
          </div>
        </section>

        <div className={styles.mobileNavigation}>
          <label htmlFor="settings-section-select">بخش تنظیمات</label>
          <select
            id="settings-section-select"
            value={activeSection}
            onChange={(event) => setActiveSection(event.target.value as SectionId)}
          >
            {navigationItems.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.workspace}>
          <aside className={styles.sidebar} aria-label="دسته‌بندی تنظیمات">
            <div className={styles.sidebarHeader}>
              <span>دسته‌بندی‌ها</span>
              <small>۵ تنظیم قابل شخصی‌سازی</small>
            </div>

            <nav className={styles.navigation}>
              {navigationItems.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    className={styles.navigationItem}
                    data-active={active ? "true" : "false"}
                    onClick={() => setActiveSection(item.id)}
                    aria-current={active ? "page" : undefined}
                  >
                    <span className={styles.navigationIcon}>
                      <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
                    </span>
                    <span className={styles.navigationCopy}>
                      <strong>{item.title}</strong>
                      <small>{item.description}</small>
                    </span>
                    <span className={styles.navigationCount}>{item.count.toLocaleString("fa-IR")}</span>
                    <ChevronLeft size={17} className={styles.navigationArrow} aria-hidden="true" />
                  </button>
                );
              })}
            </nav>

            <div className={styles.sidebarNote}>
              <Info size={17} aria-hidden="true" />
              <p>
                منوی سریع پوسته در هدر برای تغییر فوری است؛ این صفحه نمای کامل‌تر همان ترجیحات شخصی را ارائه می‌دهد.
              </p>
            </div>
          </aside>

          <section className={styles.content} aria-labelledby={`settings-section-${activeSection}`}>
            <header className={styles.sectionHeader}>
              <div>
                <span className={styles.sectionEyebrow}>تنظیمات شخصی</span>
                <h2 id={`settings-section-${activeSection}`}>{activeSectionInfo.title}</h2>
                <p>{activeSectionInfo.description}</p>
              </div>

              {activeSection === "appearance" && (
                <button type="button" className={styles.ghostButton} onClick={resetAppearance}>
                  <RotateCcw size={17} aria-hidden="true" />
                  بازنشانی این بخش
                </button>
              )}

              {activeSection === "readability" && (
                <button type="button" className={styles.ghostButton} onClick={resetReadability}>
                  <RotateCcw size={17} aria-hidden="true" />
                  بازنشانی این بخش
                </button>
              )}
            </header>

            {activeSection === "appearance" && (
              <div className={styles.sectionBody}>
                <article className={styles.settingCard}>
                  <div className={styles.cardHeading}>
                    <span className={styles.cardIcon}>
                      {mode === "dark" ? <Moon size={20} aria-hidden="true" /> : <Sun size={20} aria-hidden="true" />}
                    </span>
                    <div>
                      <h3>حالت نمایش</h3>
                      <p>ظاهر روشن یا تاریک را متناسب با محیط کاری انتخاب کنید.</p>
                    </div>
                    <span className={styles.scopeBadge}>ذخیره محلی</span>
                  </div>

                  <div className={styles.modeGrid} role="radiogroup" aria-label="حالت نمایش">
                    <button
                      type="button"
                      className={styles.modeCard}
                      data-active={mode === "light" ? "true" : "false"}
                      role="radio"
                      aria-checked={mode === "light"}
                      onClick={() => updateMode("light")}
                    >
                      <span className={`${styles.modePreview} ${styles.lightPreview}`} aria-hidden="true">
                        <span />
                        <span />
                        <span />
                      </span>
                      <span className={styles.modeLabel}>
                        <Sun size={19} aria-hidden="true" />
                        <span>
                          <strong>حالت روشن</strong>
                          <small>مناسب محیط‌های پرنور</small>
                        </span>
                      </span>
                      {mode === "light" && <Check size={17} className={styles.selectedCheck} aria-hidden="true" />}
                    </button>

                    <button
                      type="button"
                      className={styles.modeCard}
                      data-active={mode === "dark" ? "true" : "false"}
                      role="radio"
                      aria-checked={mode === "dark"}
                      onClick={() => updateMode("dark")}
                    >
                      <span className={`${styles.modePreview} ${styles.darkPreview}`} aria-hidden="true">
                        <span />
                        <span />
                        <span />
                      </span>
                      <span className={styles.modeLabel}>
                        <Moon size={19} aria-hidden="true" />
                        <span>
                          <strong>حالت تاریک</strong>
                          <small>کاهش درخشش و خستگی چشم</small>
                        </span>
                      </span>
                      {mode === "dark" && <Check size={17} className={styles.selectedCheck} aria-hidden="true" />}
                    </button>
                  </div>
                </article>

                <article className={styles.settingCard}>
                  <div className={styles.cardHeading}>
                    <span className={styles.cardIcon} style={{ color: activePalette.color }}>
                      <Palette size={20} aria-hidden="true" />
                    </span>
                    <div>
                      <h3>رنگ پوسته</h3>
                      <p>رنگ اصلی دکمه‌ها، وضعیت‌های فعال و تأکیدهای بصری را تعیین می‌کند.</p>
                    </div>
                    <span className={styles.currentValue}>
                      <span style={{ backgroundColor: activePalette.color }} />
                      {paletteLabels[palette] ?? activePalette.label}
                    </span>
                  </div>

                  <div className={styles.paletteGrid} role="radiogroup" aria-label="رنگ پوسته">
                    {palettes.map((item) => {
                      const selected = item.value === palette;
                      return (
                        <button
                          key={item.value}
                          type="button"
                          className={styles.paletteOption}
                          data-active={selected ? "true" : "false"}
                          role="radio"
                          aria-checked={selected}
                          aria-label={`انتخاب رنگ ${paletteLabels[item.value] ?? item.label}`}
                          onClick={() => updatePalette(item.value)}
                        >
                          <span className={styles.paletteSwatch} style={{ backgroundColor: item.color }}>
                            {selected && <Check size={16} aria-hidden="true" />}
                          </span>
                          <span>{paletteLabels[item.value] ?? item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </article>

                <article className={styles.previewCard}>
                  <div className={styles.previewHeader}>
                    <span>
                      <Eye size={18} aria-hidden="true" />
                      پیش‌نمایش زنده
                    </span>
                    <small>تغییرات بدون نیاز به ذخیره دستی اعمال می‌شوند</small>
                  </div>
                  <div className={styles.previewSurface}>
                    <div className={styles.previewToolbar}>
                      <span className={styles.previewLogo}>
                        <Sparkles size={16} aria-hidden="true" />
                      </span>
                      <span className={styles.previewLines}>
                        <i />
                        <i />
                      </span>
                      <span className={styles.previewAction}>عملیات نمونه</span>
                    </div>
                    <div className={styles.previewContent}>
                      <strong>نمای نمونه سامانه</strong>
                      <p>این بخش نحوه نمایش رنگ فعال، نوشته‌ها و سطح کنتراست را نشان می‌دهد.</p>
                      <div className={styles.previewTags}>
                        <span>فعال</span>
                        <span>در حال پردازش</span>
                        <span>اطلاعات تکمیلی</span>
                      </div>
                    </div>
                  </div>
                </article>
              </div>
            )}

            {activeSection === "readability" && (
              <div className={styles.sectionBody}>
                <article className={styles.settingCard}>
                  <div className={styles.cardHeading}>
                    <span className={styles.cardIcon}>
                      <Type size={20} aria-hidden="true" />
                    </span>
                    <div>
                      <h3>خانواده فونت</h3>
                      <p>فونت کل رابط کاربری، فرم‌ها، جدول‌ها و پنجره‌ها را تغییر می‌دهد.</p>
                    </div>
                    <span className={styles.scopeBadge}>اعمال سراسری برای کاربر</span>
                  </div>

                  <div className={styles.selectLayout}>
                    <label className={styles.fieldLabel} htmlFor="settings-font-family">
                      فونت فعال
                    </label>
                    <select
                      id="settings-font-family"
                      className={styles.selectControl}
                      value={fontFamily}
                      onChange={(event) => updateFontFamily(event.target.value as AppFontFamily)}
                    >
                      {fontFamilyOptions.map((item) => (
                        <option key={item.value} value={item.value}>
                          {item.label} — {item.sample}
                        </option>
                      ))}
                    </select>
                    <div className={styles.fontPreview}>
                      <span className={styles.fontPreviewMark}>اب</span>
                      <span>
                        <strong>{activeFont.label}</strong>
                        <small>نمونه نوشته فارسی، عدد ۱۲۳ و English text</small>
                      </span>
                    </div>
                  </div>
                </article>

                <article className={styles.settingCard}>
                  <div className={styles.cardHeading}>
                    <span className={styles.cardIcon}>
                      <AlignJustify size={20} aria-hidden="true" />
                    </span>
                    <div>
                      <h3>اندازه و تراکم نوشته‌ها</h3>
                      <p>اندازه متن، فاصله خطوط، padding صفحات و ارتفاع کنترل‌ها را هماهنگ می‌کند.</p>
                    </div>
                  </div>

                  <div className={styles.scaleGrid} role="radiogroup" aria-label="اندازه نوشته‌ها">
                    {fontScaleOptions.map((item) => {
                      const selected = item.value === fontScale;
                      return (
                        <button
                          key={item.value}
                          type="button"
                          className={styles.scaleCard}
                          data-active={selected ? "true" : "false"}
                          role="radio"
                          aria-checked={selected}
                          onClick={() => updateFontScale(item.value)}
                        >
                          <span className={`${styles.scalePreview} ${item.previewClass}`}>A</span>
                          <span>
                            <strong>{item.title}</strong>
                            <small>{item.description}</small>
                          </span>
                          <span className={styles.radioIndicator}>{selected && <span />}</span>
                        </button>
                      );
                    })}
                  </div>
                </article>

                <article className={styles.settingCard}>
                  <div className={styles.cardHeading}>
                    <span className={styles.cardIcon}>
                      <Eye size={20} aria-hidden="true" />
                    </span>
                    <div>
                      <h3>کنتراست نوشته‌ها</h3>
                      <p>شدت رنگ متن اصلی و متن‌های توضیحی را متناسب با شرایط دید تنظیم می‌کند.</p>
                    </div>
                  </div>

                  <div className={styles.toneGrid} role="radiogroup" aria-label="کنتراست نوشته‌ها">
                    {textToneOptions.map((item) => {
                      const selected = item.value === textTone;
                      return (
                        <button
                          key={item.value}
                          type="button"
                          className={styles.toneCard}
                          data-active={selected ? "true" : "false"}
                          role="radio"
                          aria-checked={selected}
                          onClick={() => updateTextTone(item.value)}
                        >
                          <span className={styles.toneSample} data-tone={item.value} aria-hidden="true">
                            <i />
                            <i />
                            <i />
                          </span>
                          <span>
                            <strong>{item.title}</strong>
                            <small>{item.description}</small>
                          </span>
                          {selected && <Check size={17} className={styles.toneCheck} aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>
                </article>

                <div className={styles.accessibilityNote}>
                  <ShieldCheck size={21} aria-hidden="true" />
                  <div>
                    <strong>پیشنهاد دسترس‌پذیری</strong>
                    <p>برای نمایشگرهای کوچک، اندازه «استاندارد» یا «خواناتر» و کنتراست «بالا» مناسب‌تر است.</p>
                  </div>
                </div>
              </div>
            )}

            {activeSection === "management" && (
              <div className={styles.sectionBody}>
                <article className={styles.managementCard}>
                  <div className={styles.managementIcon}>
                    <Database size={22} aria-hidden="true" />
                  </div>
                  <div className={styles.managementCopy}>
                    <div className={styles.managementTitleRow}>
                      <h3>محل ذخیره تنظیمات</h3>
                      <span className={styles.scopeBadge}>مرورگر فعلی</span>
                    </div>
                    <p>
                      حالت نمایش، رنگ پوسته، فونت، اندازه و کنتراست با کلیدهای مستقل در Local Storage ذخیره می‌شوند. این ترجیحات به حساب کاربری یا دستگاه دیگر منتقل نمی‌شوند.
                    </p>
                    <div className={styles.storageKeys}>
                      <code>theme</code>
                      <code>theme_palette</code>
                      <code>app_font_family</code>
                      <code>app_font_scale</code>
                      <code>app_text_tone</code>
                    </div>
                  </div>
                </article>

                <article className={styles.managementCard}>
                  <div className={styles.managementIcon}>
                    <Trash2 size={22} aria-hidden="true" />
                  </div>
                  <div className={styles.managementCopy}>
                    <div className={styles.managementTitleRow}>
                      <h3>داده‌های آزمایشی نسخه قبلی</h3>
                      <span className={styles.legacyBadge} data-empty={legacySettingsCount === 0 ? "true" : "false"}>
                        {legacySettingsCount === 0
                          ? "موردی باقی نمانده"
                          : `${legacySettingsCount.toLocaleString("fa-IR")} گروه قابل پاک‌سازی`}
                      </span>
                    </div>
                    <p>
                      نسخه قبلی این صفحه گزینه‌هایی برای تشخیص، اعلان، امنیت و ذخیره‌سازی داشت که فقط در مرورگر ثبت می‌شدند و روی بک‌اند یا پردازش واقعی اثری نداشتند.
                    </p>
                    <button
                      type="button"
                      className={styles.secondaryButton}
                      disabled={legacySettingsCount === 0 || isCleaningLegacy}
                      onClick={cleanLegacySettings}
                    >
                      <Trash2 size={17} aria-hidden="true" />
                      {isCleaningLegacy ? "در حال پاک‌سازی..." : "پاک‌سازی داده‌های بی‌اثر"}
                    </button>
                  </div>
                </article>

                {canOpenSystemSettings && (
                  <article className={styles.managementCard}>
                    <div className={styles.managementIcon}>
                      <Settings2 size={22} aria-hidden="true" />
                    </div>
                    <div className={styles.managementCopy}>
                      <div className={styles.managementTitleRow}>
                        <h3>تنظیمات سراسری و پردازش واقعی</h3>
                        <span className={styles.scopeBadge}>{canManageGlobalSettings ? "مجوز مدیریت" : "فقط مشاهده"}</span>
                      </div>
                      <p>
                        نام سامانه، رفتار فرانت، اتصال بک‌اند و آستانه‌های واقعی پردازش در صفحه «تنظیمات عمومی» مدیریت می‌شوند و از این ترجیحات شخصی جدا هستند.
                      </p>
                      <button
                        type="button"
                        className={styles.primaryButton}
                        onClick={() => router.push("/general-settings")}
                      >
                        <ExternalLink size={17} aria-hidden="true" />
                        {canManageGlobalSettings ? "باز کردن تنظیمات عمومی" : "مشاهده تنظیمات عمومی"}
                      </button>
                    </div>
                  </article>
                )}

                <article className={styles.resetPanel}>
                  <div>
                    <span className={styles.resetIcon}>
                      <RotateCcw size={21} aria-hidden="true" />
                    </span>
                    <div>
                      <h3>بازنشانی همه ترجیحات شخصی</h3>
                      <p>فقط ظاهر و خوانایی این مرورگر بازنشانی می‌شوند؛ تنظیمات عمومی و اطلاعات سامانه تغییر نمی‌کنند.</p>
                    </div>
                  </div>
                  <button type="button" className={styles.dangerButton} onClick={resetAllPreferences}>
                    <RotateCcw size={17} aria-hidden="true" />
                    بازنشانی همه
                  </button>
                </article>
              </div>
            )}
          </section>
        </div>

        <footer className={styles.pageFooter}>
          <span>
            <Laptop size={17} aria-hidden="true" />
            تنظیمات برای نسخه دسکتاپ و موبایل همین مرورگر اعمال می‌شوند.
          </span>
          <span>
            <CircleCheck size={17} aria-hidden="true" />
            بدون نیاز به دکمه ذخیره
          </span>
        </footer>
      </main>
    </Layout>
  );
}
