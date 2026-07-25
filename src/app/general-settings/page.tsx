"use client";

import { useEffect, useMemo, useState, type ChangeEvent, type ComponentType, type ReactNode } from "react";
import {
  Activity,
  CarFront,
  Check,
  ChevronLeft,
  CircleCheck,
  Database,
  Eye,
  Flame,
  Gauge,
  Info,
  Languages,
  LayoutDashboard,
  MonitorCog,
  Moon,
  Palette,
  RefreshCcw,
  Save,
  Server,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Type,
  Wifi,
} from "lucide-react";
import Layout from "../components/layout/Layout";
import ComboBox from "../components/ui/ComboBox";
import { AppFontFamily, AppFontScale, AppTextTone, ThemePalette, useTheme } from "../providers/ThemeProvider";
import { authFetch, useAuth } from "../providers/AuthProvider";
import { canManageSystemSettings } from "../utils/permissions";
import { URLs } from "../config/urls";
import { alertSuccess, toastApiError, toastError, toastInfo } from "../utils/alerts";
import { formatBrowserLocalDateTime } from "../utils/dateUtils";
import styles from "./GeneralSettingsPage.module.css";

type SectionId = "frontend" | "processing" | "plate" | "fire" | "appearance" | "connections";
type IconComponent = ComponentType<{
  size?: number;
  strokeWidth?: number;
  "aria-hidden"?: boolean | "true" | "false";
}>;

type FrontendSettings = {
  siteName: string;
  language: "fa" | "en";
  autoRefresh: boolean;
  refreshInterval: number;
  compactTables: boolean;
  showTableToolbars: boolean;
  mediaPathMode: "auto" | "http-only" | "relative";
  websocketStatusCheck: boolean;
};

type BackendProcessingSettings = {
  id?: number;
  enable_processing: boolean;
  margin_level: number;
  draw_box: boolean;
  draw_face: boolean;
  draw_skeleton: boolean;
  draw_zones: boolean;
  face_rec_score: number;
  face_det_score: number;
  human_det_score: number;
  confirmation_threshold: number;
  created_at?: string;
  updated_at?: string;
  created_by?: number | null;
  updated_by?: number | null;
};

type BackendPlateSettings = {
  vehicle_confidence: number;
  plate_confidence: number;
  ocr_confidence: number;
  min_vehicle_width_pixels: number;
  min_vehicle_height_pixels: number;
  min_vehicle_area_ratio: number;
  vehicle_crop_padding_ratio: number;
  revision?: number;
  updated_at_utc?: string;
};

type BackendFireSmokeSettings = {
  window_seconds: number;
  low_count: number;
  medium_count: number;
  high_count: number;
  revision?: number;
  updated_at_utc?: string;
};

type BackendGeneralSettingsSnapshot = {
  operational?: {
    face_recognition_threshold?: number;
    face_detection_confidence?: number;
    face_human_confidence?: number;
  };
  display?: {
    draw_box?: boolean;
    draw_face?: boolean;
    draw_skeleton?: boolean;
    draw_zones?: boolean;
  };
};

type StoredSettings = {
  general?: Partial<FrontendSettings> & Record<string, unknown>;
  appearance?: Record<string, unknown>;
  backend?: Record<string, unknown>;
};

type ToggleCardProps = {
  title: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
};

type SectionHeaderProps = {
  eyebrow?: string;
  icon: IconComponent;
  title: string;
  description: string;
  action?: ReactNode;
};

type RangeControlProps = {
  label: string;
  description: string;
  value: number;
  min: number;
  max: number;
  step: number;
  suffix?: string;
  disabled?: boolean;
  onChange: (value: number) => void;
};

type NavigationItem = {
  id: SectionId;
  title: string;
  description: string;
  icon: IconComponent;
  count: number;
};

const cx = (...classes: Array<string | false | null | undefined>) => classes.filter(Boolean).join(" ");

const defaultFrontendSettings: FrontendSettings = {
  siteName: "سامانه تشخیص چهره",
  language: "fa",
  autoRefresh: true,
  refreshInterval: 30,
  compactTables: true,
  showTableToolbars: true,
  mediaPathMode: "auto",
  websocketStatusCheck: true,
};

const defaultProcessingSettings: BackendProcessingSettings = {
  enable_processing: true,
  margin_level: 1,
  draw_box: true,
  draw_face: true,
  draw_skeleton: false,
  draw_zones: true,
  face_rec_score: 0.4,
  face_det_score: 0.4,
  human_det_score: 0.4,
  confirmation_threshold: 0.6,
};

const defaultPlateSettings: BackendPlateSettings = {
  vehicle_confidence: 0.35,
  plate_confidence: 0.3,
  ocr_confidence: 0.5,
  min_vehicle_width_pixels: 120,
  min_vehicle_height_pixels: 80,
  min_vehicle_area_ratio: 0.025,
  vehicle_crop_padding_ratio: 0.05,
};

const normalizePlateSettings = (
  snapshot: Partial<BackendPlateSettings>,
  current: BackendPlateSettings = defaultPlateSettings,
): BackendPlateSettings => ({
  vehicle_confidence: Number(snapshot.vehicle_confidence ?? current.vehicle_confidence),
  plate_confidence: Number(snapshot.plate_confidence ?? current.plate_confidence),
  ocr_confidence: Number(snapshot.ocr_confidence ?? current.ocr_confidence),
  min_vehicle_width_pixels: Number(snapshot.min_vehicle_width_pixels ?? current.min_vehicle_width_pixels),
  min_vehicle_height_pixels: Number(snapshot.min_vehicle_height_pixels ?? current.min_vehicle_height_pixels),
  min_vehicle_area_ratio: Number(snapshot.min_vehicle_area_ratio ?? current.min_vehicle_area_ratio),
  vehicle_crop_padding_ratio: Number(snapshot.vehicle_crop_padding_ratio ?? current.vehicle_crop_padding_ratio),
  revision: typeof snapshot.revision === "number" ? snapshot.revision : current.revision,
  updated_at_utc: typeof snapshot.updated_at_utc === "string" ? snapshot.updated_at_utc : current.updated_at_utc,
});

const defaultFireSmokeSettings: BackendFireSmokeSettings = {
  window_seconds: 3,
  low_count: 5,
  medium_count: 10,
  high_count: 20,
};

const normalizeFireSmokeSettings = (
  snapshot: Partial<BackendFireSmokeSettings>,
  current: BackendFireSmokeSettings = defaultFireSmokeSettings,
): BackendFireSmokeSettings => ({
  window_seconds: Number(snapshot.window_seconds ?? current.window_seconds),
  low_count: Number(snapshot.low_count ?? current.low_count),
  medium_count: Number(snapshot.medium_count ?? current.medium_count),
  high_count: Number(snapshot.high_count ?? current.high_count),
  revision: typeof snapshot.revision === "number" ? snapshot.revision : current.revision,
  updated_at_utc: typeof snapshot.updated_at_utc === "string" ? snapshot.updated_at_utc : current.updated_at_utc,
});

const normalizeBackendProcessingSettings = (
  snapshot: BackendGeneralSettingsSnapshot,
  current: BackendProcessingSettings = defaultProcessingSettings,
): BackendProcessingSettings => {
  const recognitionThreshold = snapshot.operational?.face_recognition_threshold;
  return {
    ...current,
    draw_box: snapshot.display?.draw_box ?? current.draw_box,
    draw_face: snapshot.display?.draw_face ?? current.draw_face,
    draw_skeleton: snapshot.display?.draw_skeleton ?? current.draw_skeleton,
    draw_zones: snapshot.display?.draw_zones ?? current.draw_zones,
    face_det_score: snapshot.operational?.face_detection_confidence ?? current.face_det_score,
    human_det_score: snapshot.operational?.face_human_confidence ?? current.human_det_score,
    face_rec_score: recognitionThreshold ?? current.face_rec_score,
    confirmation_threshold: recognitionThreshold ?? current.confirmation_threshold,
  };
};

const navigationItems: NavigationItem[] = [
  {
    id: "frontend",
    title: "رابط و رفتار فرانت",
    description: "هویت سامانه، تازه‌سازی، جدول‌ها و رسانه",
    icon: LayoutDashboard,
    count: 8,
  },
  {
    id: "processing",
    title: "پردازش سراسری",
    description: "سوییچ‌ها، امتیازها و آستانه‌های بک‌اند",
    icon: Gauge,
    count: 10,
  },
  {
    id: "plate",
    title: "تنظیمات پلاک",
    description: "آستانه‌ها، ابعاد خودرو و حاشیه برش",
    icon: CarFront,
    count: 7,
  },
  {
    id: "fire",
    title: "تنظیمات حریق و دود",
    description: "پنجره زمانی و آستانه‌های شدت رخداد",
    icon: Flame,
    count: 4,
  },
  {
    id: "appearance",
    title: "ظاهر و خوانایی",
    description: "تم، رنگ، فونت، اندازه و کنتراست",
    icon: Palette,
    count: 5,
  },
  {
    id: "connections",
    title: "اتصال و وضعیت",
    description: "سلامت سرویس‌ها، همگام‌سازی و endpointها",
    icon: Wifi,
    count: 7,
  },
];

