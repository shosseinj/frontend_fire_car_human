"use client";

import {
  type CSSProperties,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import {
  AppFontFamily,
  AppFontScale,
  useTheme,
} from "../../providers/ThemeProvider";

const fontOptions: { value: AppFontFamily; label: string }[] = [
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

const fontScaleOptions: {
  value: AppFontScale;
  label: string;
  description: string;
  preview: string;
}[] = [
  {
    value: "compact",
    label: "فشرده",
    description: "۹۰٪ روی مقیاس خودکار",
    preview: "A",
  },
  {
    value: "normal",
    label: "استاندارد",
    description: "۱۰۰٪ روی مقیاس خودکار",
    preview: "A",
  },
  {
    value: "comfortable",
    label: "خواناتر",
    description: "۱۱۰٪ روی مقیاس خودکار",
    preview: "A",
  },
];

const paletteLabelsFa: Record<string, string> = {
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
  crimson: "زرشکی",
  indigo: "نیلی",
  teal: "سبزآبی",
  gold: "طلایی",
};

function SunIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2" />
      <path d="M12 20v2" />
      <path d="m4.93 4.93 1.42 1.42" />
      <path d="m17.66 17.66 1.41 1.41" />
      <path d="M2 12h2" />
      <path d="M20 12h2" />
      <path d="m6.34 17.66-1.41 1.41" />
      <path d="m19.07 4.93-1.41 1.41" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" />
    </svg>
  );
}

function PaletteIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
      <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
      <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
      <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
      <path d="M12 22a10 10 0 1 1 10-10c0 2.2-1.8 4-4 4h-1.7a2.3 2.3 0 0 0-2 3.4A1.75 1.75 0 0 1 12.8 22Z" />
    </svg>
  );
}

function TypeIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="19"
      height="19"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 7V4h16v3" />
      <path d="M9 20h6" />
      <path d="M12 4v16" />
    </svg>
  );
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="17"
      height="17"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`theme-pro-trigger__chevron ${
        open ? "theme-pro-trigger__chevron--open" : ""
      }`}
      aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="m18 6-12 12" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="15"
      height="15"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m5 12 4 4L19 6" />
    </svg>
  );
}

