"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEventHandler,
  type InputHTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type KeyboardEventHandler,
  type MutableRefObject,
  type Ref,
} from "react";
import { createPortal } from "react-dom";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock3,
  Trash2,
  X,
} from "lucide-react";

const FLEXIBLE_TIME_PATTERN = /^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?$/;
const INVALID_TIME_MESSAGE =
  "ساعت را به فرمت ۲۴ ساعته HH:mm وارد کنید؛ مثال: 14:30";
const QUICK_MINUTES = ["00", "15", "30", "45"] as const;

const toEnglishDigits = (value: string): string =>
  value
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));

export const normalizeTime24Value = (value: string): string | null => {
  const normalizedDigits = toEnglishDigits(value.trim());
  const match = normalizedDigits.match(FLEXIBLE_TIME_PATTERN);
  if (!match) return null;

  const hour = Number(match[1]);
  const minute = Number(match[2]);
  const second = match[3] === undefined ? 0 : Number(match[3]);
  if (hour > 23 || minute > 59 || second > 59) return null;

  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
};

export const sanitizeTime24Draft = (value: string): string => {
  const normalizedDigits = toEnglishDigits(value)
    .replace(/[٫.]/g, ":")
    .replace(/[^0-9:]/g, "");

  if (normalizedDigits.includes(":")) {
    const [hourPart, ...minuteParts] = normalizedDigits.split(":");
    const hour = hourPart.slice(0, 2);
    const minute = minuteParts.join("").slice(0, 2);
    return `${hour}:${minute}`.slice(0, 5);
  }

  const digits = normalizedDigits.slice(0, 4);
  if (digits.length <= 2) return digits;
  if (digits.length === 3 && Number(digits.slice(0, 2)) > 23) {
    return `${digits.slice(0, 1)}:${digits.slice(1)}`;
  }
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
};