const languageOptions = [
  { value: "fa", label: "فارسی" },
  { value: "en", label: "English" },
];

const refreshIntervalOptions = [
  { value: 15, label: "۱۵ ثانیه" },
  { value: 30, label: "۳۰ ثانیه" },
  { value: 60, label: "۱ دقیقه" },
  { value: 300, label: "۵ دقیقه" },
];

const mediaPathModeOptions = [
  { value: "auto", label: "تشخیص خودکار مسیر رسانه" },
  { value: "http-only", label: "فقط URLهای HTTP/HTTPS" },
  { value: "relative", label: "مسیر نسبی نسبت به بک‌اند" },
];

const fontFamilyOptions: { value: AppFontFamily; label: string }[] = [
  { value: "vazir", label: "وزیر" },
  { value: "tahoma", label: "Tahoma" },
  { value: "system", label: "فونت سیستم" },
  { value: "inter", label: "Inter" },
  { value: "roboto", label: "Roboto" },
  { value: "poppins", label: "Poppins" },
  { value: "lato", label: "Lato" },
  { value: "montserrat", label: "Montserrat" },
  { value: "vazirCode", label: "Vazir Code" },
  { value: "shabnam", label: "Shabnam" },
  { value: "samim", label: "Samim" },
];

const fontScaleOptions: { value: AppFontScale; label: string }[] = [
  { value: "compact", label: "فشرده" },
  { value: "normal", label: "استاندارد" },
  { value: "comfortable", label: "خواناتر" },
];

const textToneOptions: { value: AppTextTone; label: string }[] = [
  { value: "default", label: "پیش‌فرض" },
  { value: "highContrast", label: "کنتراست بالا" },
  { value: "soft", label: "نرم" },
];

const readStoredSettings = (): StoredSettings => {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem("app_settings") || "{}") as StoredSettings;
  } catch {
    return {};
  }
};

const formatDateTime = (value?: unknown) =>
  formatBrowserLocalDateTime(value, {
    placeholder: "ثبت نشده",
    options: { dateStyle: "medium", timeStyle: "short" },
  });

const clampScore = (value: number) => Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
const clampMargin = (value: number) => Math.min(5, Math.max(1, Number.isFinite(value) ? value : 1));
const formatRangeValue = (value: number, step: number, suffix?: string) => {
  const stepText = String(step);
  const precision = stepText.includes(".") ? stepText.split(".")[1]?.length ?? 0 : 0;
  const formatted = value.toFixed(precision);
  return suffix ? `${formatted} ${suffix}` : formatted;
};

function SectionHeader({ eyebrow, icon: Icon, title, description, action }: SectionHeaderProps) {
  return (
    <header className={styles.sectionHeader}>
      <div className={styles.sectionHeaderCopy}>
        {eyebrow && <span className={styles.sectionEyebrow}>{eyebrow}</span>}
        <div className={styles.sectionTitleRow}>
          <span className={styles.sectionIcon} aria-hidden="true">
            <Icon size={20} strokeWidth={1.8} />
          </span>
          <div>
            <h2 className={styles.sectionTitle}>{title}</h2>
            <p className={styles.sectionDescription}>{description}</p>
          </div>
        </div>
      </div>
      {action && <div className={styles.sectionAction}>{action}</div>}
    </header>
  );
}

function ToggleCard({ title, description, checked, onChange, disabled = false }: ToggleCardProps) {
  return (
    <label className={cx(styles.toggleCard, disabled && styles.controlDisabled)}>
      <span className={styles.toggleCopy}>
        <span className={styles.toggleTitle}>{title}</span>
        <span className={styles.toggleDescription}>{description}</span>
      </span>
      <span className={styles.switchTrack} data-checked={checked ? "true" : "false"} aria-hidden="true">
        <span className={styles.switchThumb} />
      </span>
      <input type="checkbox" role="switch" aria-checked={checked} className={styles.switchInput} checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
    </label>
  );
}

function RangeControl({ label, description, value, min, max, step, suffix, disabled = false, onChange }: RangeControlProps) {
  const percent = ((value - min) / (max - min)) * 100;
  return (
    <div className={cx(styles.rangeCard, disabled && styles.controlDisabled)}>
      <div className={styles.rangeHeader}>
        <div className={styles.rangeCopy}>
          <span className={styles.rangeLabel}>{label}</span>
          <span className={styles.rangeDescription}>{description}</span>
        </div>
        <span className={styles.rangeValue}>{formatRangeValue(value, step, suffix)}</span>
      </div>
      <input className={styles.rangeInput} type="range" min={min} max={max} step={step} value={value} disabled={disabled} style={{ ["--range-progress" as string]: `${percent}%` }} onChange={(event) => onChange(Number(event.target.value))} />
    </div>
  );
}