export default function ThemeToggle() {
  const {
    mode,
    palette,
    palettes,
    fontFamily,
    fontScale,
    setFontFamily,
    setFontScale,
    setPalette,
    toggleTheme,
  } = useTheme();

  const [open, setOpen] = useState(false);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const titleId = useId();

  const activePalette =
    palettes.find((item) => item.value === palette) ?? palettes[0];

  const activePaletteLabel =
    paletteLabelsFa[activePalette.value] ?? activePalette.label;

  const activeFont =
    fontOptions.find((item) => item.value === fontFamily)?.label ?? "وزیر";

  const chooseMode = (nextMode: "light" | "dark") => {
    if (mode !== nextMode) {
      toggleTheme();
    }
  };

  useEffect(() => {
    if (!open) {
      return;
    }

    const handleClickOutside = (event: MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const wrapperStyle = {
    "--theme-pro-accent": activePalette.color,
  } as CSSProperties;

  return (
    <div
      ref={wrapperRef}
      className="theme-pro"
      style={wrapperStyle}
      dir="rtl"
    >
      <button
        type="button"
        onClick={() => setOpen((previous) => !previous)}
        className={`theme-pro-trigger ${
          open ? "theme-pro-trigger--open" : ""
        }`}
        title="تنظیمات ظاهر"
        aria-label="باز کردن تنظیمات ظاهر"
        aria-expanded={open}
        aria-controls={panelId}
        aria-haspopup="dialog"
      >
        <span className="theme-pro-trigger__icon">
          {mode === "dark" ? <MoonIcon /> : <SunIcon />}
        </span>

        <span className="theme-pro-trigger__content">
          <span className="theme-pro-trigger__title">
            تنظیمات ظاهر
          </span>

          <span className="theme-pro-trigger__meta">
            <span
              className="theme-pro-trigger__swatch"
              style={{ backgroundColor: activePalette.color }}
            />

            <span>{activePaletteLabel}</span>

            <span className="theme-pro-trigger__separator" />

            <span>{mode === "dark" ? "تاریک" : "روشن"}</span>
          </span>
        </span>

        <ChevronIcon open={open} />
      </button>

      {open && (
        <section
          id={panelId}
          className="theme-pro-panel"
          role="dialog"
          aria-modal="false"
          aria-labelledby={titleId}
        >
          <div className="theme-pro-panel__accent" />

          <header className="theme-pro-header">
            <div className="theme-pro-header__icon">
              <PaletteIcon />
            </div>

            <div className="theme-pro-header__content">
              <h2 id={titleId} className="theme-pro-header__title">
                شخصی‌سازی ظاهر
              </h2>

              <p className="theme-pro-header__description">
                رنگ، فونت و اندازه نوشته‌های سامانه را تنظیم کنید.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="theme-pro-close"
              aria-label="بستن تنظیمات ظاهر"
            >
              <CloseIcon />
            </button>
          </header>

          <div className="theme-pro-body">
            <div className="theme-pro-section">
              <div className="theme-pro-section__heading">
                <div>
                  <div className="theme-pro-section__title">
                    حالت نمایش
                  </div>

                  <div className="theme-pro-section__description">
                    ظاهر مناسب محیط کاری خود را انتخاب کنید.
                  </div>
                </div>
              </div>

              <div
                className="theme-pro-mode-grid"
                role="radiogroup"
                aria-label="حالت نمایش"
              >
                <button
                  type="button"
                  onClick={() => chooseMode("light")}
                  className={`theme-pro-mode-option ${
                    mode === "light"
                      ? "theme-pro-mode-option--active"
                      : ""
                  }`}
                  role="radio"
                  aria-checked={mode === "light"}
                >
                  <span className="theme-pro-mode-option__preview theme-pro-mode-option__preview--light">
                    <span />
                    <span />
                    <span />
                  </span>

                  <span className="theme-pro-mode-option__info">
                    <span className="theme-pro-mode-option__icon">
                      <SunIcon />
                    </span>

                    <span>
                      <strong>حالت روشن</strong>
                      <small>مناسب محیط‌های پرنور</small>
                    </span>
                  </span>

                  {mode === "light" && (
                    <span className="theme-pro-option-check">
                      <CheckIcon />
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => chooseMode("dark")}
                  className={`theme-pro-mode-option ${
                    mode === "dark"
                      ? "theme-pro-mode-option--active"
                      : ""
                  }`}
                  role="radio"
                  aria-checked={mode === "dark"}
                >
                  <span className="theme-pro-mode-option__preview theme-pro-mode-option__preview--dark">
                    <span />
                    <span />
                    <span />
                  </span>

                  <span className="theme-pro-mode-option__info">
                    <span className="theme-pro-mode-option__icon">
                      <MoonIcon />
                    </span>

                    <span>
                      <strong>حالت تاریک</strong>
                      <small>کاهش خستگی چشم</small>
                    </span>
                  </span>

                  {mode === "dark" && (
                    <span className="theme-pro-option-check">
                      <CheckIcon />
                    </span>
                  )}
                </button>
              </div>
            </div>

            <div className="theme-pro-divider" />

            <div className="theme-pro-section">
              <div className="theme-pro-section__heading">
                <div>
                  <div className="theme-pro-section__title">
                    رنگ پوسته
                  </div>

                  <div className="theme-pro-section__description">
                    رنگ اصلی دکمه‌ها و اجزای رابط کاربری
                  </div>
                </div>

                <span className="theme-pro-current-value">
                  <span
                    style={{ backgroundColor: activePalette.color }}
                  />
                  {activePaletteLabel}
                </span>
              </div>

              <div
                className="theme-pro-palette-grid"
                role="radiogroup"
                aria-label="انتخاب رنگ پوسته"
              >
                {palettes.map((item) => {
                  const isActive = item.value === palette;
                  const itemLabel =
                    paletteLabelsFa[item.value] ?? item.label;

                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setPalette(item.value)}
                      className={`theme-pro-palette-option ${
                        isActive
                          ? "theme-pro-palette-option--active"
                          : ""
                      }`}
                      role="radio"
                      aria-checked={isActive}
                      title={itemLabel}
                    >
                      <span
                        className="theme-pro-palette-option__color"
                        style={{ backgroundColor: item.color }}
                      >
                        {isActive && <CheckIcon />}
                      </span>

                      <span className="theme-pro-palette-option__label">
                        {itemLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="theme-pro-divider" />

            <div className="theme-pro-section">
              <div className="theme-pro-section__heading">
                <div>
                  <div className="theme-pro-section__title">
                    فونت رابط کاربری
                  </div>

                  <div className="theme-pro-section__description">
                    فونت مورد استفاده در تمام بخش‌های سامانه
                  </div>
                </div>

                <span className="theme-pro-section__small-icon">
                  <TypeIcon />
                </span>
              </div>

              <div className="theme-pro-font-control">
                <select
                  id="theme-font-select"
                  className="theme-pro-select"
                  value={fontFamily}
                  onChange={(event) =>
                    setFontFamily(event.target.value as AppFontFamily)
                  }
                  aria-label="انتخاب فونت"
                >
                  {fontOptions.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>

                <div className="theme-pro-font-preview">
                  <span className="theme-pro-font-preview__sample">
                    ابـجد
                  </span>

                  <span className="theme-pro-font-preview__content">
                    <strong>{activeFont}</strong>
                    <small>نمونه نمایش متن فارسی و English</small>
                  </span>
                </div>
              </div>
            </div>

            <div className="theme-pro-divider" />

            <div className="theme-pro-section">
              <div className="theme-pro-section__heading">
                <div>
                  <div className="theme-pro-section__title">
                    اندازه نوشته‌ها
                  </div>

                  <div className="theme-pro-section__description">
                    مقیاس خودکار نمایشگر فعال است؛ این گزینه تنظیم تکمیلی شماست
                  </div>
                </div>
              </div>

              <div
                className="theme-pro-scale-grid"
                role="radiogroup"
                aria-label="اندازه نوشته‌ها"
              >
                {fontScaleOptions.map((item, index) => {
                  const isActive = fontScale === item.value;

                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setFontScale(item.value)}
                      className={`theme-pro-scale-option ${
                        isActive
                          ? "theme-pro-scale-option--active"
                          : ""
                      }`}
                      role="radio"
                      aria-checked={isActive}
                    >
                      <span
                        className={`theme-pro-scale-option__preview theme-pro-scale-option__preview--${
                          index + 1
                        }`}
                      >
                        {item.preview}
                      </span>

                      <span className="theme-pro-scale-option__content">
                        <strong>{item.label}</strong>
                        <small>{item.description}</small>
                      </span>

                      <span className="theme-pro-scale-option__radio">
                        {isActive && <span />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <footer className="theme-pro-footer">
            <span className="theme-pro-footer__status">
              <span />
              تنظیمات به‌صورت خودکار ذخیره می‌شوند
            </span>

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="theme-pro-footer__button"
            >
              بستن
            </button>
          </footer>
        </section>
      )}
    </div>
  );
}