const shiftMinute = (value: string, delta: number): string | null => {
  const normalized = normalizeTime24Value(value);
  if (!normalized) return null;
  const [hour, minute] = normalized.split(":").map(Number);
  const total = (hour * 60 + minute + delta + 24 * 60) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(
    total % 60,
  ).padStart(2, "0")}`;
};

const assignRef = <T,>(ref: Ref<T> | undefined, value: T | null) => {
  if (typeof ref === "function") ref(value);
  else if (ref) (ref as MutableRefObject<T | null>).current = value;
};

const sanitizePickerPart = (value: string, max: number): string => {
  const digits = toEnglishDigits(value).replace(/\D/g, "").slice(0, 2);
  if (!digits) return "";
  return String(Math.min(max, Number(digits)));
};

const normalizePickerPart = (value: string, max: number): string => {
  const digits = toEnglishDigits(value).replace(/\D/g, "");
  const number = digits ? Number(digits) : 0;
  return String(Math.max(0, Math.min(max, number))).padStart(2, "0");
};

const isValidPickerPart = (value: string, max: number): boolean => {
  if (!/^\d{1,2}$/.test(value)) return false;
  const number = Number(value);
  return number >= 0 && number <= max;
};

type PickerPosition = {
  top: number;
  left: number;
  width: number;
};

export type Time24InputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  | "type"
  | "value"
  | "defaultValue"
  | "onChange"
  | "inputMode"
  | "pattern"
  | "maxLength"
  | "dir"
> & {
  value: string;
  onValueChange: (value: string) => void;
};

const Time24Input = forwardRef<HTMLInputElement, Time24InputProps>(
  function Time24Input(
    {
      value,
      onValueChange,
      className,
      placeholder = "HH:mm",
      title = INVALID_TIME_MESSAGE,
      autoComplete = "off",
      onBlur,
      onKeyDown,
      disabled = false,
      readOnly = false,
      required = false,
      ...props
    },
    forwardedRef,
  ) {
    const pickerId = useId();
    const shellRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const pickerRef = useRef<HTMLDivElement>(null);
    const hourInputRef = useRef<HTMLInputElement>(null);
    const minuteInputRef = useRef<HTMLInputElement>(null);
    const [pickerOpen, setPickerOpen] = useState(false);
    const [pickerHour, setPickerHour] = useState("00");
    const [pickerMinute, setPickerMinute] = useState("00");
    const [pickerStep, setPickerStep] = useState<"hour" | "minute">("hour");
    const [pickerPosition, setPickerPosition] =
      useState<PickerPosition | null>(null);

    const hasSecondPrecision = /^\d{1,2}:\d{1,2}:\d{1,2}$/.test(
      value.trim(),
    );
    const displayValue = hasSecondPrecision
      ? normalizeTime24Value(value) ?? value
      : value;
    const pickerDisabled = disabled || readOnly;
    const pickerValueValid =
      isValidPickerPart(pickerHour, 23) &&
      isValidPickerPart(pickerMinute, 59);

    const updatePickerPosition = useCallback(() => {
      const shell = shellRef.current;
      if (!shell || typeof window === "undefined") return;

      const rect = shell.getBoundingClientRect();
      const viewportPadding = 8;
      const availableWidth = Math.max(
        0,
        window.innerWidth - viewportPadding * 2,
      );
      const width = Math.min(
        availableWidth,
        Math.max(316, Math.min(340, rect.width)),
      );
      const preferredLeft = rect.right - width;
      const left = Math.min(
        Math.max(viewportPadding, preferredLeft),
        Math.max(viewportPadding, window.innerWidth - width - viewportPadding),
      );
      const pickerHeight = pickerRef.current?.offsetHeight ?? 330;
      const belowTop = rect.bottom + 6;
      const canOpenBelow =
        belowTop + pickerHeight <= window.innerHeight - viewportPadding;
      const top = canOpenBelow
        ? belowTop
        : Math.max(viewportPadding, rect.top - pickerHeight - 6);

      setPickerPosition({ top, left, width });
    }, []);

    const syncPickerFromValue = useCallback(() => {
      const normalized = normalizeTime24Value(displayValue);
      const [hour, minute] = (normalized ?? "00:00").split(":");
      setPickerHour(hour);
      setPickerMinute(minute);
    }, [displayValue]);

    const openPicker = useCallback(() => {
      if (pickerDisabled) return;
      syncPickerFromValue();
      setPickerStep("hour");
      updatePickerPosition();
      setPickerOpen(true);
    }, [pickerDisabled, syncPickerFromValue, updatePickerPosition]);

    const dismissPicker = useCallback(() => {
      setPickerOpen(false);
    }, []);

    const closePicker = useCallback(() => {
      dismissPicker();
      inputRef.current?.focus({ preventScroll: true });
    }, [dismissPicker]);

    const moveToMinuteStep = useCallback(() => {
      if (!isValidPickerPart(pickerHour, 23)) return;

      const hour = normalizePickerPart(pickerHour, 23);
      setPickerHour(hour);
      setPickerStep("minute");

      window.requestAnimationFrame(() => {
        minuteInputRef.current?.focus({ preventScroll: true });
        minuteInputRef.current?.select();
      });
    }, [pickerHour]);

    const confirmPickerValue = useCallback(() => {
      if (!pickerValueValid) return;
      const hour = normalizePickerPart(pickerHour, 23);
      const minute = normalizePickerPart(pickerMinute, 59);
      inputRef.current?.setCustomValidity("");
      setPickerHour(hour);
      setPickerMinute(minute);
      onValueChange(`${hour}:${minute}`);
      closePicker();
    }, [closePicker, onValueChange, pickerHour, pickerMinute, pickerValueValid]);

    const handlePickerConfirm = useCallback(() => {
      if (pickerStep === "hour") {
        moveToMinuteStep();
        return;
      }
      confirmPickerValue();
    }, [confirmPickerValue, moveToMinuteStep, pickerStep]);

    const clearPickerValue = useCallback(() => {
      inputRef.current?.setCustomValidity("");
      setPickerHour("00");
      setPickerMinute("00");
      onValueChange("");
      closePicker();
    }, [closePicker, onValueChange]);

    const adjustPickerPart = useCallback(
      (part: "hour" | "minute", delta: number) => {
        const isHour = part === "hour";
        const max = isHour ? 23 : 59;
        const currentValue = isHour ? pickerHour : pickerMinute;
        const current = isValidPickerPart(currentValue, max)
          ? Number(currentValue)
          : 0;
        const next = (current + delta + max + 1) % (max + 1);
        const normalized = String(next).padStart(2, "0");
        if (isHour) setPickerHour(normalized);
        else setPickerMinute(normalized);
      },
      [pickerHour, pickerMinute],
    );

    useEffect(() => {
      if (!pickerOpen) return;
      const frame = window.requestAnimationFrame(() => {
        updatePickerPosition();
        setPickerStep("hour");
        hourInputRef.current?.focus({ preventScroll: true });
        hourInputRef.current?.select();
      });
      return () => window.cancelAnimationFrame(frame);
    }, [pickerOpen, updatePickerPosition]);

    useEffect(() => {
      if (!pickerOpen) return;

      const handlePointerDown = (event: PointerEvent) => {
        const target = event.target as Node;
        if (
          shellRef.current?.contains(target) ||
          pickerRef.current?.contains(target)
        ) {
          return;
        }
        dismissPicker();
      };
      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        closePicker();
      };
      const handlePositionChange = () => updatePickerPosition();

      document.addEventListener("pointerdown", handlePointerDown, true);
      document.addEventListener("keydown", handleKeyDown);
      window.addEventListener("resize", handlePositionChange, { passive: true });
      window.addEventListener("scroll", handlePositionChange, true);
      return () => {
        document.removeEventListener("pointerdown", handlePointerDown, true);
        document.removeEventListener("keydown", handleKeyDown);
        window.removeEventListener("resize", handlePositionChange);
        window.removeEventListener("scroll", handlePositionChange, true);
      };
    }, [closePicker, dismissPicker, pickerOpen, updatePickerPosition]);

    const handleBlur: FocusEventHandler<HTMLInputElement> = (event) => {
      const normalized = normalizeTime24Value(displayValue);
      if (!value) {
        event.currentTarget.setCustomValidity("");
      } else if (!normalized) {
        event.currentTarget.setCustomValidity(INVALID_TIME_MESSAGE);
      } else {
        event.currentTarget.setCustomValidity("");
        if (normalized !== displayValue) onValueChange(normalized);
      }
      onBlur?.(event);
    };

    const handleKeyDown: KeyboardEventHandler<HTMLInputElement> = (event) => {
      if ((event.altKey && event.key === "ArrowDown") || event.key === "F4") {
        event.preventDefault();
        if (pickerOpen) closePicker();
        else openPicker();
      } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
        const shifted = shiftMinute(
          displayValue,
          event.key === "ArrowUp" ? 1 : -1,
        );
        if (shifted) {
          event.preventDefault();
          event.currentTarget.setCustomValidity("");
          onValueChange(shifted);
        }
      }
      onKeyDown?.(event);
    };

    const handlePickerInputKeyDown = (
      event: ReactKeyboardEvent<HTMLInputElement>,
      part: "hour" | "minute",
    ) => {
      if (event.key === "ArrowUp" || event.key === "ArrowDown") {
        event.preventDefault();
        setPickerStep(part);
        adjustPickerPart(part, event.key === "ArrowUp" ? 1 : -1);
      } else if (event.key === "Enter") {
        event.preventDefault();
        if (part === "hour") {
          moveToMinuteStep();
        } else {
          confirmPickerValue();
        }
      }
    };

    const picker =
      pickerOpen && pickerPosition && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={pickerRef}
              id={pickerId}
              role="dialog"
              aria-modal="false"
              aria-label="انتخاب ساعت ۲۴ ساعته"
              className="app-time-picker-24"
              style={{
                top: pickerPosition.top,
                left: pickerPosition.left,
                width: pickerPosition.width,
              }}
              dir="rtl"
            >
              <div className="app-time-picker-24-header">
                <div>
                  <strong>انتخاب ساعت</strong>
                  <span>ساعت و دقیقه را به‌صورت ۲۴ ساعته تنظیم کنید</span>
                </div>
                <button
                  type="button"
                  className="app-time-picker-24-close"
                  onClick={closePicker}
                  aria-label="بستن انتخاب‌گر ساعت"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>

              <div className="app-time-picker-24-fields">
                <div className="app-time-picker-24-field">
                  <label htmlFor={`${pickerId}-minute`}>دقیقه</label>
                  <div className="app-time-picker-24-stepper">
                    <input
                      id={`${pickerId}-minute`}
                      ref={minuteInputRef}
                      value={pickerMinute}
                      onFocus={() => setPickerStep("minute")}
                      onChange={(event) => {
                        setPickerStep("minute");
                        setPickerMinute(
                          sanitizePickerPart(event.target.value, 59),
                        );
                      }}
                      onBlur={() =>
                        setPickerMinute(normalizePickerPart(pickerMinute, 59))
                      }
                      onKeyDown={(event) =>
                        handlePickerInputKeyDown(event, "minute")
                      }
                      inputMode="numeric"
                      maxLength={2}
                      aria-describedby={`${pickerId}-minute-range`}
                      aria-invalid={!isValidPickerPart(pickerMinute, 59)}
                      dir="ltr"
                    />
                    <span
                      className="app-time-picker-24-stepper-buttons"
                      role="group"
                      aria-label="تنظیم دقیقه"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setPickerStep("minute");
                          adjustPickerPart("minute", 1);
                        }}
                        aria-label="یک دقیقه افزایش"
                        tabIndex={-1}
                      >
                        <ChevronUp size={15} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPickerStep("minute");
                          adjustPickerPart("minute", -1);
                        }}
                        aria-label="یک دقیقه کاهش"
                        tabIndex={-1}
                      >
                        <ChevronDown size={15} aria-hidden="true" />
                      </button>
                    </span>
                  </div>
                  <small id={`${pickerId}-minute-range`}>از ۰۰ تا ۵۹</small>
                </div>

                <span
                  className="app-time-picker-24-separator"
                  aria-hidden="true"
                >
                  :
                </span>

                <div className="app-time-picker-24-field">
                  <label htmlFor={`${pickerId}-hour`}>ساعت</label>
                  <div className="app-time-picker-24-stepper">
                    <input
                      id={`${pickerId}-hour`}
                      ref={hourInputRef}
                      value={pickerHour}
                      onFocus={() => setPickerStep("hour")}
                      onChange={(event) => {
                        setPickerStep("hour");
                        setPickerHour(sanitizePickerPart(event.target.value, 23));
                      }}
                      onBlur={() =>
                        setPickerHour(normalizePickerPart(pickerHour, 23))
                      }
                      onKeyDown={(event) =>
                        handlePickerInputKeyDown(event, "hour")
                      }
                      inputMode="numeric"
                      maxLength={2}
                      aria-describedby={`${pickerId}-hour-range`}
                      aria-invalid={!isValidPickerPart(pickerHour, 23)}
                      dir="ltr"
                    />
                    <span
                      className="app-time-picker-24-stepper-buttons"
                      role="group"
                      aria-label="تنظیم ساعت"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setPickerStep("hour");
                          adjustPickerPart("hour", 1);
                        }}
                        aria-label="یک ساعت افزایش"
                        tabIndex={-1}
                      >
                        <ChevronUp size={15} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPickerStep("hour");
                          adjustPickerPart("hour", -1);
                        }}
                        aria-label="یک ساعت کاهش"
                        tabIndex={-1}
                      >
                        <ChevronDown size={15} aria-hidden="true" />
                      </button>
                    </span>
                  </div>
                  <small id={`${pickerId}-hour-range`}>از ۰۰ تا ۲۳</small>
                </div>
              </div>

              <div className="app-time-picker-24-quick">
                <span>دقیقه‌های پرکاربرد</span>
                <div>
                  {QUICK_MINUTES.map((minute) => (
                    <button
                      key={minute}
                      type="button"
                      className={pickerMinute === minute ? "is-selected" : ""}
                      onClick={() => {
                        setPickerStep("minute");
                        setPickerMinute(minute);
                      }}
                      aria-pressed={pickerMinute === minute}
                    >
                      {minute}
                    </button>
                  ))}
                </div>
              </div>

              <div className="app-time-picker-24-actions">
                {!required && (
                  <button
                    type="button"
                    className="app-time-picker-24-clear"
                    onClick={clearPickerValue}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                    پاک‌کردن
                  </button>
                )}
                <span className="app-time-picker-24-action-spacer" />
                <button
                  type="button"
                  className="app-time-picker-24-cancel"
                  onClick={closePicker}
                >
                  انصراف
                </button>
                <button
                  type="button"
                  className="app-time-picker-24-confirm"
                  onClick={handlePickerConfirm}
                  disabled={
                    pickerStep === "hour"
                      ? !isValidPickerPart(pickerHour, 23)
                      : !pickerValueValid
                  }
                >
                  <Check size={15} aria-hidden="true" />
                  تأیید
                </button>
              </div>
            </div>,
            document.body,
          )
        : null;

    return (
      <div ref={shellRef} className="app-time-input-24-shell">
        <input
          {...props}
          ref={(node) => {
            inputRef.current = node;
            assignRef(forwardedRef, node);
          }}
          type="text"
          dir="ltr"
          inputMode="numeric"
          autoComplete={autoComplete}
          spellCheck={false}
          pattern="(?:[01][0-9]|2[0-3]):[0-5][0-9]"
          maxLength={5}
          placeholder={placeholder}
          title={title}
          className={[className, "app-time-input-24"].filter(Boolean).join(" ")}
          value={displayValue}
          disabled={disabled}
          readOnly={readOnly}
          required={required}
          aria-haspopup="dialog"
          aria-expanded={pickerOpen}
          aria-controls={pickerOpen ? pickerId : undefined}
          onChange={(event) => {
            event.currentTarget.setCustomValidity("");
            onValueChange(sanitizeTime24Draft(event.currentTarget.value));
          }}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
        />
        <button
          type="button"
          className="app-time-input-24-picker-button"
          onClick={() => (pickerOpen ? closePicker() : openPicker())}
          disabled={pickerDisabled}
          aria-label="باز کردن انتخاب‌گر ساعت ۲۴ ساعته"
          aria-haspopup="dialog"
          aria-expanded={pickerOpen}
          aria-controls={pickerOpen ? pickerId : undefined}
          tabIndex={pickerDisabled ? -1 : 0}
        >
          <Clock3 size={17} aria-hidden="true" />
        </button>
        {picker}
      </div>
    );
  },
);

export default Time24Input;