export default function GeneralSettingsPage() {
  const { user } = useAuth();
  const canEditProcessingSettings = canManageSystemSettings(user);

  const { theme, toggleTheme, palette, palettes, fontFamily, fontScale, textTone, setPalette, setFontFamily, setFontScale, setTextTone } = useTheme();

  const [activeSection, setActiveSection] = useState<SectionId>("frontend");
  const [frontendSettings, setFrontendSettings] = useState<FrontendSettings>(defaultFrontendSettings);
  const [processingSettings, setProcessingSettings] = useState<BackendProcessingSettings>(defaultProcessingSettings);
  const [plateSettings, setPlateSettings] = useState<BackendPlateSettings>(defaultPlateSettings);
  const [fireSmokeSettings, setFireSmokeSettings] = useState<BackendFireSmokeSettings>(defaultFireSmokeSettings);
  const [checkingBackend, setCheckingBackend] = useState(false);
  const [backendStatus, setBackendStatus] = useState<"unknown" | "online" | "offline">("unknown");
  const [lastSavedAt, setLastSavedAt] = useState<string>("");
  const [processingLoading, setProcessingLoading] = useState(false);
  const [processingSaving, setProcessingSaving] = useState(false);
  const [processingLastSync, setProcessingLastSync] = useState<string>("");
  const [plateSettingsLoading, setPlateSettingsLoading] = useState(false);
  const [plateSettingsSaving, setPlateSettingsSaving] = useState(false);
  const [plateSettingsLastSync, setPlateSettingsLastSync] = useState<string>("");
  const [fireSmokeSettingsLoading, setFireSmokeSettingsLoading] = useState(false);
  const [fireSmokeSettingsSaving, setFireSmokeSettingsSaving] = useState(false);
  const [fireSmokeSettingsLastSync, setFireSmokeSettingsLastSync] = useState<string>("");

  const colorThemeOptions = useMemo(() => palettes.map((item) => ({ value: item.value, label: item.label })), [palettes]);

  const activeSectionInfo = navigationItems.find((item) => item.id === activeSection) ?? navigationItems[0];
  const activePalette = palettes.find((item) => item.value === palette) ?? palettes[0];
  const activePaletteLabel = activePalette?.label ?? palette;
  const backendStatusLabel = backendStatus === "online" ? "آنلاین" : backendStatus === "offline" ? "قطع" : "نامشخص";
  const refreshLabel = refreshIntervalOptions.find((item) => item.value === frontendSettings.refreshInterval)?.label ?? `${frontendSettings.refreshInterval} ثانیه`;
  const frontendActiveCount = useMemo(() => [frontendSettings.autoRefresh, frontendSettings.compactTables, frontendSettings.showTableToolbars, frontendSettings.websocketStatusCheck].filter(Boolean).length, [frontendSettings]);

  const loadProcessingSettings = async () => {
    setProcessingLoading(true);
    try {
      const response = await authFetch(URLs.fastapi.generalSettings, {
        cache: "no-store",
      });
      if (!response.ok) throw await response.json().catch(() => response.statusText);
      const data = (await response.json()) as BackendGeneralSettingsSnapshot;
      setProcessingSettings((current: BackendProcessingSettings) => normalizeBackendProcessingSettings(data, current));
      setProcessingLastSync(new Date().toISOString());
      setBackendStatus("online");
    } catch (error) {
      setBackendStatus("offline");
      toastApiError(error, "خطا در دریافت تنظیمات پردازش");
    } finally {
      setProcessingLoading(false);
    }
  };

  const loadPlateSettings = async () => {
    setPlateSettingsLoading(true);
    try {
      const response = await authFetch(URLs.fastapi.plateSettingsGeneral, {
        cache: "no-store",
      });
      if (!response.ok) throw await response.json().catch(() => response.statusText);
      const data = (await response.json()) as BackendPlateSettings;
      setPlateSettings((current: BackendPlateSettings) => normalizePlateSettings(data, current));
      setPlateSettingsLastSync(new Date().toISOString());
      setBackendStatus("online");
    } catch (error) {
      setBackendStatus("offline");
      toastApiError(error, "خطا در دریافت تنظیمات تشخیص پلاک");
    } finally {
      setPlateSettingsLoading(false);
    }
  };

  const loadFireSmokeSettings = async () => {
    setFireSmokeSettingsLoading(true);
    try {
      const response = await authFetch(URLs.fastapi.fireSmokeSettings, {
        cache: "no-store",
      });
      if (!response.ok) throw await response.json().catch(() => response.statusText);
      const data = (await response.json()) as BackendFireSmokeSettings;
      setFireSmokeSettings((current: BackendFireSmokeSettings) => normalizeFireSmokeSettings(data, current));
      setFireSmokeSettingsLastSync(new Date().toISOString());
      setBackendStatus("online");
    } catch (error) {
      setBackendStatus("offline");
      toastApiError(error, "خطا در دریافت تنظیمات تشخیص حریق و دود");
    } finally {
      setFireSmokeSettingsLoading(false);
    }
  };

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      const stored = readStoredSettings();
      setFrontendSettings({ ...defaultFrontendSettings, ...(stored.general ?? {}) });
      setLastSavedAt(typeof stored.backend?.lastFrontendSync === "string" ? stored.backend.lastFrontendSync : "");
      void loadProcessingSettings();
      void loadPlateSettings();
      void loadFireSmokeSettings();
    }, 0);
    return () => window.clearTimeout(timeoutId);
  }, []);

  const updateFrontendSetting = <K extends keyof FrontendSettings>(key: K, value: FrontendSettings[K]) => {
    setFrontendSettings((prev) => ({ ...prev, [key]: value }));
  };

  const updateProcessingSetting = <K extends keyof BackendProcessingSettings>(key: K, value: BackendProcessingSettings[K]) => {
    setProcessingSettings((prev) => {
      if ((key === "face_rec_score" || key === "confirmation_threshold") && typeof value === "number") {
        return { ...prev, face_rec_score: value, confirmation_threshold: value };
      }
      return { ...prev, [key]: value };
    });
  };

  const updatePlateSetting = <K extends keyof BackendPlateSettings>(key: K, value: BackendPlateSettings[K]) => {
    setPlateSettings((previous: BackendPlateSettings) => ({ ...previous, [key]: value }));
  };

  const updateFireSmokeSetting = <K extends keyof BackendFireSmokeSettings>(key: K, value: BackendFireSmokeSettings[K]) => {
    setFireSmokeSettings((previous: BackendFireSmokeSettings) => ({ ...previous, [key]: value }));
  };

  const saveFrontendSettings = async () => {
    if (!frontendSettings.siteName.trim()) {
      toastError("نام سامانه الزامی است", "خطای اعتبارسنجی");
      return;
    }

    const syncTime = new Date().toISOString();
    const stored = readStoredSettings();
    const next: StoredSettings = {
      ...stored,
      general: {
        ...(stored.general ?? {}),
        ...frontendSettings,
        siteName: frontendSettings.siteName.trim(),
      },
      appearance: {
        ...(stored.appearance ?? {}),
        theme,
        palette,
        fontFamily,
        fontScale,
        textTone,
      },
      backend: {
        ...(stored.backend ?? {}),
        apiBaseUrl: URLs.fastapi.base,
        apiPrefix: URLs.fastapi.api,
        holidaysEndpoint: URLs.fastapi.holidays,
        generalSettingsEndpoint: URLs.fastapi.generalSettings,
        plateSettingsEndpoint: URLs.fastapi.plateSettingsGeneral,
        fireSmokeSettingsEndpoint: URLs.fastapi.fireSmokeSettings,
        websocketBaseUrl: URLs.websocket.base,
        lastFrontendSync: syncTime,
      },
    };

    localStorage.setItem("app_settings", JSON.stringify(next));
    window.dispatchEvent(new Event("storage"));
    setLastSavedAt(syncTime);
    void alertSuccess("تنظیمات ظاهری و تجربه کاربری ذخیره شد.", "ذخیره موفق");
  };

  const validateProcessingSettings = () => {
    if (processingSettings.margin_level < 1 || processingSettings.margin_level > 5) {
      toastError("سطح حاشیه باید بین ۱ تا ۵ باشد", "خطای اعتبارسنجی");
      return false;
    }
    const scores = [processingSettings.face_rec_score, processingSettings.face_det_score, processingSettings.human_det_score, processingSettings.confirmation_threshold];
    if (scores.some((score) => score < 0 || score > 1)) {
      toastError("امتیازها و آستانه‌ها باید بین ۰ و ۱ باشند", "خطای اعتبارسنجی");
      return false;
    }
    if (processingSettings.face_rec_score > processingSettings.confirmation_threshold) {
      toastError("آستانه تشخیص چهره نمی‌تواند بیشتر از آستانه تأیید هویت باشد", "خطای اعتبارسنجی");
      return false;
    }
    return true;
  };

  const saveProcessingSettings = async () => {
    if (!canEditProcessingSettings) {
      toastError("برای تغییر تنظیمات پردازش، نقش مدیر یا ابرمدیر لازم است.", "دسترسی محدود");
      return;
    }
    if (!validateProcessingSettings() || processingSaving) return;
    setProcessingSaving(true);
    try {
      const payload = {
        display: {
          draw_box: processingSettings.draw_box,
          draw_face: processingSettings.draw_face,
          draw_skeleton: processingSettings.draw_skeleton,
          draw_zones: processingSettings.draw_zones,
        },
        operational: {
          face_recognition_threshold: clampScore(processingSettings.confirmation_threshold),
          face_detection_confidence: clampScore(processingSettings.face_det_score),
          face_human_confidence: clampScore(processingSettings.human_det_score),
        },
      };
      const response = await authFetch(URLs.fastapi.generalSettings, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw await response.json().catch(() => response.statusText);
      const data = (await response.json()) as BackendGeneralSettingsSnapshot;
      setProcessingSettings((current: BackendProcessingSettings) => normalizeBackendProcessingSettings(data, current));
      setProcessingLastSync(new Date().toISOString());
      setBackendStatus("online");
      void alertSuccess("تنظیمات پردازش بک‌اند با موفقیت ذخیره شد.", "ذخیره موفق");
    } catch (error) {
      toastApiError(error, "خطا در ذخیره تنظیمات پردازش");
    } finally {
      setProcessingSaving(false);
    }
  };

  const resetProcessingSettings = async () => {
    if (!canEditProcessingSettings) {
      toastError("برای بازنشانی تنظیمات پردازش، نقش مدیر یا ابرمدیر لازم است.", "دسترسی محدود");
      return;
    }
    setProcessingSaving(true);
    try {
      const response = await authFetch(`${URLs.fastapi.generalSettings}/reset`, { method: "POST" });
      if (!response.ok) throw await response.json().catch(() => response.statusText);
      const data = (await response.json()) as BackendGeneralSettingsSnapshot;
      setProcessingSettings((current: BackendProcessingSettings) => normalizeBackendProcessingSettings(data, current));
      setProcessingLastSync(new Date().toISOString());
      void alertSuccess("تنظیمات پردازش به مقدار پیش‌فرض برگشت.", "بازنشانی موفق");
    } catch (error) {
      toastApiError(error, "خطا در بازنشانی تنظیمات پردازش");
    } finally {
      setProcessingSaving(false);
    }
  };

  const validatePlateSettings = () => {
    const confidenceValues = [plateSettings.vehicle_confidence, plateSettings.plate_confidence, plateSettings.ocr_confidence];
    if (confidenceValues.some((value) => !Number.isFinite(value) || value < 0 || value > 1)) {
      toastError("آستانه‌های تشخیص خودرو، پلاک و OCR باید بین ۰ و ۱ باشند.", "خطای اعتبارسنجی");
      return false;
    }
    const dimensions = [plateSettings.min_vehicle_width_pixels, plateSettings.min_vehicle_height_pixels];
    if (dimensions.some((value) => !Number.isInteger(value) || value < 1 || value > 4096)) {
      toastError("حداقل عرض و ارتفاع خودرو باید عدد صحیح بین ۱ تا ۴۰۹۶ پیکسل باشد.", "خطای اعتبارسنجی");
      return false;
    }
    if (!Number.isFinite(plateSettings.min_vehicle_area_ratio) || plateSettings.min_vehicle_area_ratio < 0 || plateSettings.min_vehicle_area_ratio > 1) {
      toastError("حداقل نسبت مساحت خودرو باید بین ۰ و ۱ باشد.", "خطای اعتبارسنجی");
      return false;
    }
    if (!Number.isFinite(plateSettings.vehicle_crop_padding_ratio) || plateSettings.vehicle_crop_padding_ratio < 0 || plateSettings.vehicle_crop_padding_ratio > 0.5) {
      toastError("نسبت حاشیه برش خودرو باید بین ۰ و ۰٫۵ باشد.", "خطای اعتبارسنجی");
      return false;
    }
    return true;
  };

  const savePlateSettings = async () => {
    if (!canEditProcessingSettings) {
      toastError("برای تغییر تنظیمات تشخیص پلاک، نقش مدیر یا ابرمدیر لازم است.", "دسترسی محدود");
      return;
    }
    if (!validatePlateSettings() || plateSettingsSaving) return;
    setPlateSettingsSaving(true);
    try {
      const payload = {
        vehicle_confidence: clampScore(plateSettings.vehicle_confidence),
        plate_confidence: clampScore(plateSettings.plate_confidence),
        ocr_confidence: clampScore(plateSettings.ocr_confidence),
        min_vehicle_width_pixels: Math.trunc(plateSettings.min_vehicle_width_pixels),
        min_vehicle_height_pixels: Math.trunc(plateSettings.min_vehicle_height_pixels),
        min_vehicle_area_ratio: clampScore(plateSettings.min_vehicle_area_ratio),
        vehicle_crop_padding_ratio: Math.min(0.5, Math.max(0, plateSettings.vehicle_crop_padding_ratio)),
      };
      const response = await authFetch(URLs.fastapi.plateSettingsGeneral, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw await response.json().catch(() => response.statusText);
      const data = (await response.json()) as BackendPlateSettings;
      setPlateSettings((current: BackendPlateSettings) => normalizePlateSettings(data, current));
      setPlateSettingsLastSync(new Date().toISOString());
      setBackendStatus("online");
      void alertSuccess("تنظیمات تشخیص پلاک با موفقیت ذخیره شد.", "ذخیره موفق");
    } catch (error) {
      toastApiError(error, "خطا در ذخیره تنظیمات تشخیص پلاک");
    } finally {
      setPlateSettingsSaving(false);
    }
  };

  const validateFireSmokeSettings = () => {
    if (!Number.isFinite(fireSmokeSettings.window_seconds) || fireSmokeSettings.window_seconds < 0.25 || fireSmokeSettings.window_seconds > 300) {
      toastError("پنجره زمانی تشخیص حریق و دود باید بین ۰٫۲۵ تا ۳۰۰ ثانیه باشد.", "خطای اعتبارسنجی");
      return false;
    }
    const counts = [fireSmokeSettings.low_count, fireSmokeSettings.medium_count, fireSmokeSettings.high_count];
    if (counts.some((value) => !Number.isInteger(value) || value < 1 || value > 100000)) {
      toastError("آستانه‌های تعداد رخداد باید عدد صحیح بین ۱ تا ۱۰۰٬۰۰۰ باشند.", "خطای اعتبارسنجی");
      return false;
    }
    if (!(fireSmokeSettings.low_count < fireSmokeSettings.medium_count && fireSmokeSettings.medium_count < fireSmokeSettings.high_count)) {
      toastError("ترتیب آستانه‌ها باید پایین < متوسط < بالا باشد.", "خطای اعتبارسنجی");
      return false;
    }
    return true;
  };

  const saveFireSmokeSettings = async () => {
    if (!canEditProcessingSettings) {
      toastError("برای تغییر تنظیمات تشخیص حریق و دود، نقش مدیر یا ابرمدیر لازم است.", "دسترسی محدود");
      return;
    }
    if (!validateFireSmokeSettings() || fireSmokeSettingsSaving) return;
    setFireSmokeSettingsSaving(true);
    try {
      const payload = {
        window_seconds: fireSmokeSettings.window_seconds,
        low_count: Math.trunc(fireSmokeSettings.low_count),
        medium_count: Math.trunc(fireSmokeSettings.medium_count),
        high_count: Math.trunc(fireSmokeSettings.high_count),
      };
      const response = await authFetch(URLs.fastapi.fireSmokeSettings, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw await response.json().catch(() => response.statusText);
      const data = (await response.json()) as BackendFireSmokeSettings;
      setFireSmokeSettings((current: BackendFireSmokeSettings) => normalizeFireSmokeSettings(data, current));
      setFireSmokeSettingsLastSync(new Date().toISOString());
      setBackendStatus("online");
      void alertSuccess("تنظیمات تشخیص حریق و دود با موفقیت ذخیره شد.", "ذخیره موفق");
    } catch (error) {
      toastApiError(error, "خطا در ذخیره تنظیمات تشخیص حریق و دود");
    } finally {
      setFireSmokeSettingsSaving(false);
    }
  };

  const checkBackend = async () => {
    setCheckingBackend(true);
    try {
      const response = await authFetch(URLs.fastapi.health, { cache: "no-store" });
      if (!response.ok) throw await response.json().catch(() => response.statusText);
      setBackendStatus("online");
      toastInfo("اتصال بک‌اند و WebSocket بررسی شد.", "وضعیت اتصال");
    } catch (error) {
      setBackendStatus("offline");
      toastApiError(error, "خطا در بررسی اتصال");
    } finally {
      setCheckingBackend(false);
    }
  };

  const statusPillClass = cx(styles.statusPill, backendStatus === "online" && styles.statusPillOnline, backendStatus === "offline" && styles.statusPillOffline, backendStatus === "unknown" && styles.statusPillUnknown);

  const setThemeMode = (target: "light" | "dark") => {
    if (theme !== target) toggleTheme();
  };

  return (
    <Layout title="تنظیمات عمومی" subtitle="مدیریت یکپارچه رابط کاربری، پردازش بک‌اند و اتصال سرویس‌ها" showHeader showFooter>
      <main className={cx("app-page-full", styles.page)} dir="rtl" data-theme={theme}>
        <section className={styles.hero}>
          <div className={styles.heroGlow} aria-hidden="true" />
          <div className={styles.heroMain}>
            <div className={styles.heroIcon}>
              <Settings2 size={27} strokeWidth={1.8} aria-hidden="true" />
            </div>
            <div className={styles.heroCopy}>
              <span className={styles.eyebrow}>
                <Sparkles size={14} aria-hidden="true" />
                مرکز کنترل تنظیمات سامانه
              </span>
              <h1 className={styles.heroTitle}>تنظیمات عمومی</h1>
              <p className={styles.heroDescription}>تمام قابلیت‌های قبلی این صفحه حفظ شده‌اند؛ تنظیمات فرانت در مرورگر ذخیره می‌شوند و تنظیمات پردازش مستقیماً از بک‌اند خوانده و در همان سرویس ذخیره می‌شوند.</p>
            </div>
          </div>

          <div className={styles.heroStatusGrid}>
            <div className={styles.statusCard}>
              <span className={styles.statusIcon} data-status={backendStatus}>
                <Server size={18} aria-hidden="true" />
              </span>
              <span>
                <strong>بک‌اند {backendStatusLabel}</strong>
                <small>وضعیت ارتباط سرویس‌ها</small>
              </span>
            </div>
            <div className={styles.statusCard}>
              <span className={styles.statusIcon}>
                <Activity size={18} aria-hidden="true" />
              </span>
              <span>
                <strong>پردازش {processingSettings.enable_processing ? "فعال" : "غیرفعال"}</strong>
                <small>پیش‌فرض سراسری دوربین‌ها</small>
              </span>
            </div>
            <div className={styles.statusCard}>
              <span className={styles.statusIcon}>
                <MonitorCog size={18} aria-hidden="true" />
              </span>
              <span>
                <strong>{frontendActiveCount.toLocaleString("fa-IR")} رفتار فعال</strong>
                <small>تنظیمات عملیاتی فرانت</small>
              </span>
            </div>
            <div className={styles.statusCard}>
              <span className={styles.statusIcon}>
                <ShieldCheck size={18} aria-hidden="true" />
              </span>
              <span>
                <strong>{canEditProcessingSettings ? "دسترسی ویرایش" : "فقط خواندنی"}</strong>
                <small>تنظیمات پردازش بک‌اند</small>
              </span>
            </div>
            <div className={styles.statusCard}>
              <span className={styles.statusIcon}>
                <RefreshCcw size={18} aria-hidden="true" />
              </span>
              <span>
                <strong>{formatDateTime(processingLastSync || processingSettings.updated_at || lastSavedAt)}</strong>
                <small>آخرین همگام‌سازی ثبت‌شده</small>
              </span>
            </div>
          </div>
        </section>

        <div className={styles.mobileNavigation}>
          <label htmlFor="general-settings-section">بخش تنظیمات</label>
          <select id="general-settings-section" value={activeSection} onChange={(event) => setActiveSection(event.target.value as SectionId)}>
            {navigationItems.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.workspace}>
          <aside className={styles.sidebar} aria-label="دسته‌بندی تنظیمات عمومی">
            <div className={styles.sidebarHeader}>
              <span>دسته‌بندی‌ها</span>
              <small>{navigationItems.reduce((total, item) => total + item.count, 0).toLocaleString("fa-IR")} تنظیم و اطلاعات</small>
            </div>

            <nav className={styles.navigation}>
              {navigationItems.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button key={item.id} type="button" className={styles.navigationItem} data-active={active ? "true" : "false"} onClick={() => setActiveSection(item.id)} aria-current={active ? "page" : undefined}>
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
              <p>هر تب به منبع داده مشخص خود متصل است؛ تنظیمات پلاک مستقیماً از endpoint اختصاصی بک‌اند خوانده و ذخیره می‌شوند.</p>
            </div>
          </aside>

          <section key={activeSection} className={styles.content} data-section={activeSection} aria-labelledby={`general-settings-${activeSection}`}>
            <SectionHeader
              eyebrow="تنظیمات عمومی سامانه"
              icon={activeSectionInfo.icon}
              title={activeSectionInfo.title}
              description={activeSectionInfo.description}
              action={
                activeSection === "frontend" || activeSection === "appearance" ? (
                  <button type="button" className={styles.primaryButton} onClick={saveFrontendSettings}>
                    <Save size={17} aria-hidden="true" />
                    ذخیره تنظیمات فرانت
                  </button>
                ) : activeSection === "processing" ? (
                  <span className={statusPillClass}>{processingLoading ? "در حال دریافت" : backendStatusLabel}</span>
                ) : activeSection === "plate" ? (
                  <span className={statusPillClass}>{plateSettingsLoading ? "در حال دریافت" : backendStatusLabel}</span>
                ) : activeSection === "fire" ? (
                  <span className={statusPillClass}>{fireSmokeSettingsLoading ? "در حال دریافت" : backendStatusLabel}</span>
                ) : (
                  <button type="button" className={styles.secondaryButton} onClick={checkBackend} disabled={checkingBackend}>
                    <RefreshCcw size={17} aria-hidden="true" />
                    {checkingBackend ? "در حال بررسی..." : "بررسی اتصال"}
                  </button>
                )
              }
            />

            {activeSection === "frontend" && (
              <div className={styles.sectionBody}>
                <article className={styles.settingCard}>
                  <div className={styles.cardHeading}>
                    <span className={styles.cardIcon}>
                      <Languages size={20} aria-hidden="true" />
                    </span>
                    <div>
                      <h3>هویت رابط و رفتار تازه‌سازی</h3>
                      <p>نام سامانه، زبان، بازه به‌روزرسانی و نحوه تفسیر مسیر رسانه را مدیریت کنید.</p>
                    </div>
                    <span className={styles.scopeBadge}>ذخیره محلی</span>
                  </div>

                  <div className={styles.fieldGrid}>
                    <label className={styles.fieldLabel}>
                      نام سامانه
                      <input className="app-field" value={frontendSettings.siteName} onChange={(event) => updateFrontendSetting("siteName", event.target.value)} placeholder="نام نمایشی سامانه" />
                      <span className={styles.fieldHint}>در header و بعضی بخش‌های رابط کاربری استفاده می‌شود.</span>
                    </label>

                    <label className={styles.fieldLabel}>
                      زبان رابط کاربری
                      <ComboBox options={languageOptions} value={frontendSettings.language} onChange={(value) => updateFrontendSetting("language", value as FrontendSettings["language"])} placeholder="انتخاب زبان" icon="زبان" width="100%" />
                      <span className={styles.fieldHint}>زبان اصلی پروژه فارسی و RTL است.</span>
                    </label>

                    <label className={styles.fieldLabel}>
                      بازه refresh خودکار
                      <ComboBox options={refreshIntervalOptions} value={frontendSettings.refreshInterval} onChange={(value) => updateFrontendSetting("refreshInterval", Number(value))} placeholder="انتخاب بازه" icon="⟳" width="100%" />
                      <span className={styles.fieldHint}>مقدار فعلی: {refreshLabel}</span>
                    </label>

                    <label className={styles.fieldLabel}>
                      حالت مسیر رسانه
                      <ComboBox
                        options={mediaPathModeOptions}
                        value={frontendSettings.mediaPathMode}
                        onChange={(value) => updateFrontendSetting("mediaPathMode", value as FrontendSettings["mediaPathMode"])}
                        placeholder="نوع مسیر رسانه"
                        icon="media"
                        width="100%"
                      />
                      <span className={styles.fieldHint}>برای normalize کردن مسیر تصویر و ویدئو در فرانت استفاده می‌شود.</span>
                    </label>
                  </div>
                </article>

                <article className={styles.settingCard}>
                  <div className={styles.cardHeading}>
                    <span className={styles.cardIcon}>
                      <SlidersHorizontal size={20} aria-hidden="true" />
                    </span>
                    <div>
                      <h3>رفتار صفحات و جدول‌ها</h3>
                      <p>قابلیت‌های نمایشی و realtime فرانت را بدون تغییر در بک‌اند کنترل کنید.</p>
                    </div>
                    <span className={styles.currentValue}>{frontendActiveCount.toLocaleString("fa-IR")} گزینه فعال</span>
                  </div>

                  <div className={styles.toggleGrid}>
                    <ToggleCard title="refresh خودکار" description="صفحات عملیاتی می‌توانند داده‌ها را در بازه انتخابی به‌روزرسانی کنند." checked={frontendSettings.autoRefresh} onChange={(value) => updateFrontendSetting("autoRefresh", value)} />
                    <ToggleCard title="جدول فشرده" description="تراکم جداول مدیریتی بیشتر شود تا داده بیشتری دیده شود." checked={frontendSettings.compactTables} onChange={(value) => updateFrontendSetting("compactTables", value)} />
                    <ToggleCard
                      title="نمایش toolbar جدول"
                      description="ابزارهای جستجو، export و کنترل ستون‌ها در جداول نمایش داده شود."
                      checked={frontendSettings.showTableToolbars}
                      onChange={(value) => updateFrontendSetting("showTableToolbars", value)}
                    />
                    <ToggleCard
                      title="بررسی وضعیت WebSocket"
                      description="فرانت وضعیت اتصال realtime را در بخش‌های پشتیبانی‌شده کنترل کند."
                      checked={frontendSettings.websocketStatusCheck}
                      onChange={(value) => updateFrontendSetting("websocketStatusCheck", value)}
                    />
                  </div>
                </article>

                <div className={styles.infoBanner}>
                  <Database size={20} aria-hidden="true" />
                  <div>
                    <strong>محل ذخیره تنظیمات فرانت</strong>
                    <p>این گزینه‌ها در `app_settings` مرورگر ذخیره می‌شوند و با دکمه «ذخیره تنظیمات فرانت» ثبت نهایی خواهند شد.</p>
                  </div>
                </div>
              </div>
            )}

            {activeSection === "processing" && (
              <div className={styles.sectionBody}>
                {!canEditProcessingSettings && (
                  <div className={styles.permissionNote} role="note">
                    این بخش برای شما فقط خواندنی است. ذخیره و بازنشانی تنظیمات پردازش به نقش مدیر یا ابرمدیر نیاز دارد.
                  </div>
                )}

                <div className={styles.processingToolbar}>
                  <button type="button" className={styles.secondaryButton} onClick={() => void loadProcessingSettings()} disabled={processingLoading || processingSaving}>
                    <RefreshCcw size={17} aria-hidden="true" />
                    {processingLoading ? "در حال دریافت..." : "دریافت از بک‌اند"}
                  </button>
                  <button type="button" className={styles.secondaryButton} onClick={resetProcessingSettings} disabled={processingSaving || !canEditProcessingSettings}>
                    <RefreshCcw size={17} aria-hidden="true" />
                    بازنشانی پیش‌فرض
                  </button>
                  <button type="button" className={styles.primaryButton} onClick={saveProcessingSettings} disabled={processingSaving || processingLoading || !canEditProcessingSettings}>
                    <Save size={17} aria-hidden="true" />
                    {processingSaving ? "در حال ذخیره..." : "ذخیره تنظیمات پردازش"}
                  </button>
                </div>

                <article className={styles.settingCard}>
                  <div className={styles.cardHeading}>
                    <span className={styles.cardIcon}>
                      <Activity size={20} aria-hidden="true" />
                    </span>
                    <div>
                      <h3>فعال‌سازی و لایه‌های خروجی</h3>
                      <p>رفتار پیش‌فرض پردازش و اجزایی که روی خروجی تصویری رسم می‌شوند.</p>
                    </div>
                    <span className={statusPillClass}>{backendStatusLabel}</span>
                  </div>

                  <div className={styles.toggleGrid}>
                    <ToggleCard
                      title="فعال‌سازی پردازش"
                      description="backend فعلی سوییچ پردازش سراسری قابل‌ویرایش ارائه نمی‌کند."
                      checked={processingSettings.enable_processing}
                      disabled
                      onChange={(value) => updateProcessingSetting("enable_processing", value)}
                    />
                    <ToggleCard
                      title="نمایش کادر چهره"
                      description="کادر تشخیص در خروجی و نمایش‌های پردازشی رسم شود."
                      checked={processingSettings.draw_box}
                      disabled={processingLoading || !canEditProcessingSettings}
                      onChange={(value) => updateProcessingSetting("draw_box", value)}
                    />
                    <ToggleCard
                      title="نمایش تصویر چهره"
                      description="اطلاعات و باکس مربوط به چهره در خروجی فعال باشد."
                      checked={processingSettings.draw_face}
                      disabled={processingLoading || !canEditProcessingSettings}
                      onChange={(value) => updateProcessingSetting("draw_face", value)}
                    />
                    <ToggleCard
                      title="نمایش اسکلت"
                      description="نمایش skeleton انسان در خروجی‌های پشتیبانی‌شده فعال شود."
                      checked={processingSettings.draw_skeleton}
                      disabled={processingLoading || !canEditProcessingSettings}
                      onChange={(value) => updateProcessingSetting("draw_skeleton", value)}
                    />
                    <ToggleCard
                      title="نمایش نواحی"
                      description="زون‌ها و محدوده‌های تعریف‌شده روی تصویر نمایش داده شوند."
                      checked={processingSettings.draw_zones}
                      disabled={processingLoading || !canEditProcessingSettings}
                      onChange={(value) => updateProcessingSetting("draw_zones", value)}
                    />
                  </div>
                </article>

                <article className={styles.settingCard}>
                  <div className={styles.cardHeading}>
                    <span className={styles.cardIcon}>
                      <Gauge size={20} aria-hidden="true" />
                    </span>
                    <div>
                      <h3>امتیازها و آستانه‌ها</h3>
                      <p>مقادیر واقعی endpoint تنظیمات عمومی؛ با همان اعتبارسنجی قبلی.</p>
                    </div>
                    <span className={styles.scopeBadge}>بازه ۰ تا ۱</span>
                  </div>

                  <div className={styles.processingGrid}>
                    <RangeControl
                      label="سطح حاشیه"
                      description="backend فعلی فیلد margin_level ارائه نمی‌کند."
                      value={processingSettings.margin_level}
                      min={1}
                      max={5}
                      step={0.1}
                      suffix="سطح"
                      disabled
                      onChange={(value) => updateProcessingSetting("margin_level", clampMargin(value))}
                    />
                    <RangeControl
                      label="استانه تشخیص چهره"
                      description="face_det_score؛ مقدار مجاز ۰ تا ۱"
                      value={processingSettings.face_det_score}
                      min={0}
                      max={1}
                      step={0.01}
                      disabled={processingLoading || !canEditProcessingSettings}
                      onChange={(value) => updateProcessingSetting("face_det_score", clampScore(value))}
                    />
                    <RangeControl
                      label="آستانه شناسایی چهره"
                      description="این کنترل با آستانه تأیید هویت backend همگام است."
                      value={processingSettings.face_rec_score}
                      min={0}
                      max={1}
                      step={0.01}
                      disabled={processingLoading || !canEditProcessingSettings}
                      onChange={(value) => updateProcessingSetting("face_rec_score", clampScore(value))}
                    />
                    <RangeControl
                      label="استانه تشخیص انسان"
                      description="human_det_score؛ مقدار مجاز ۰ تا ۱"
                      value={processingSettings.human_det_score}
                      min={0}
                      max={1}
                      step={0.01}
                      disabled={processingLoading || !canEditProcessingSettings}
                      onChange={(value) => updateProcessingSetting("human_det_score", clampScore(value))}
                    />
                    <RangeControl
                      label="آستانه تأیید هویت"
                      description="confirmation_threshold؛ مرز تشخیص قطعی"
                      value={processingSettings.confirmation_threshold}
                      min={0}
                      max={1}
                      step={0.01}
                      disabled={processingLoading || !canEditProcessingSettings}
                      onChange={(value) => updateProcessingSetting("confirmation_threshold", clampScore(value))}
                    />
                  </div>
                </article>
              </div>
            )}

            {activeSection === "plate" && (
              <div className={styles.sectionBody}>
                {!canEditProcessingSettings && (
                  <div className={styles.permissionNote} role="note">
                    این بخش برای شما فقط خواندنی است. ذخیره تنظیمات تشخیص پلاک به نقش مدیر یا ابرمدیر نیاز دارد.
                  </div>
                )}

                <div className={styles.processingToolbar}>
                  <button type="button" className={styles.secondaryButton} onClick={() => void loadPlateSettings()} disabled={plateSettingsLoading || plateSettingsSaving}>
                    <RefreshCcw size={17} aria-hidden="true" />
                    {plateSettingsLoading ? "در حال دریافت..." : "دریافت تنظیمات پلاک"}
                  </button>
                  <button type="button" className={styles.primaryButton} onClick={savePlateSettings} disabled={plateSettingsSaving || plateSettingsLoading || !canEditProcessingSettings}>
                    <Save size={17} aria-hidden="true" />
                    {plateSettingsSaving ? "در حال ذخیره..." : "ذخیره تنظیمات پلاک"}
                  </button>
                </div>

                <article className={styles.settingCard}>
                  <div className={styles.cardHeading}>
                    <span className={styles.cardIcon}>
                      <CarFront size={20} aria-hidden="true" />
                    </span>
                    <div>
                      <h3>آستانه‌های تشخیص و OCR</h3>
                      <p>حداقل اطمینان لازم برای پذیرش خودرو، پلاک و متن خوانده‌شده از پلاک.</p>
                    </div>
                    <span className={styles.scopeBadge}>بازه ۰ تا ۱</span>
                  </div>

                  <div className={styles.processingGrid}>
                    <RangeControl
                      label="اطمینان تشخیص خودرو"
                      description="vehicle_confidence؛ حداقل امتیاز مدل تشخیص خودرو"
                      value={plateSettings.vehicle_confidence}
                      min={0}
                      max={1}
                      step={0.01}
                      disabled={plateSettingsLoading || !canEditProcessingSettings}
                      onChange={(value) => updatePlateSetting("vehicle_confidence", clampScore(value))}
                    />
                    <RangeControl
                      label="اطمینان تشخیص پلاک"
                      description="plate_confidence؛ حداقل امتیاز کادر پلاک"
                      value={plateSettings.plate_confidence}
                      min={0}
                      max={1}
                      step={0.01}
                      disabled={plateSettingsLoading || !canEditProcessingSettings}
                      onChange={(value) => updatePlateSetting("plate_confidence", clampScore(value))}
                    />
                    <RangeControl
                      label="اطمینان OCR"
                      description="ocr_confidence؛ حداقل اطمینان متن استخراج‌شده"
                      value={plateSettings.ocr_confidence}
                      min={0}
                      max={1}
                      step={0.01}
                      disabled={plateSettingsLoading || !canEditProcessingSettings}
                      onChange={(value) => updatePlateSetting("ocr_confidence", clampScore(value))}
                    />
                  </div>
                </article>

                <article className={styles.settingCard}>
                  <div className={styles.cardHeading}>
                    <span className={styles.cardIcon}>
                      <SlidersHorizontal size={20} aria-hidden="true" />
                    </span>
                    <div>
                      <h3>ابعاد خودرو و حاشیه برش</h3>
                      <p>فیلتر اندازه خودرو و فضای اضافه اطراف crop پیش از تشخیص پلاک.</p>
                    </div>
                    <span className={styles.currentValue}>نسخه {plateSettings.revision ?? "نامشخص"}</span>
                  </div>

                  <div className={styles.fieldGrid}>
                    <label className={styles.fieldLabel}>
                      حداقل عرض خودرو (پیکسل)
                      <input
                        className="app-field"
                        type="number"
                        min={1}
                        max={4096}
                        step={1}
                        value={plateSettings.min_vehicle_width_pixels}
                        disabled={plateSettingsLoading || !canEditProcessingSettings}
                        onChange={(event: ChangeEvent<HTMLInputElement>) => updatePlateSetting("min_vehicle_width_pixels", Number(event.target.value))}
                      />
                      <span className={styles.fieldHint}>min_vehicle_width_pixels؛ عدد صحیح بین ۱ تا ۴۰۹۶</span>
                    </label>
                    <label className={styles.fieldLabel}>
                      حداقل ارتفاع خودرو (پیکسل)
                      <input
                        className="app-field"
                        type="number"
                        min={1}
                        max={4096}
                        step={1}
                        value={plateSettings.min_vehicle_height_pixels}
                        disabled={plateSettingsLoading || !canEditProcessingSettings}
                        onChange={(event: ChangeEvent<HTMLInputElement>) => updatePlateSetting("min_vehicle_height_pixels", Number(event.target.value))}
                      />
                      <span className={styles.fieldHint}>min_vehicle_height_pixels؛ عدد صحیح بین ۱ تا ۴۰۹۶</span>
                    </label>
                  </div>

                  <div className={styles.processingGrid}>
                    <RangeControl
                      label="حداقل نسبت مساحت خودرو"
                      description="min_vehicle_area_ratio؛ سهم خودرو از کل تصویر"
                      value={plateSettings.min_vehicle_area_ratio}
                      min={0}
                      max={1}
                      step={0.001}
                      disabled={plateSettingsLoading || !canEditProcessingSettings}
                      onChange={(value) => updatePlateSetting("min_vehicle_area_ratio", clampScore(value))}
                    />
                    <RangeControl
                      label="نسبت حاشیه برش خودرو"
                      description="vehicle_crop_padding_ratio؛ فضای اضافه اطراف crop"
                      value={plateSettings.vehicle_crop_padding_ratio}
                      min={0}
                      max={0.5}
                      step={0.01}
                      disabled={plateSettingsLoading || !canEditProcessingSettings}
                      onChange={(value) => updatePlateSetting("vehicle_crop_padding_ratio", Math.min(0.5, Math.max(0, value)))}
                    />
                  </div>

                  <p className={styles.fieldHint}>آخرین همگام‌سازی: {formatDateTime(plateSettingsLastSync || plateSettings.updated_at_utc)}</p>
                </article>
              </div>
            )}

            {activeSection === "fire" && (
              <div className={styles.sectionBody}>
                {!canEditProcessingSettings && (
                  <div className={styles.permissionNote} role="note">
                    این بخش برای شما فقط خواندنی است. ذخیره تنظیمات تشخیص حریق و دود به نقش مدیر یا ابرمدیر نیاز دارد.
                  </div>
                )}

                <div className={styles.processingToolbar}>
                  <button type="button" className={styles.secondaryButton} onClick={() => void loadFireSmokeSettings()} disabled={fireSmokeSettingsLoading || fireSmokeSettingsSaving}>
                    <RefreshCcw size={17} aria-hidden="true" />
                    {fireSmokeSettingsLoading ? "در حال دریافت..." : "دریافت تنظیمات حریق"}
                  </button>
                  <button type="button" className={styles.primaryButton} onClick={saveFireSmokeSettings} disabled={fireSmokeSettingsSaving || fireSmokeSettingsLoading || !canEditProcessingSettings}>
                    <Save size={17} aria-hidden="true" />
                    {fireSmokeSettingsSaving ? "در حال ذخیره..." : "ذخیره تنظیمات حریق"}
                  </button>
                </div>

                <article className={styles.settingCard}>
                  <div className={styles.cardHeading}>
                    <span className={styles.cardIcon}>
                      <Flame size={20} aria-hidden="true" />
                    </span>
                    <div>
                      <h3>پنجره زمانی تشخیص</h3>
                      <p>بازه‌ای که تعداد تشخیص‌های حریق و دود برای تعیین شدت رخداد در آن جمع می‌شود.</p>
                    </div>
                    <span className={styles.currentValue}>نسخه {fireSmokeSettings.revision ?? "نامشخص"}</span>
                  </div>

                  <div className={styles.processingGrid}>
                    <RangeControl
                      label="مدت پنجره زمانی"
                      description="window_seconds؛ بازه تجمیع تشخیص‌ها"
                      value={fireSmokeSettings.window_seconds}
                      min={0.25}
                      max={300}
                      step={0.25}
                      suffix="ثانیه"
                      disabled={fireSmokeSettingsLoading || !canEditProcessingSettings}
                      onChange={(value) => updateFireSmokeSetting("window_seconds", value)}
                    />
                  </div>
                </article>

                <article className={styles.settingCard}>
                  <div className={styles.cardHeading}>
                    <span className={styles.cardIcon}>
                      <SlidersHorizontal size={20} aria-hidden="true" />
                    </span>
                    <div>
                      <h3>آستانه‌های شدت رخداد</h3>
                      <p>تعداد تشخیص لازم برای طبقه‌بندی شدت پایین، متوسط و بالا در هر پنجره زمانی.</p>
                    </div>
                    <span className={styles.scopeBadge}>پایین &lt; متوسط &lt; بالا</span>
                  </div>

                  <div className={styles.fieldGrid}>
                    <label className={styles.fieldLabel}>
                      آستانه شدت پایین
                      <input
                        className="app-field"
                        type="number"
                        min={1}
                        max={100000}
                        step={1}
                        value={fireSmokeSettings.low_count}
                        disabled={fireSmokeSettingsLoading || !canEditProcessingSettings}
                        onChange={(event: ChangeEvent<HTMLInputElement>) => updateFireSmokeSetting("low_count", Number(event.target.value))}
                      />
                      <span className={styles.fieldHint}>low_count؛ عدد صحیح بین ۱ تا ۱۰۰٬۰۰۰</span>
                    </label>
                    <label className={styles.fieldLabel}>
                      آستانه شدت متوسط
                      <input
                        className="app-field"
                        type="number"
                        min={2}
                        max={100000}
                        step={1}
                        value={fireSmokeSettings.medium_count}
                        disabled={fireSmokeSettingsLoading || !canEditProcessingSettings}
                        onChange={(event: ChangeEvent<HTMLInputElement>) => updateFireSmokeSetting("medium_count", Number(event.target.value))}
                      />
                      <span className={styles.fieldHint}>medium_count؛ باید بیشتر از آستانه پایین باشد</span>
                    </label>
                    <label className={styles.fieldLabel}>
                      آستانه شدت بالا
                      <input
                        className="app-field"
                        type="number"
                        min={3}
                        max={100000}
                        step={1}
                        value={fireSmokeSettings.high_count}
                        disabled={fireSmokeSettingsLoading || !canEditProcessingSettings}
                        onChange={(event: ChangeEvent<HTMLInputElement>) => updateFireSmokeSetting("high_count", Number(event.target.value))}
                      />
                      <span className={styles.fieldHint}>high_count؛ باید بیشتر از آستانه متوسط باشد</span>
                    </label>
                  </div>

                  <p className={styles.fieldHint}>آخرین همگام‌سازی: {formatDateTime(fireSmokeSettingsLastSync || fireSmokeSettings.updated_at_utc)}</p>
                </article>
              </div>
            )}

            {activeSection === "appearance" && (
              <div className={styles.sectionBody}>
                <article className={styles.settingCard}>
                  <div className={styles.cardHeading}>
                    <span className={styles.cardIcon}>{theme === "dark" ? <Moon size={20} aria-hidden="true" /> : <Sun size={20} aria-hidden="true" />}</span>
                    <div>
                      <h3>حالت نمایش</h3>
                      <p>حالت روشن یا تاریک را متناسب با محیط کاری انتخاب کنید.</p>
                    </div>
                    <span className={styles.currentValue}>{theme === "dark" ? "تاریک" : "روشن"}</span>
                  </div>

                  <div className={styles.modeGrid} role="radiogroup" aria-label="حالت نمایش">
                    <button type="button" className={styles.modeCard} data-active={theme === "light" ? "true" : "false"} role="radio" aria-checked={theme === "light"} onClick={() => setThemeMode("light")}>
                      <span className={cx(styles.modePreview, styles.lightPreview)}>
                        <i />
                        <i />
                        <i />
                      </span>
                      <span className={styles.modeLabel}>
                        <Sun size={19} aria-hidden="true" />
                        <span>
                          <strong>حالت روشن</strong>
                          <small>مناسب محیط‌های پرنور</small>
                        </span>
                      </span>
                      {theme === "light" && <Check size={17} className={styles.selectedCheck} aria-hidden="true" />}
                    </button>

                    <button type="button" className={styles.modeCard} data-active={theme === "dark" ? "true" : "false"} role="radio" aria-checked={theme === "dark"} onClick={() => setThemeMode("dark")}>
                      <span className={cx(styles.modePreview, styles.darkPreview)}>
                        <i />
                        <i />
                        <i />
                      </span>
                      <span className={styles.modeLabel}>
                        <Moon size={19} aria-hidden="true" />
                        <span>
                          <strong>حالت تاریک</strong>
                          <small>کاهش درخشش و خستگی چشم</small>
                        </span>
                      </span>
                      {theme === "dark" && <Check size={17} className={styles.selectedCheck} aria-hidden="true" />}
                    </button>
                  </div>
                </article>

                <article className={styles.settingCard}>
                  <div className={styles.cardHeading}>
                    <span className={styles.cardIcon}>
                      <Type size={20} aria-hidden="true" />
                    </span>
                    <div>
                      <h3>فونت و خوانایی</h3>
                      <p>خانواده فونت، مقیاس متن و شدت کنتراست را برای کل رابط تعیین کنید.</p>
                    </div>
                    <span className={styles.scopeBadge}>اعمال سراسری</span>
                  </div>

                  <div className={styles.fieldGridThree}>
                    <label className={styles.fieldLabel}>
                      خانواده فونت
                      <ComboBox options={fontFamilyOptions} value={fontFamily} onChange={(value) => setFontFamily(value as AppFontFamily)} placeholder="انتخاب فونت" icon="Aa" width="100%" />
                    </label>
                    <label className={styles.fieldLabel}>
                      مقیاس متن
                      <ComboBox options={fontScaleOptions} value={fontScale} onChange={(value) => setFontScale(value as AppFontScale)} placeholder="انتخاب مقیاس" icon="T" width="100%" />
                    </label>
                    <label className={styles.fieldLabel}>
                      کنتراست متن
                      <ComboBox options={textToneOptions} value={textTone} onChange={(value) => setTextTone(value as AppTextTone)} placeholder="انتخاب کنتراست" icon="contrast" width="100%" />
                    </label>
                  </div>
                </article>

                <article className={styles.settingCard}>
                  <div className={styles.cardHeading}>
                    <span className={styles.cardIcon} style={{ color: activePalette?.color }}>
                      <Palette size={20} aria-hidden="true" />
                    </span>
                    <div>
                      <h3>رنگ پوسته</h3>
                      <p>رنگ اصلی دکمه‌ها، وضعیت‌های فعال و تأکیدهای بصری سامانه.</p>
                    </div>
                    <span className={styles.currentValue}>
                      <i style={{ backgroundColor: activePalette?.color }} />
                      {activePaletteLabel}
                    </span>
                  </div>

                  <div className={styles.paletteSelectRow}>
                    <label className={styles.fieldLabel}>
                      رنگ فعال
                      <ComboBox options={colorThemeOptions} value={palette} onChange={(value) => setPalette(value as ThemePalette)} placeholder="انتخاب رنگ" icon="color" width="100%" />
                    </label>
                  </div>

                  <div className={styles.paletteGrid} role="radiogroup" aria-label="رنگ پوسته">
                    {palettes.map((item) => {
                      const selected = palette === item.value;
                      return (
                        <button key={item.value} type="button" className={styles.paletteOption} data-active={selected ? "true" : "false"} role="radio" aria-checked={selected} onClick={() => setPalette(item.value)}>
                          <span className={styles.paletteSwatch} style={{ backgroundColor: item.color }}>
                            {selected && <Check size={16} aria-hidden="true" />}
                          </span>
                          <span>{item.label}</span>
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
                    <small>تغییرات ThemeProvider بلافاصله اعمال می‌شوند</small>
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

            {activeSection === "connections" && (
              <div className={styles.sectionBody}>
                <div className={styles.connectionSummaryGrid}>
                  <article className={styles.summaryCard}>
                    <span className={styles.summaryIcon}>
                      <Database size={20} aria-hidden="true" />
                    </span>
                    <span>
                      <small>آخرین ذخیره فرانت</small>
                      <strong>{formatDateTime(lastSavedAt)}</strong>
                    </span>
                  </article>
                  <article className={styles.summaryCard}>
                    <span className={styles.summaryIcon}>
                      <RefreshCcw size={20} aria-hidden="true" />
                    </span>
                    <span>
                      <small>آخرین sync پردازش</small>
                      <strong>{formatDateTime(processingLastSync || processingSettings.updated_at)}</strong>
                    </span>
                  </article>
                  <article className={styles.summaryCard}>
                    <span className={styles.summaryIcon}>
                      <Server size={20} aria-hidden="true" />
                    </span>
                    <span>
                      <small>شناسه تنظیمات بک‌اند</small>
                      <strong>{processingSettings.id ?? "نامشخص"}</strong>
                    </span>
                  </article>
                  <article className={styles.summaryCard}>
                    <span className={styles.summaryIcon} data-status={backendStatus}>
                      {backendStatus === "online" ? <CircleCheck size={20} aria-hidden="true" /> : <Wifi size={20} aria-hidden="true" />}
                    </span>
                    <span>
                      <small>وضعیت اتصال</small>
                      <strong>{backendStatusLabel}</strong>
                    </span>
                  </article>
                </div>

                <article className={styles.settingCard}>
                  <div className={styles.cardHeading}>
                    <span className={styles.cardIcon}>
                      <Server size={20} aria-hidden="true" />
                    </span>
                    <div>
                      <h3>Endpointهای فعال</h3>
                      <p>مسیرهای واقعی مورد استفاده صفحه بدون تغییر در ساختار پروژه.</p>
                    </div>
                    <span className={statusPillClass}>{backendStatusLabel}</span>
                  </div>

                  <div className={styles.endpointGrid} role="table" aria-label="Endpointهای فعال">
                    <div className={styles.endpointTile} role="row">
                      <span className={styles.endpointName} role="cell">
                        FastAPI
                      </span>
                      <span className={styles.endpointMethod} role="cell">
                        BASE
                      </span>
                      <code role="cell">{URLs.fastapi.api}</code>
                      <span className={styles.endpointStatus} data-status={backendStatus} role="cell">
                        {backendStatusLabel}
                      </span>
                    </div>
                    <div className={styles.endpointTile} role="row">
                      <span className={styles.endpointName} role="cell">
                        General Settings
                      </span>
                      <span className={styles.endpointMethod} role="cell">
                        GET / PATCH
                      </span>
                      <code role="cell">{URLs.fastapi.generalSettings}</code>
                      <span className={styles.endpointStatus} data-status={backendStatus} role="cell">
                        {backendStatusLabel}
                      </span>
                    </div>
                    <div className={styles.endpointTile} role="row">
                      <span className={styles.endpointName} role="cell">
                        Plate Settings
                      </span>
                      <span className={styles.endpointMethod} role="cell">
                        GET / PUT
                      </span>
                      <code role="cell">{URLs.fastapi.plateSettingsGeneral}</code>
                      <span className={styles.endpointStatus} data-status={backendStatus} role="cell">
                        {backendStatusLabel}
                      </span>
                    </div>
                    <div className={styles.endpointTile} role="row">
                      <span className={styles.endpointName} role="cell">
                        Fire / Smoke Settings
                      </span>
                      <span className={styles.endpointMethod} role="cell">
                        GET / PUT
                      </span>
                      <code role="cell">{URLs.fastapi.fireSmokeSettings}</code>
                      <span className={styles.endpointStatus} data-status={backendStatus} role="cell">
                        {backendStatusLabel}
                      </span>
                    </div>
                    <div className={styles.endpointTile} role="row">
                      <span className={styles.endpointName} role="cell">
                        WebSocket
                      </span>
                      <span className={styles.endpointMethod} role="cell">
                        WS
                      </span>
                      <code role="cell">{URLs.websocket.base}</code>
                      <span className={styles.endpointStatus} data-status={backendStatus} role="cell">
                        {backendStatusLabel}
                      </span>
                    </div>
                  </div>
                </article>

                <article className={styles.managementCard}>
                  <span className={styles.managementIcon}>
                    <Info size={21} aria-hidden="true" />
                  </span>
                  <div>
                    <h3>منبع داده و سطح دسترسی</h3>
                    <p>
                      تنظیمات ظاهری و رفتار فرانت در `localStorage` ذخیره می‌شوند. تنظیمات پردازش با GET/PATCH `/api/v1/settings/general`، تنظیمات پلاک با GET/PUT `/api/v1/plate-settings/general` و تنظیمات حریق و دود با GET/PUT `/api/v1/fire-smoke/settings` به بک‌اند متصل هستند. اگر کاربر مدیر نباشد، کنترل‌های پردازشی فقط خواندنی باقی می‌مانند و بک‌اند نیز ذخیره را با 403 رد می‌کند.
                    </p>
                  </div>
                </article>

                <div className={styles.connectionActions}>
                  <button type="button" className={styles.secondaryButton} onClick={checkBackend} disabled={checkingBackend}>
                    <Wifi size={17} aria-hidden="true" />
                    {checkingBackend ? "در حال بررسی..." : "بررسی بک‌اند و WebSocket"}
                  </button>
                  <button type="button" className={styles.secondaryButton} onClick={() => void loadProcessingSettings()} disabled={processingLoading || processingSaving}>
                    <RefreshCcw size={17} aria-hidden="true" />
                    {processingLoading ? "در حال همگام‌سازی..." : "همگام‌سازی پردازش"}
                  </button>
                  <button type="button" className={styles.secondaryButton} onClick={() => void loadPlateSettings()} disabled={plateSettingsLoading || plateSettingsSaving}>
                    <CarFront size={17} aria-hidden="true" />
                    {plateSettingsLoading ? "در حال همگام‌سازی..." : "همگام‌سازی تنظیمات پلاک"}
                  </button>
                  <button type="button" className={styles.secondaryButton} onClick={() => void loadFireSmokeSettings()} disabled={fireSmokeSettingsLoading || fireSmokeSettingsSaving}>
                    <Flame size={17} aria-hidden="true" />
                    {fireSmokeSettingsLoading ? "در حال همگام‌سازی..." : "همگام‌سازی تنظیمات حریق"}
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>

        <footer className={styles.pageFooter}>
          <span>
            <CircleCheck size={17} aria-hidden="true" />
            تمام قابلیت‌های نسخه قبلی حفظ شده‌اند
          </span>
          <span>
            <ShieldCheck size={17} aria-hidden="true" />
            دسترسی‌های پردازش بدون تغییر
          </span>
        </footer>
      </main>
    </Layout>
  );
}
