"use client";

import { useCallback, useEffect, useMemo, useState, type MouseEvent } from "react";
import Layout from "../components/layout/Layout";
import styles from "./HolidaysPage.module.css";
import modalStyles from "../components/modals/AppModal.module.css";
import ComboBox from "../components/ui/ComboBox";
import { authFetch, useAuth } from "../providers/AuthProvider";
import { URLs } from "../config/urls";
import {
  alertSuccess,
  confirmApp,
  toastApiError,
  toastError,
} from "../utils/alerts";
import { adminOnlyMessage, canManageHolidays, readOnlyRoleMessage } from "../utils/permissions";
import {
  formatJalaliDate,
  getCurrentJalaliDate,
  gregorianToJalali,
  jalaliToGregorian,
  persianMonths,
} from "../utils/dateUtils";

type HolidayType = "national" | "religious" | "company" | "other";

type Holiday = {
  id: number;
  name: string;
  date: string;
  description?: string | null;
  holiday_type: HolidayType | string;
  every_year: boolean;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
  created_by_username?: string | null;
  updated_by_username?: string | null;
};

type HolidayFormState = {
  id?: number;
  name: string;
  date: string;
  holiday_type: HolidayType;
  description: string;
  every_year: boolean;
  is_active: boolean;
};

type PersianMonthMeta = {
  id: number;
  name: string;
  canonicalDays: string;
};

type HolidayDetailState = {
  date: string;
  holidays: Holiday[];
};

type StableCheckboxProps = {
  checked: boolean;
  label: string;
  description?: string;
  ariaLabel?: string;
  onChange: (checked: boolean) => void;
};

const holidayTypeLabels: Record<string, string> = {
  national: "ملی",
  religious: "مذهبی",
  company: "سازمانی",
  other: "سایر",
};

const holidayTypeOptions: { value: HolidayType; label: string }[] = [
  { value: "national", label: "ملی" },
  { value: "religious", label: "مذهبی" },
  { value: "company", label: "سازمانی" },
  { value: "other", label: "سایر" },
];

const monthLengths = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 29];
const persianWeekDays = ["ش", "ی", "د", "س", "چ", "پ", "ج"];


const persianMonthMeta: PersianMonthMeta[] = persianMonths.map((name, index) => {
  const monthNumber = index + 1;
  return {
    id: monthNumber,
    name,
    canonicalDays: monthNumber <= 6 ? "۳۱ روز" : monthNumber <= 11 ? "۳۰ روز" : "۲۹/۳۰ روز",
  };
});

const pad = (value: number) => String(value).padStart(2, "0");

const formatNumber = (value: number) => value.toLocaleString("fa-IR");

const cx = (...classes: Array<string | false | null | undefined>) => classes.filter(Boolean).join(" ");

const toGregorianDateString = (jalaliDate: string) => {
  const [jy, jm, jd] = jalaliDate.split("/").map(Number);
  const [gy, gm, gd] = jalaliToGregorian(jy, jm, jd);
  return `${gy}-${pad(gm)}-${pad(gd)}`;
};

const toJalaliDateString = (gregorianDate: string) => {
  const [gy, gm, gd] = gregorianDate.split("T")[0].split("-").map(Number);
  const [jy, jm, jd] = gregorianToJalali(gy, gm, gd);
  return formatJalaliDate(jy, jm, jd);
};

const parseJalaliDate = (jalaliDate: string) => {
  const [year, month, day] = jalaliDate.split("/").map(Number);
  return { year, month, day };
};

const getDaysInJalaliMonth = (year: number, month: number) => {
  if (month !== 12) return monthLengths[month - 1];
  const mod = year % 33;
  return [1, 5, 9, 13, 17, 22, 26, 30].includes(mod) ? 30 : 29;
};

const getJalaliMonthStartOffset = (year: number, month: number) => {
  const [gy, gm, gd] = jalaliToGregorian(year, month, 1);
  const dayOfWeek = new Date(Date.UTC(gy, gm - 1, gd)).getUTCDay();
  return (dayOfWeek + 1) % 7;
};

const emptyForm = (date: string): HolidayFormState => ({
  name: "",
  date,
  holiday_type: "national",
  description: "",
  every_year: false,
  is_active: true,
});

