"use client";
import React, { useState, useEffect } from "react";
import ComboBox from "../ui/ComboBox";
import styles from "./AppModal.module.css";
import { toastError } from "../../utils/alerts";
import { buildEditModalTitle } from "../../utils/editModalTitle";

type ShiftSubmitData = {
  shift_name: string;
  shift_type: string;
  start_time: string;
  end_time: string;
  max_minutes_delay: number;
  max_minutes_early: number;
  max_overtime_hours: number;
  monday: boolean;
  tuesday: boolean;
  wednesday: boolean;
  thursday: boolean;
  friday: boolean;
  saturday: boolean;
  sunday: boolean;
};

type ShiftModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: ShiftSubmitData) => Promise<unknown>;
  mode: "create" | "edit";
  initialData?: {
    id?: number;
    shift_name: string;
    shift_type: string;
    start_time: string;
    end_time: string;
    max_minutes_delay: number;
    max_minutes_early: number;
    max_overtime_hours: number;
    monday: boolean;
    tuesday: boolean;
    wednesday: boolean;
    thursday: boolean;
    friday: boolean;
    saturday: boolean;
    sunday: boolean;
  } | null;
};

export default function ShiftModal({
  isOpen,
  onClose,
  onSubmit,
  mode,
  initialData,
}: ShiftModalProps) {
  // Shift type options with numeric values for ComboBox
  const shiftTypeOptions = [
    { value: 0, label: "🌅 صبح", type: "morning" },
    { value: 1, label: "🌤️ عصر", type: "evening" },
    { value: 2, label: "🌙 شب", type: "night" },
    { value: 3, label: "💻 دورکاری", type: "remote" },
    { value: 4, label: "⏳ منعطف", type: "flexible" },
    { value: 5, label: "🔄 چرخشی", type: "rotating" },
  ];

  const dayOptions = [
    { key: "saturday", label: "شنبه" },
    { key: "sunday", label: "یکشنبه" },
    { key: "monday", label: "دوشنبه" },
    { key: "tuesday", label: "سه‌شنبه" },
    { key: "wednesday", label: "چهارشنبه" },
    { key: "thursday", label: "پنجشنبه" },
    { key: "friday", label: "جمعه" },
  ];

  const [formData, setFormData] = useState({
    shift_name: "",
    shift_type: "morning",
    start_time: "",
    end_time: "",
    max_minutes_delay: 15,
    max_minutes_early: 15,
    max_overtime_hours: 8,
    saturday: true,
    sunday: true,
    monday: true,
    tuesday: true,
    wednesday: true,
    thursday: true,
    friday: false,
  });
  const [loading, setLoading] = useState(false);

  // Helper function to format time to HH:MM
  const formatTimeForInput = (time: string): string => {
    if (!time) return "";
    return time.substring(0, 5);
  };

  useEffect(() => {
    if (initialData && mode === "edit") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFormData({
        shift_name: initialData.shift_name || "",
        shift_type: initialData.shift_type || "morning",
        start_time: formatTimeForInput(initialData.start_time || ""),
        end_time: formatTimeForInput(initialData.end_time || ""),
        max_minutes_delay: initialData.max_minutes_delay ?? 15,
        max_minutes_early: initialData.max_minutes_early ?? 15,
        max_overtime_hours: initialData.max_overtime_hours ?? 8,
        saturday: initialData.saturday ?? true,
        sunday: initialData.sunday ?? true,
        monday: initialData.monday ?? true,
        tuesday: initialData.tuesday ?? true,
        wednesday: initialData.wednesday ?? true,
        thursday: initialData.thursday ?? true,
        friday: initialData.friday ?? false,
      });
    } else if (mode === "create") {
      setFormData({
        shift_name: "",
        shift_type: "morning",
        start_time: "",
        end_time: "",
        max_minutes_delay: 15,
        max_minutes_early: 15,
        max_overtime_hours: 8,
        saturday: true,
        sunday: true,
        monday: true,
        tuesday: true,
        wednesday: true,
        thursday: true,
        friday: false,
      });
    }
  }, [initialData, mode, isOpen]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;

    setFormData((prev) => ({
      ...prev,
      [name]:
        type === "checkbox"
          ? checked
          : name === "max_minutes_delay" ||
              name === "max_minutes_early" ||
              name === "max_overtime_hours"
            ? Number(value)
            : value,
    }));
  };

  const handleShiftTypeChange = (value: number) => {
    const selectedOption = shiftTypeOptions.find((opt) => opt.value === value);
    if (selectedOption) {
      setFormData((prev) => ({
        ...prev,
        shift_type: selectedOption.type,
      }));
    }
  };

  const handleDayToggle = (day: string) => {
    setFormData((prev) => ({
      ...prev,
      [day]: !prev[day as keyof typeof prev],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.shift_name.trim()) {
      toastError("نام شیفت الزامی است", "خطای اعتبارسنجی");
      return;
    }
    if (!formData.start_time || !formData.end_time) {
      toastError("ساعت شروع و پایان الزامی است", "خطای اعتبارسنجی");
      return;
    }

    // Check if at least one day is selected
    const hasDaySelected = dayOptions.some(
      (day) => formData[day.key as keyof typeof formData],
    );
    if (!hasDaySelected) {
      toastError("حداقل یک روز باید انتخاب شود", "خطای اعتبارسنجی");
      return;
    }

    setLoading(true);
    try {
      const submitData = {
        ...formData,
        start_time: formData.start_time.substring(0, 5),
        end_time: formData.end_time.substring(0, 5),
      };
      await onSubmit(submitData);
      onClose();
    } catch (err) {
      toastError(
        err instanceof Error ? err.message : "خطا در ذخیره اطلاعات",
        "خطا",
      );
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  // Get the current selected value for ComboBox
  const getSelectedValue = (): number => {
    const option = shiftTypeOptions.find(
      (opt) => opt.type === formData.shift_type,
    );
    return option ? option.value : 0;
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <section
        className={`${styles.modalCard} ${styles.modalMedium} app-modal-card`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="shift-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className={styles.header}>
          <div className={styles.headerCopy}>
            <span className={styles.eyebrow}>مدیریت شیفت</span>
            <h2 id="shift-modal-title" className={styles.title}>
              {mode === "create" ? "ایجاد شیفت جدید" : buildEditModalTitle("شیفت", [initialData?.shift_name], initialData?.id)}
            </h2>
            <p className={styles.subtitle}>
              {mode === "create"
                ? "اطلاعات و روزهای کاری شیفت را ثبت کنید."
                : "اطلاعات و روزهای کاری شیفت را به‌روزرسانی کنید."}
            </p>
          </div>
          <button type="button" className={styles.closeButton} onClick={onClose} aria-label="بستن" disabled={loading}>×</button>
        </header>

        <form className={`${styles.form} ${styles.shiftForm}`} onSubmit={handleSubmit}>
          <div className={styles.fieldGroup}>
            <label className={styles.label}>نام شیفت *</label>
            <input
              type="text"
              name="shift_name"
              value={formData.shift_name}
              onChange={handleChange}
              placeholder="مثال: شیفت صبح"
              className={styles.input}
              disabled={loading}
            />
          </div>

          <div className={styles.fieldGroup}>
            <label className={styles.label}>نوع شیفت *</label>
            <ComboBox
              options={shiftTypeOptions.map((opt) => ({
                value: opt.value,
                label: opt.label,
              }))}
              value={getSelectedValue()}
              onChange={handleShiftTypeChange}
              placeholder="انتخاب نوع شیفت"
              width="100%"
            />
          </div>

          <div className={styles.gridTwo}>
            <div className={styles.fieldGroup}>
              <label className={styles.label}>ساعت شروع *</label>
              <input
                type="time"
                name="start_time"
                value={formData.start_time}
                onChange={handleChange}
                className={styles.input}
                disabled={loading}
              />
            </div>
            <div className={styles.fieldGroup}>
              <label className={styles.label}>ساعت پایان *</label>
              <input
                type="time"
                name="end_time"
                value={formData.end_time}
                onChange={handleChange}
                className={styles.input}
                disabled={loading}
              />
            </div>
          </div>

          <div className={styles.gridThree}>
            <div className={styles.fieldGroup}>
              <label className={styles.label}>حداکثر تأخیر (دقیقه)</label>
              <input
                type="number"
                name="max_minutes_delay"
                value={formData.max_minutes_delay}
                onChange={handleChange}
                min="0"
                max="120"
                className={styles.input}
                disabled={loading}
              />
            </div>
            <div className={styles.fieldGroup}>
              <label className={styles.label}>حداکثر زودآمدگی (دقیقه)</label>
              <input
                type="number"
                name="max_minutes_early"
                value={formData.max_minutes_early}
                onChange={handleChange}
                min="0"
                max="120"
                className={styles.input}
                disabled={loading}
              />
            </div>
            <div className={styles.fieldGroup}>
              <label className={styles.label}>حداکثر اضافه‌کار (ساعت)</label>
              <input
                type="number"
                name="max_overtime_hours"
                value={formData.max_overtime_hours}
                onChange={handleChange}
                min="0"
                max="24"
                step="0.5"
                className={styles.input}
                disabled={loading}
              />
            </div>
          </div>

          <div className={styles.fieldGroup}>
            <label className={styles.label}>روزهای کاری *</label>
            <div className={styles.dayGrid}>
              {dayOptions.map((day) => {
                const isActive = formData[day.key as keyof typeof formData];
                return (
                  <button
                    key={day.key}
                    type="button"
                    onClick={() => handleDayToggle(day.key)}
                    className={`${styles.dayButton} ${
                      isActive
                        ? styles.dayButtonActive
                        : styles.dayButtonInactive
                    }`}
                    disabled={loading}
                  >
                    {day.label}
                  </button>
                );
              })}
            </div>
            <div className={styles.hintText}>
              {formData.saturday &&
                formData.sunday &&
                formData.monday &&
                formData.tuesday &&
                formData.wednesday &&
                formData.thursday &&
                !formData.friday &&
                "✅ شنبه تا چهارشنبه (روزهای کاری)"}
              {formData.saturday &&
                formData.sunday &&
                formData.monday &&
                formData.tuesday &&
                formData.wednesday &&
                formData.thursday &&
                formData.friday &&
                "✅ تمام روزهای هفته"}
            </div>
          </div>

          <footer className={styles.footer}>
            <button
              type="button"
              onClick={onClose}
              className={styles.secondaryAction}
              disabled={loading}
            >
              انصراف
            </button>
            <button
              type="submit"
              className={styles.primaryAction}
              disabled={loading}
            >
              {loading
                ? "در حال ذخیره..."
                : mode === "create"
                  ? "ایجاد شیفت"
                  : "ذخیره تغییرات"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