function StableCheckbox({ checked, label, description, ariaLabel, onChange }: StableCheckboxProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel ?? label}
      onClick={() => onChange(!checked)}
      className={cx(styles.switchButton, checked && styles.switchChecked)}
    >
      <span className={styles.switchCopy}>
        <span>{label}</span>
        {description && <small className={styles.switchDescription}>{description}</small>}
      </span>
      <span className={cx(styles.switchTrack, checked && styles.switchTrackChecked)} aria-hidden="true">
        <span className={cx(styles.switchThumb, checked && styles.switchThumbChecked)} />
      </span>
    </button>
  );
}


export default function HolidaysPage() {
  const { user } = useAuth();
  const canWrite = canManageHolidays(user);
  const today = useMemo(() => getCurrentJalaliDate(), []);
  const todayDate = useMemo(() => formatJalaliDate(today.year, today.month, today.day), [today]);
  const [viewYear, setViewYear] = useState(today.year);
  const [selectedMonth, setSelectedMonth] = useState(today.month);
  const [selectedDate, setSelectedDate] = useState(todayDate);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<HolidayType | "all">("all");
  const [showInactive, setShowInactive] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [detailModal, setDetailModal] = useState<HolidayDetailState | null>(null);
  const [form, setForm] = useState<HolidayFormState>(emptyForm(todayDate));
  const [saving, setSaving] = useState(false);

  const fetchHolidays = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (!showInactive) params.set("is_active", "true");
      if (filterType !== "all") params.set("holiday_type", filterType);
      const url = `${URLs.fastapi.holidays}/${params.toString() ? `?${params.toString()}` : ""}`;
      const response = await authFetch(url, { cache: "no-store" });
      if (!response.ok) throw await response.json().catch(() => response.statusText);
      const data = await response.json();
      setHolidays(Array.isArray(data) ? data : []);
    } catch (error) {
      toastApiError(error, "خطا در دریافت تعطیلی‌ها");
    } finally {
      setLoading(false);
    }
  }, [filterType, showInactive]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void fetchHolidays();
    }, 0);
    return () => window.clearTimeout(timeoutId);
  }, [fetchHolidays]);

  useEffect(() => {
    if (!modalOpen && !detailModal) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setModalOpen(false);
      setDetailModal(null);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [detailModal, modalOpen]);

  const holidayDateMeta = useMemo(() => {
    const byDate = new Map<string, Holiday[]>();
    const byMonth = new Map<number, Holiday[]>();

    holidays.forEach((holiday) => {
      const originalJalaliDate = toJalaliDateString(holiday.date);
      const { year, month, day } = parseJalaliDate(originalJalaliDate);
      const displayYear = holiday.every_year ? viewYear : year;

      if (displayYear !== viewYear) return;

      const jalaliDate = formatJalaliDate(displayYear, month, day);
      const dateList = byDate.get(jalaliDate) ?? [];
      const monthList = byMonth.get(month) ?? [];

      dateList.push(holiday);
      monthList.push(holiday);
      byDate.set(jalaliDate, dateList);
      byMonth.set(month, monthList);
    });

    return { byDate, byMonth };
  }, [holidays, viewYear]);

  const monthDays = useMemo(
    () =>
      persianMonthMeta.map((month) => ({
        ...month,
        actualDays: getDaysInJalaliMonth(viewYear, month.id),
        startOffset: getJalaliMonthStartOffset(viewYear, month.id),
        days: Array.from({ length: getDaysInJalaliMonth(viewYear, month.id) }, (_, index) => index + 1),
      })),
    [viewYear],
  );

  const selectedMonthHolidayCount = holidayDateMeta.byMonth.get(selectedMonth)?.length ?? 0;
  const activeHolidayCount = holidays.filter((holiday) => holiday.is_active).length;
  const annualHolidayCount = holidays.filter((holiday) => holiday.every_year).length;
  const selectedMonthName = persianMonths[selectedMonth - 1];

  const openCreateModal = (month: number, day: number) => {
    if (!canWrite) {
      toastError(adminOnlyMessage, "دسترسی محدود");
      return;
    }

    const date = formatJalaliDate(viewYear, month, day);
    setSelectedMonth(month);
    setSelectedDate(date);
    setForm(emptyForm(date));
    setModalOpen(true);
  };

  const openHolidayDetails = (event: MouseEvent<HTMLButtonElement>, month: number, day: number, dayHolidays: Holiday[]) => {
    if (!dayHolidays.length) return;
    event.preventDefault();
    event.stopPropagation();
    const date = formatJalaliDate(viewYear, month, day);
    setSelectedMonth(month);
    setSelectedDate(date);
    setDetailModal({ date, holidays: dayHolidays });
  };

  const openEditModal = (holiday: Holiday) => {
    if (!canWrite) {
      toastError(adminOnlyMessage, "دسترسی محدود");
      return;
    }

    const jalaliDate = toJalaliDateString(holiday.date);
    const { month } = parseJalaliDate(jalaliDate);
    setSelectedMonth(month);
    setSelectedDate(jalaliDate);
    setDetailModal(null);
    setForm({
      id: holiday.id,
      name: holiday.name ?? "",
      date: jalaliDate,
      holiday_type: (holiday.holiday_type || "national") as HolidayType,
      description: holiday.description ?? "",
      every_year: Boolean(holiday.every_year),
      is_active: Boolean(holiday.is_active),
    });
    setModalOpen(true);
  };

  const validateForm = () => {
    if (!form.name.trim()) {
      toastError("نام تعطیلی الزامی است", "خطای اعتبارسنجی");
      return false;
    }
    if (form.name.trim().length < 2) {
      toastError("نام تعطیلی باید حداقل ۲ کاراکتر باشد", "خطای اعتبارسنجی");
      return false;
    }
    if (!/^\d{4}\/\d{2}\/\d{2}$/.test(form.date)) {
      toastError("تاریخ باید با فرمت ۱۴۰۳/۰۱/۰۱ وارد شود", "خطای اعتبارسنجی");
      return false;
    }
    return true;
  };

  const saveHoliday = async () => {
    if (!canWrite) {
      toastError(adminOnlyMessage, "دسترسی محدود");
      return;
    }
    if (!validateForm() || saving) return;
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        date: toGregorianDateString(form.date),
        holiday_type: form.holiday_type,
        description: form.description.trim() || null,
        every_year: form.every_year,
        is_active: form.is_active,
      };
      const url = form.id ? `${URLs.fastapi.holidays}/${form.id}` : `${URLs.fastapi.holidays}/`;
      const response = await authFetch(url, {
        method: form.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw await response.json().catch(() => response.statusText);
      setModalOpen(false);
      await fetchHolidays();
      void alertSuccess(form.id ? "تعطیلی با موفقیت ویرایش شد." : "تعطیلی با موفقیت ثبت شد.", form.id ? "ویرایش موفق" : "ثبت موفق");
    } catch (error) {
      toastApiError(error, "خطا در ذخیره تعطیلی");
    } finally {
      setSaving(false);
    }
  };

  const deleteHoliday = async (holiday: Holiday) => {
    if (!canWrite) {
      toastError(adminOnlyMessage, "دسترسی محدود");
      return;
    }

    const confirmed = await confirmApp(`تعطیلی «${holiday.name}» حذف شود؟`, "حذف تعطیلی");
    if (!confirmed) return;
    try {
      const response = await authFetch(`${URLs.fastapi.holidays}/${holiday.id}`, { method: "DELETE" });
      if (!response.ok) throw await response.json().catch(() => response.statusText);
      setDetailModal(null);
      await fetchHolidays();
      void alertSuccess("تعطیلی با موفقیت حذف شد.", "حذف موفق");
    } catch (error) {
      toastApiError(error, "خطا در حذف تعطیلی");
    }
  };

  const changeYear = (delta: number) => {
    setViewYear((year) => {
      const nextYear = year + delta;
      setSelectedDate(formatJalaliDate(nextYear, selectedMonth, 1));
      return nextYear;
    });
  };

  return (
    <Layout title="تعطیلی‌ها" subtitle="تقویم روزهای غیرکاری و تعطیلی‌های سازمان" showHeader showFooter>
      <main className={cx("app-page-full", styles.page)} dir="rtl">
        <section className={styles.shell}>
          <div className={styles.contentColumn}>
            <article className={cx("app-card", styles.heroCard)}>
              <div className={styles.heroHeader}>
                <div className={styles.heroInner}>
                  <div className={styles.heroCopy}>
                    <div className={styles.eyebrow}>
                      <span className={styles.eyebrowDot} />
                      تقویم شمسی سازمان
                    </div>
                    <div>
                      <h1 className={styles.heroTitle}>تقویم سالانه تعطیلی‌ها</h1>
                      <p className={styles.heroText}>
                        همه ماه‌ها همیشه همراه با روزهایشان نمایش داده می‌شوند. روی روز برای ثبت تعطیلی کلیک کنید و روی روز تعطیل راست‌کلیک کنید تا جزئیات همان تاریخ باز شود.
                      </p>
                      {!canWrite && <p className={styles.heroText}>{readOnlyRoleMessage}</p>}
                    </div>
                  </div>

                  <div className={styles.yearControls}>
                    <button type="button" className="app-secondary-action" onClick={() => changeYear(-1)} aria-label="سال قبل">
                      سال قبل
                    </button>
                    <div className={styles.yearPill}>{formatNumber(viewYear)}</div>
                    <button type="button" className="app-secondary-action" onClick={() => changeYear(1)} aria-label="سال بعد">
                      سال بعد
                    </button>
                  </div>
                </div>
              </div>

              <div className={styles.body}>
                <div className={styles.statsGrid}>
                  <div className={styles.statCard}>
                    <span className={styles.statLabel}>تعطیلی‌های فعال</span>
                    <strong className={styles.statValue}>{formatNumber(activeHolidayCount)}</strong>
                  </div>
                  <div className={styles.statCard}>
                    <span className={styles.statLabel}>تعطیلی‌های ماه انتخابی</span>
                    <strong className={styles.statValue}>{formatNumber(selectedMonthHolidayCount)}</strong>
                    <small className={styles.statHint}>{selectedMonthName}</small>
                  </div>
                  <div className={styles.statCard}>
                    <span className={styles.statLabel}>تکرارشونده سالانه</span>
                    <strong className={styles.statValue}>{formatNumber(annualHolidayCount)}</strong>
                  </div>
                  <div className={styles.statCard}>
                    <span className={styles.statLabel}>تاریخ در فوکوس</span>
                    <strong className={styles.statValue} dir="ltr">{selectedDate}</strong>
                  </div>
                </div>

                <div className={styles.helpPanel}>
                  <div className={styles.helpInner}>
                    <div>
                      <h2 className={styles.helpTitle}>راهنمای تعامل با تقویم</h2>
                      <p className={styles.helpText}>روزهای هر ماه همیشه قابل مشاهده‌اند؛ کلیک برای ثبت تعطیلی و راست‌کلیک روی روز تعطیل برای مشاهده جزئیات است.</p>
                    </div>
                    <div className={styles.legendList}>
                      <span className={cx(styles.legendPill, styles.legendPillHoliday)}>روز تعطیل</span>
                      <span className={styles.legendPill}>روز عادی</span>
                      <span className={styles.legendPill}>امروز / فوکوس</span>
                    </div>
                  </div>
                </div>

                {loading ? (
                  <div className={styles.skeletonGrid}>
                    {Array.from({ length: 6 }).map((_, index) => (
                      <div key={index} className={cx("app-skeleton", styles.skeletonCard)} />
                    ))}
                  </div>
                ) : (
                  <div className={styles.monthGrid}>
                    {monthDays.map((month) => {
                      const monthHolidays = holidayDateMeta.byMonth.get(month.id) ?? [];
                      const isFocusedMonth = selectedMonth === month.id;
                      const isCurrentMonth = today.year === viewYear && today.month === month.id;

                      return (
                        <article key={month.id} className={cx(styles.monthCard, isFocusedMonth && styles.monthCardFocused)}>
                          <span className={styles.monthHalo} />

                          <header className={styles.monthHeader}>
                            <div className={styles.monthHeaderRow}>
                              <div className={styles.monthInfo}>
                                <span className={styles.monthIndex}>ماه {formatNumber(month.id)}</span>
                                <h2 className={styles.monthTitle}>{month.name}</h2>
                                <p className={styles.monthCaption}>
                                  {formatNumber(month.actualDays)} روز معتبر در سال {formatNumber(viewYear)}
                                </p>
                              </div>
                              <div className={styles.monthMeta}>
                                <span className={styles.metaPill}>{month.canonicalDays}</span>
                                <span className={cx(styles.metaPill, styles.metaPillMuted)}>{formatNumber(monthHolidays.length)} تعطیلی</span>
                              </div>
                            </div>
                          </header>

                          <div className={styles.calendarSurface} aria-label={`تقویم ماه ${month.name}`}>
                            <div className={styles.weekdayGrid}>
                              {persianWeekDays.map((weekDay) => (
                                <span key={`${month.id}-${weekDay}`} className={styles.weekday}>
                                  {weekDay}
                                </span>
                              ))}
                            </div>

                            <div className={styles.daysGrid}>
                              {Array.from({ length: month.startOffset }).map((_, index) => (
                                <span key={`${month.id}-blank-${index}`} className={styles.blankDay} aria-hidden="true" />
                              ))}
                              {month.days.map((day) => {
                                const jalaliDate = formatJalaliDate(viewYear, month.id, day);
                                const dayHolidays = holidayDateMeta.byDate.get(jalaliDate) ?? [];
                                const isHoliday = dayHolidays.length > 0;
                                const isSelectedDate = selectedDate === jalaliDate;
                                const isToday = todayDate === jalaliDate;

                                return (
                                  <button
                                    key={jalaliDate}
                                    type="button"
                                    onClick={() => openCreateModal(month.id, day)}
                                    onContextMenu={(event) => openHolidayDetails(event, month.id, day, dayHolidays)}
                                    className={cx(
                                      styles.dayButton,
                                      isHoliday && styles.holidayDay,
                                      isSelectedDate && styles.selectedDay,
                                      isToday && styles.todayDay,
                                    )}
                                    aria-label={
                                      isHoliday
                                        ? `روز ${formatNumber(day)} ${month.name}، ${formatNumber(dayHolidays.length)} تعطیلی. برای جزئیات راست‌کلیک کنید.`
                                        : `ثبت تعطیلی برای روز ${formatNumber(day)} ${month.name}`
                                    }
                                    title={isHoliday ? dayHolidays.map((holiday) => holiday.name).join("، ") : canWrite ? "ثبت تعطیلی" : readOnlyRoleMessage}
                                  >
                                    <span>{formatNumber(day)}</span>
                                    {isHoliday && <span className={styles.holidayDot} />}
                                    {dayHolidays.length > 1 && <span className={styles.countBadge}>{formatNumber(dayHolidays.length)}</span>}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <footer className={styles.monthFooter}>
                            {isCurrentMonth && <span className={cx(styles.statusPill, styles.currentPill)}>ماه جاری</span>}
                            {isFocusedMonth && <span className={cx(styles.statusPill, styles.focusPill)}>در فوکوس</span>}
                            {monthHolidays.length > 0 ? (
                              <span className={styles.statusPill}>{formatNumber(monthHolidays.length)} مناسبت ثبت‌شده</span>
                            ) : (
                              <span className={cx(styles.statusPill, styles.emptyPill)}>بدون تعطیلی</span>
                            )}
                          </footer>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            </article>
          </div>

          <aside className={styles.sideRail}>
            <article className={cx("app-card", styles.panelCard)}>
              <header className={styles.sideHeader}>
                <h2 className={styles.sideTitle}>فیلتر و وضعیت</h2>
                <p className={styles.sideText}>فهرست بر اساس API موجود فیلتر می‌شود.</p>
              </header>

              <div className={styles.formStack}>
                <label className={styles.fieldLabel}>
                  نوع تعطیلی
                  <ComboBox
                    options={[{ value: "all", label: "همه نوع‌ها" }, ...holidayTypeOptions]}
                    value={filterType}
                    onChange={(value) => setFilterType(value as HolidayType | "all")}
                    placeholder="نوع تعطیلی"
                  />
                </label>

                <StableCheckbox
                  checked={showInactive}
                  onChange={setShowInactive}
                  ariaLabel="نمایش تعطیلی‌های غیرفعال"
                  label="نمایش غیرفعال‌ها"
                  description="حذف در بک‌اند به‌صورت غیرفعال‌سازی است."
                />
              </div>
            </article>

            <article className={cx("app-card", styles.holidayListCard)}>
              <header className={styles.sideHeader}>
                <div className={styles.sideHeaderRow}>
                  <div>
                    <h2 className={styles.sideTitle}>تعطیلی‌های ثبت‌شده</h2>
                    <p className={styles.sideText}>ویرایش و حذف بدون تغییر در جریان داده فعلی.</p>
                  </div>
                  <span className={cx(styles.infoPill, styles.focusPill)}>{formatNumber(holidays.length)} مورد</span>
                </div>
              </header>

              <div className={styles.holidayListScroll}>
                {loading ? (
                  <div className={styles.loadingGrid}>
                    {Array.from({ length: 6 }).map((_, index) => (
                      <div key={index} className={cx("app-skeleton", styles.loadingItem)} />
                    ))}
                  </div>
                ) : holidays.length ? (
                  <div className={styles.holidayList}>
                    {holidays.map((holiday) => (
                      <article key={holiday.id} className={styles.holidayItem}>
                        <div className={styles.holidayItemHeader}>
                          <div className={styles.holidayItemInfo}>
                            <h3 className={styles.holidayItemTitle}>{holiday.name}</h3>
                            <p className={styles.holidayMeta}>
                              {toJalaliDateString(holiday.date)} • {holidayTypeLabels[holiday.holiday_type] ?? holiday.holiday_type}
                            </p>
                          </div>
                          <span className={cx(styles.statusBadge, holiday.is_active ? styles.statusBadgeActive : styles.statusBadgeInactive)}>
                            {holiday.is_active ? "فعال" : "غیرفعال"}
                          </span>
                        </div>
                        {holiday.description && <p className={styles.holidayDescription}>{holiday.description}</p>}
                        <div className={styles.holidayItemActions}>
                          {holiday.every_year && <span className={styles.statusPill}>تکرار سالانه</span>}
                          {canWrite && (
                            <>
                              <button type="button" className={cx("app-secondary-action", styles.compactAction)} onClick={() => openEditModal(holiday)}>
                                ویرایش
                              </button>
                              <button type="button" className={cx("app-secondary-action", styles.compactAction, styles.dangerAction)} onClick={() => deleteHoliday(holiday)}>
                                حذف
                              </button>
                            </>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className={cx("app-empty-state", styles.emptyPanel)}>
                    <div className={styles.emptyIcon}>☼</div>
                    <p className={styles.emptyTitle}>تعطیلی ثبت نشده است</p>
                    <p className={styles.emptyText}>روی یکی از روزهای تقویم برای ثبت تعطیلی کلیک کنید.</p>
                  </div>
                )}
              </div>
            </article>
          </aside>
        </section>

        {modalOpen && (
          <div
            className={modalStyles.overlay}
            role="dialog"
            aria-modal="true"
            aria-label={form.id ? "ویرایش تعطیلی" : "ثبت تعطیلی"}
            onMouseDown={(event) => event.target === event.currentTarget && setModalOpen(false)}
          >
            <div className={cx("app-modal-card", modalStyles.modalCard, styles.holidayModalCard)}>
              <header className={modalStyles.header}>
                <div className={styles.modalHeaderRow}>
                  <div className={modalStyles.headerCopy}>
                    <span className={styles.modalBadge}>{form.id ? "ویرایش" : "ثبت جدید"}</span>
                    <h2 className={modalStyles.title}>{form.id ? "ویرایش تعطیلی" : "ثبت تعطیلی جدید"}</h2>
                    <p className={modalStyles.subtitle}>تاریخ انتخابی: <span dir="ltr">{form.date}</span></p>
                  </div>
                  <button type="button" className={modalStyles.closeButton} onClick={() => setModalOpen(false)} aria-label="بستن">
                    ×
                  </button>
                </div>
              </header>

              <main className={`${modalStyles.body} ${styles.holidayModalBody}`}>
                <div className={styles.modalFormGrid}>
                  <label className={styles.fieldLabel}>
                    نام تعطیلی
                    <input className="app-field" value={form.name} onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))} placeholder="مثلاً تعطیلی رسمی" />
                  </label>

                  <div className={styles.modalTwoCols}>
                    <label className={styles.fieldLabel}>
                      تاریخ شمسی
                      <input
                        className="app-field"
                        value={form.date}
                        onChange={(event) => setForm((prev) => ({ ...prev, date: event.target.value }))}
                        placeholder="1403/01/01"
                        dir="ltr"
                        readOnly={!form.id}
                      />
                      {!form.id && <small className={styles.fieldHint}>برای ثبت، تاریخ از روز انتخاب‌شده در تقویم گرفته می‌شود.</small>}
                    </label>
                    <label className={styles.fieldLabel}>
                      نوع تعطیلی
                      <ComboBox options={holidayTypeOptions} value={form.holiday_type} onChange={(value) => setForm((prev) => ({ ...prev, holiday_type: value as HolidayType }))} placeholder="نوع" />
                    </label>
                  </div>

                  <label className={styles.fieldLabel}>
                    توضیحات
                    <textarea className="app-field min-h-28 resize-y" value={form.description} onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))} placeholder="توضیحات اختیاری" />
                  </label>

                  <div className={styles.checkboxGrid}>
                    <StableCheckbox
                      checked={form.every_year}
                      onChange={(checked) => setForm((prev) => ({ ...prev, every_year: checked }))}
                      label="تکرار هر سال"
                      ariaLabel="تکرار تعطیلی در هر سال"
                    />
                    <StableCheckbox
                      checked={form.is_active}
                      onChange={(checked) => setForm((prev) => ({ ...prev, is_active: checked }))}
                      label="فعال"
                      ariaLabel="فعال بودن تعطیلی"
                    />
                  </div>
                </div>
              </main>

              <footer className={`${modalStyles.footer} ${styles.holidayModalFooter}`}>
                <button type="button" className="app-secondary-action" onClick={() => setModalOpen(false)}>
                  انصراف
                </button>
                <button type="button" className="app-primary-action" onClick={saveHoliday} disabled={saving || !canWrite}>
                  {saving ? "در حال ذخیره..." : "ذخیره"}
                </button>
              </footer>
            </div>
          </div>
        )}

        {detailModal && (
          <div
            className={modalStyles.overlay}
            role="dialog"
            aria-modal="true"
            aria-label="جزئیات تعطیلی"
            onMouseDown={(event) => event.target === event.currentTarget && setDetailModal(null)}
          >
            <div className={cx("app-modal-card", modalStyles.modalCard, styles.holidayModalCard, styles.detailModalCard)}>
              <header className={modalStyles.header}>
                <div className={styles.modalHeaderRow}>
                  <div className={modalStyles.headerCopy}>
                    <span className={cx(styles.modalBadge, styles.modalBadgeSoft)}>جزئیات تاریخ</span>
                    <h2 className={modalStyles.title}>تعطیلی‌های {detailModal.date}</h2>
                    <p className={modalStyles.subtitle}>{formatNumber(detailModal.holidays.length)} تعطیلی برای این تاریخ ثبت شده است.</p>
                  </div>
                  <button type="button" className={modalStyles.closeButton} onClick={() => setDetailModal(null)} aria-label="بستن">
                    ×
                  </button>
                </div>
              </header>

              <main className={`${modalStyles.body} ${styles.holidayModalBody}`}>
                <div className={styles.detailList}>
                  {detailModal.holidays.map((holiday) => (
                    <article key={holiday.id} className={styles.detailItem}>
                      <div className={styles.detailItemHeader}>
                        <div className={styles.detailItemInfo}>
                          <h3 className={styles.detailItemTitle}>{holiday.name}</h3>
                          <p className={styles.detailMeta}>
                            تاریخ اصلی: <span dir="ltr">{toJalaliDateString(holiday.date)}</span> • نوع: {holidayTypeLabels[holiday.holiday_type] ?? holiday.holiday_type}
                          </p>
                        </div>
                        <div className={styles.detailTags}>
                          <span className={cx(styles.statusBadge, holiday.is_active ? styles.statusBadgeActive : styles.statusBadgeInactive)}>
                            {holiday.is_active ? "فعال" : "غیرفعال"}
                          </span>
                          {holiday.every_year && <span className={styles.statusPill}>تکرار سالانه</span>}
                        </div>
                      </div>

                      {holiday.description && <p className={styles.detailDescription}>{holiday.description}</p>}

                      {canWrite && (
                        <div className={styles.detailActions}>
                          <button type="button" className={cx("app-secondary-action", styles.compactAction)} onClick={() => openEditModal(holiday)}>
                            ویرایش
                          </button>
                          <button type="button" className={cx("app-secondary-action", styles.compactAction, styles.dangerAction)} onClick={() => deleteHoliday(holiday)}>
                            حذف
                          </button>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              </main>

              <footer className={`${modalStyles.footer} ${styles.holidayModalFooter}`}>
                <button type="button" className="app-secondary-action" onClick={() => setDetailModal(null)}>
                  بستن
                </button>
              </footer>
            </div>
          </div>
        )}
      </main>
    </Layout>
  );
}
