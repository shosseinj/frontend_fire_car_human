// src/app/components/modals/LogModal.tsx
"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import appStyles from "./AppModal.module.css";
import logStyles from "./LogModal.module.css";
import { authFetch } from "../../providers/AuthProvider";
import ComboBox, { type ComboBoxOption } from "../ui/ComboBox";
import PersianDatePicker from "../ui/PersianDatePicker";
import { URLs, buildUrl } from "../../config/urls";
import { toastError } from "../../utils/alerts";
import { buildEditModalTitle } from "../../utils/editModalTitle";
import { fetchCameraRecords } from "../../services/cameraApi";
import {
  gregorianToJalali,
  jalaliToGregorian,
} from "../../utils/dateUtils";

type LogModalInitialData = {
  id?: number;
  person?: unknown;
  full_name?: string | null;
};

type LogModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (formData: FormData) => Promise<boolean | void>;
  mode: "create" | "edit";
  initialData?: LogModalInitialData;
  baseUrl?: string;
  onSuccess?: () => void | Promise<void>;
};

type PersonnelRecord = {
  id: number;
  fname: string;
  lname: string;
  national_code: string;
};

type ApiRecord = Record<string, unknown>;

const normalizeText = (value: unknown): string => {
  if (value === null || value === undefined) return "";
  return String(value).trim();
};

const parsePersonnelResponse = (value: unknown): PersonnelRecord[] => {
  if (!Array.isArray(value)) return [];

  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];

    const record = item as ApiRecord;
    const id = Number(record.id);
    const nationalCode = normalizeText(record.national_code);
    if (!Number.isInteger(id) || id <= 0 || !nationalCode) return [];

    return [
      {
        id,
        fname: normalizeText(record.fname),
        lname: normalizeText(record.lname),
        national_code: nationalCode,
      },
    ];
  });
};

const parseNumericEntityOptions = (
  value: unknown,
  labelKeys: string[],
  fallbackLabel: string,
): ComboBoxOption<number>[] => {
  if (!Array.isArray(value)) return [];

  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const record = item as ApiRecord;
    const id = Number(record.id);
    if (!Number.isInteger(id) || id <= 0) return [];

    const label = labelKeys
      .map((key) => normalizeText(record[key]))
      .find(Boolean);

    return [{ value: id, label: label || `${fallbackLabel} ${id}` }];
  });
};

const parseCameraOptions = (value: unknown): ComboBoxOption<string>[] => {
  if (!Array.isArray(value)) return [];

  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const record = item as ApiRecord;
    const sourceId = normalizeText(record.source_id ?? record.source_uri);
    if (!sourceId) return [];
    const cameraRecordId = Number(record.id);
    const fallbackId = Number.isInteger(cameraRecordId) && cameraRecordId > 0 ? cameraRecordId : sourceId;
    const label = normalizeText(record.name ?? record.camera_name) || `دوربین ${fallbackId}`;
    return [{ value: sourceId, label }];
  });
};

const getCurrentTime = (): string => {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(
    now.getMinutes(),
  ).padStart(2, "0")}`;
};

const getTodayJalali = (): string => {
  const now = new Date();
  const [year, month, day] = gregorianToJalali(
    now.getFullYear(),
    now.getMonth() + 1,
    now.getDate(),
  );
  return `${year}/${String(month).padStart(2, "0")}/${String(day).padStart(
    2,
    "0",
  )}`;
};

const convertJalaliToISO = (
  jalaliDate: string,
  time: string,
): string | null => {
  if (!jalaliDate || !time) return null;

  try {
    const dateParts = jalaliDate.replace(/-/g, "/").split("/");
    const timeParts = time.split(":");
    if (dateParts.length !== 3 || timeParts.length !== 2) return null;

    const [jalaliYear, jalaliMonth, jalaliDay] = dateParts.map((part) =>
      Number.parseInt(part, 10),
    );
    const [hours, minutes] = timeParts.map((part) =>
      Number.parseInt(part, 10),
    );

    if (
      ![jalaliYear, jalaliMonth, jalaliDay, hours, minutes].every(
        Number.isFinite,
      ) ||
      jalaliMonth < 1 ||
      jalaliMonth > 12 ||
      jalaliDay < 1 ||
      jalaliDay > 31 ||
      hours < 0 ||
      hours > 23 ||
      minutes < 0 ||
      minutes > 59
    ) {
      return null;
    }

    const [year, month, day] = jalaliToGregorian(
      jalaliYear,
      jalaliMonth,
      jalaliDay,
    );
    const date = new Date(year, month - 1, day, hours, minutes, 0, 0);

    if (
      Number.isNaN(date.getTime()) ||
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day ||
      date.getHours() !== hours ||
      date.getMinutes() !== minutes
    ) {
      return null;
    }

    return date.toISOString();
  } catch (error) {
    console.error("Error converting Jalali log date:", error);
    return null;
  }
};

const readErrorMessage = async (
  response: Response,
  fallback: string,
): Promise<string> => {
  try {
    const payload: unknown = await response.json();
    if (!payload || typeof payload !== "object") return fallback;

    const detail = (payload as { detail?: unknown }).detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
      const first = detail[0];
      if (first && typeof first === "object" && "msg" in first) {
        const message = (first as { msg?: unknown }).msg;
        if (typeof message === "string") return message;
      }
    }
  } catch {
    // Use the supplied fallback when the response body is not JSON.
  }
  return fallback;
};

const LogModal: React.FC<LogModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  mode,
  initialData,
  onSuccess,
}) => {
  const apiBaseUrl = URLs.fastapi.api;

  const [person, setPerson] = useState("");
  const [confidence, setConfidence] = useState("0.5");
  const [detectionDate, setDetectionDate] = useState("");
  const [detectionTime, setDetectionTime] = useState("");
  const [roomId, setRoomId] = useState<number | null>(null);
  const [cameraId, setCameraId] = useState<string | null>(null);
  const [accessGranted, setAccessGranted] = useState(true);
  const [countsForAttendance, setCountsForAttendance] = useState(true);

  const [personnelRecords, setPersonnelRecords] = useState<PersonnelRecord[]>(
    [],
  );
  const [personnelLoading, setPersonnelLoading] = useState(false);
  const [personnelError, setPersonnelError] = useState("");
  const [personFieldError, setPersonFieldError] = useState("");

  const [cameraOptions, setCameraOptions] = useState<
    ComboBoxOption<string>[]
  >([]);
  const [roomOptions, setRoomOptions] = useState<ComboBoxOption<number>[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [optionsError, setOptionsError] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedPersonnel = useMemo(
    () =>
      personnelRecords.find((record) => record.national_code === person) ??
      null,
    [person, personnelRecords],
  );

  const personnelOptions = useMemo<ComboBoxOption<string>[]>(() => {
    const options = personnelRecords.map((record) => {
      const fullName = `${record.fname} ${record.lname}`.trim() || "بدون نام";
      return {
        value: record.national_code,
        label: `${fullName} — ${record.national_code}`,
      };
    });

    if (mode === "edit" && person && !selectedPersonnel) {
      return [
        {
          value: person,
          label: `${person} — پرسنل در فهرست موجود نیست`,
          disabled: true,
        },
        ...options,
      ];
    }

    return options;
  }, [mode, person, personnelRecords, selectedPersonnel]);

  const showValidationError = (message: string) => {
    setError(message);
    toastError(message, "خطای اعتبارسنجی");
  };

  const resetForm = useCallback(() => {
    setPerson("");
    setConfidence("0.5");
    setDetectionDate(getTodayJalali());
    setDetectionTime(getCurrentTime());
    setRoomId(null);
    setCameraId(null);
    setAccessGranted(true);
    setCountsForAttendance(true);
    setError("");
    setOptionsError("");
    setPersonFieldError("");
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    if (mode === "create") {
      resetForm();
      return;
    }

    setPerson(normalizeText(initialData?.person));
    setPersonFieldError("");
    setError("");
  }, [initialData?.person, isOpen, mode, resetForm]);

  useEffect(() => {
    if (!isOpen) return;

    const controller = new AbortController();

    const fetchPersonnel = async () => {
      setPersonnelLoading(true);
      setPersonnelRecords([]);
      setPersonnelError("");
      setPersonFieldError("");

      try {
        const personnelUrl = buildUrl(`${URLs.fastapi.personnel}/`, {
          skip: 0,
          limit: 1000,
        });
        const response = await authFetch(personnelUrl, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!response.ok) {
          throw new Error("خطا در دریافت فهرست پرسنل");
        }

        const records = parsePersonnelResponse(await response.json());
        if (!controller.signal.aborted) setPersonnelRecords(records);
      } catch (fetchError) {
        if (controller.signal.aborted) return;
        console.error("Error fetching personnel options:", fetchError);
        const message = "خطا در بارگذاری فهرست پرسنل.";
        setPersonnelRecords([]);
        setPersonnelError(message);
        toastError(message, "خطا");
      } finally {
        if (!controller.signal.aborted) setPersonnelLoading(false);
      }
    };

    void fetchPersonnel();
    return () => controller.abort();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || mode !== "create") return;

    const controller = new AbortController();

    const fetchOptions = async () => {
      setLoadingOptions(true);
      setOptionsError("");

      try {
        const [cameras, roomsResponse] = await Promise.all([
          fetchCameraRecords({ signal: controller.signal, cache: "no-store" }),
          authFetch(buildUrl(`${URLs.fastapi.rooms}/`, { skip: 0, limit: 1000 }), {
            signal: controller.signal,
            cache: "no-store",
          }),
        ]);

        if (!roomsResponse.ok) {
          throw new Error("خطا در دریافت اطلاعات دوربین و اتاق");
        }

        const rooms = await roomsResponse.json();

        if (!controller.signal.aborted) {
          setCameraOptions(
            parseCameraOptions(cameras),
          );
          setRoomOptions(
            parseNumericEntityOptions(
              rooms,
              ["room_full_name", "room_name", "room_number", "name"],
              "اتاق",
            ),
          );
        }
      } catch (fetchError) {
        if (controller.signal.aborted) return;
        console.error("Error fetching log modal options:", fetchError);
        setCameraOptions([]);
        setRoomOptions([]);
        setOptionsError(
          "فهرست دوربین‌ها یا اتاق‌ها بارگذاری نشد؛ این فیلدها اختیاری هستند.",
        );
      } finally {
        if (!controller.signal.aborted) setLoadingOptions(false);
      }
    };

    void fetchOptions();
    return () => controller.abort();
  }, [apiBaseUrl, isOpen, mode]);

  const validateForm = (): boolean => {
    if (personnelLoading) {
      const message = "فهرست پرسنل هنوز در حال بارگذاری است.";
      setPersonFieldError(message);
      showValidationError(message);
      return false;
    }

    if (personnelError) {
      setPersonFieldError(personnelError);
      showValidationError(personnelError);
      return false;
    }

    if (!selectedPersonnel?.national_code) {
      const message = "لطفاً پرسنل موردنظر را انتخاب کنید.";
      setPersonFieldError(message);
      showValidationError(message);
      return false;
    }

    if (mode === "edit") return true;

    const normalizedConfidence = confidence.trim();
    if (normalizedConfidence) {
      const parsedConfidence = Number(normalizedConfidence);
      if (
        !Number.isFinite(parsedConfidence) ||
        parsedConfidence < 0 ||
        parsedConfidence > 1
      ) {
        showValidationError("سطح اعتماد باید عددی بین صفر و یک باشد.");
        return false;
      }
    }

    const hasDate = Boolean(detectionDate.trim());
    const hasTime = Boolean(detectionTime.trim());
    if (hasDate !== hasTime) {
      showValidationError(
        "برای ثبت زمان تشخیص، تاریخ و ساعت را با هم وارد کنید.",
      );
      return false;
    }

    if (
      hasDate &&
      !convertJalaliToISO(detectionDate.trim(), detectionTime.trim())
    ) {
      showValidationError("تاریخ یا ساعت تشخیص معتبر نیست.");
      return false;
    }

    return true;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!validateForm() || isSubmitting) return;

    setIsSubmitting(true);
    setError("");

    try {
      const selectedNationalCode = selectedPersonnel?.national_code.trim();
      if (!selectedNationalCode) return false;

      if (mode === "edit" && initialData?.id) {
        const response = await authFetch(
          `${apiBaseUrl}/logs/${initialData.id}/person`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              person: selectedNationalCode,
            }),
          },
        );

        if (!response.ok) {
          throw new Error(
            await readErrorMessage(response, "خطا در ویرایش لاگ"),
          );
        }

        await response.json();
        await onSuccess?.();
        resetForm();
        onClose();
        return true;
      }

      const formData = new FormData();
      formData.set("personnel_id", String(selectedPersonnel.id));
      formData.set("person", selectedNationalCode);
      formData.set("log_type", "manual");
      formData.set(
        "counts_for_attendance",
        String(countsForAttendance),
      );

      const normalizedConfidence = confidence.trim();
      if (normalizedConfidence) {
        formData.set("confidence", normalizedConfidence);
      }

      if (detectionDate.trim() && detectionTime.trim()) {
        const isoDateTime = convertJalaliToISO(
          detectionDate.trim(),
          detectionTime.trim(),
        );
        if (!isoDateTime) {
          showValidationError("تاریخ یا ساعت تشخیص معتبر نیست.");
          return false;
        }
        formData.set("detection_time", isoDateTime);
      }

      if (roomId !== null) formData.set("room_id", String(roomId));
      if (cameraId !== null) formData.set("camera_id", String(cameraId));

      const result = await onSubmit(formData);
      if (result !== false) {
        resetForm();
        onClose();
      }
      return result;
    } catch (submitError) {
      const message =
        submitError instanceof Error
          ? submitError.message
          : "خطا در ذخیره اطلاعات";
      toastError(message, "خطا");
      setError(message);
      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const personnelField = (
    <div className={`${logStyles.field} ${logStyles.fullWidth}`}>
      <label className={logStyles.label} htmlFor="log-person">
        پرسنل <span className={logStyles.required}>*</span>
      </label>
      <ComboBox<string>
        id="log-person"
        options={personnelOptions}
        value={person || null}
        onChange={(nationalCode) => {
          setPerson(nationalCode);
          setPersonFieldError("");
          setError("");
        }}
        placeholder="نام یا کد ملی را جستجو کنید"
        width="100%"
        loading={personnelLoading}
        disabled={isSubmitting || Boolean(personnelError)}
        required
        error={personFieldError || personnelError}
        searchable
        emptyMessage="پرسنلی با این نام یا کد ملی یافت نشد"
        loadingMessage="در حال بارگذاری پرسنل..."
        ariaLabel={
          mode === "create"
            ? "انتخاب پرسنل برای ایجاد لاگ"
            : "انتخاب پرسنل برای ویرایش لاگ"
        }
        dropdownPreferredWidth={420}
        wrapOptionText
      />
      <span className={logStyles.hint}>
        جستجو بر اساس نام، نام خانوادگی یا کد ملی انجام می‌شود.
      </span>
    </div>
  );

  return (
    <div
      className={`${appStyles.overlay} ${logStyles.overlay}`}
      role="presentation"
      onMouseDown={onClose}
    >
      <section
        className={`${appStyles.modalCard} ${logStyles.modal} app-modal-card`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="log-modal-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className={`${appStyles.header} ${logStyles.header}`}>
          <div className={logStyles.headerCopy}>
            <span className={logStyles.eyebrow}>ثبت تردد</span>
            <div>
              <h2 id="log-modal-title" className={logStyles.title}>
                {mode === "create" ? "ایجاد لاگ دستی" : buildEditModalTitle("پرسنل لاگ", [initialData?.full_name, normalizeText(initialData?.person)], initialData?.id)}
              </h2>
              <p className={logStyles.description}>
                {mode === "create"
                  ? "اطلاعات ضروری رویداد را بدون فایل یا تصویر ثبت کنید."
                  : `انتساب لاگ ${
                      initialData?.full_name ||
                      normalizeText(initialData?.person) ||
                      "انتخاب‌شده"
                    } را تغییر دهید.`}
              </p>
            </div>
          </div>
          <button
            type="button"
            className={`${appStyles.closeButton} ${logStyles.closeButton}`}
            onClick={onClose}
            aria-label="بستن"
            disabled={isSubmitting}
          >
            ×
          </button>
        </header>

        <form
          className={`${appStyles.form} ${logStyles.form}`}
          onSubmit={handleSubmit}
        >
          {error && (
            <div className={logStyles.errorBanner} role="alert">
              {error}
            </div>
          )}

          {mode === "edit" ? (
            <section
              className={`${appStyles.sectionCard} ${logStyles.section}`}
            >
              <div className={logStyles.sectionHeader}>
                <span className={logStyles.sectionIndex}>۱</span>
                <div>
                  <h3 className={logStyles.sectionTitle}>پرسنل مقصد</h3>
                  <p className={logStyles.sectionDescription}>
                    فقط انتساب پرسنل تغییر می‌کند و سایر اطلاعات لاگ دست‌نخورده
                    باقی می‌ماند.
                  </p>
                </div>
              </div>
              <div className={logStyles.grid}>{personnelField}</div>
            </section>
          ) : (
            <>
              <section
                className={`${appStyles.sectionCard} ${logStyles.section}`}
              >
                <div className={logStyles.sectionHeader}>
                  <span className={logStyles.sectionIndex}>۱</span>
                  <div>
                    <h3 className={logStyles.sectionTitle}>
                      پرسنل و نوع ثبت
                    </h3>
                    <p className={logStyles.sectionDescription}>
                      شخص مربوط به تردد و میزان اطمینان ثبت دستی را مشخص کنید.
                    </p>
                  </div>
                </div>

                <div className={logStyles.grid}>
                  {personnelField}

                  <div className={logStyles.field}>
                    <label className={logStyles.label} htmlFor="log-confidence">
                      سطح اعتماد
                      <span className={logStyles.optional}>اختیاری</span>
                    </label>
                    <input
                      id="log-confidence"
                      className={`${appStyles.input} ${logStyles.input}`}
                      type="number"
                      value={confidence}
                      onChange={(event) => setConfidence(event.target.value)}
                      min={0}
                      max={1}
                      step={0.01}
                      placeholder="برای مثال 0.85"
                      dir="ltr"
                      disabled={isSubmitting}
                    />
                    <span className={logStyles.hint}>عددی بین صفر و یک</span>
                  </div>

                  <div className={logStyles.field}>
                    <span className={logStyles.label}>نوع لاگ</span>
                    <div className={logStyles.readOnlyValue}>
                      <span className={logStyles.statusDot} aria-hidden="true" />
                      ثبت دستی
                    </div>
                    <span className={logStyles.hint}>
                      این مقدار برای لاگ‌های ساخته‌شده از این فرم ثابت است.
                    </span>
                  </div>
                </div>
              </section>

              <section
                className={`${appStyles.sectionCard} ${logStyles.section}`}
              >
                <div className={logStyles.sectionHeader}>
                  <span className={logStyles.sectionIndex}>۲</span>
                  <div>
                    <h3 className={logStyles.sectionTitle}>زمان و موقعیت</h3>
                    <p className={logStyles.sectionDescription}>
                      تاریخ، ساعت و موقعیت ثبت اختیاری هستند و با مقادیر فعلی
                      مقداردهی شده‌اند.
                    </p>
                  </div>
                </div>

                <div className={logStyles.grid}>
                  <div className={logStyles.field}>
                    <label className={logStyles.label}>
                      تاریخ تشخیص
                      <span className={logStyles.optional}>اختیاری</span>
                    </label>
                    <PersianDatePicker
                      value={detectionDate}
                      onChange={setDetectionDate}
                      placeholder="انتخاب تاریخ"
                      disabled={isSubmitting}
                      className={logStyles.datePicker}
                    />
                  </div>

                  <div className={logStyles.field}>
                    <label
                      className={logStyles.label}
                      htmlFor="detection-time"
                    >
                      زمان تشخیص
                      <span className={logStyles.optional}>اختیاری</span>
                    </label>
                    <input
                      id="detection-time"
                      className={`${appStyles.input} ${logStyles.input}`}
                      type="time"
                      value={detectionTime}
                      onChange={(event) =>
                        setDetectionTime(event.target.value)
                      }
                      dir="ltr"
                      disabled={isSubmitting}
                    />
                  </div>

                  <div className={logStyles.field}>
                    <div className={logStyles.labelRow}>
                      <label className={logStyles.label}>دوربین</label>
                      {cameraId !== null && (
                        <button
                          type="button"
                          className={logStyles.clearButton}
                          onClick={() => setCameraId(null)}
                          disabled={isSubmitting}
                        >
                          پاک کردن
                        </button>
                      )}
                    </div>
                    <ComboBox<string>
                      options={cameraOptions}
                      value={cameraId}
                      onChange={setCameraId}
                      placeholder="انتخاب دوربین (اختیاری)"
                      width="100%"
                      loading={loadingOptions}
                      disabled={isSubmitting}
                      emptyMessage="دوربینی یافت نشد"
                      loadingMessage="در حال بارگذاری دوربین‌ها..."
                      ariaLabel="انتخاب دوربین لاگ"
                      dropdownPreferredWidth={360}
                      wrapOptionText
                    />
                  </div>

                  <div className={logStyles.field}>
                    <div className={logStyles.labelRow}>
                      <label className={logStyles.label}>اتاق</label>
                      {roomId !== null && (
                        <button
                          type="button"
                          className={logStyles.clearButton}
                          onClick={() => setRoomId(null)}
                          disabled={isSubmitting}
                        >
                          پاک کردن
                        </button>
                      )}
                    </div>
                    <ComboBox<number>
                      options={roomOptions}
                      value={roomId}
                      onChange={setRoomId}
                      placeholder="انتخاب اتاق (اختیاری)"
                      width="100%"
                      loading={loadingOptions}
                      disabled={isSubmitting}
                      emptyMessage="اتاقی یافت نشد"
                      loadingMessage="در حال بارگذاری اتاق‌ها..."
                      ariaLabel="انتخاب اتاق لاگ"
                      dropdownPreferredWidth={420}
                      wrapOptionText
                    />
                  </div>
                </div>

                {optionsError && (
                  <p className={logStyles.inlineWarning}>{optionsError}</p>
                )}
              </section>

              <section
                className={`${appStyles.sectionCard} ${logStyles.section}`}
              >
                <div className={logStyles.sectionHeader}>
                  <span className={logStyles.sectionIndex}>۳</span>
                  <div>
                    <h3 className={logStyles.sectionTitle}>
                      تنظیمات حضور و دسترسی
                    </h3>
                    <p className={logStyles.sectionDescription}>
                      نتیجه دسترسی توسط بک‌اند محاسبه می‌شود؛ فقط اثر تردد در حضور و غیاب قابل تنظیم است.
                    </p>
                  </div>
                </div>

                <div className={logStyles.switchGrid}>
                  <label
                    className={`${appStyles.switchCard} ${logStyles.switchCard}`}
                  >
                    <span className={logStyles.switchText}>
                      <strong>دسترسی مجاز</strong>
                      <span>
                        این مقدار بر اساس پرسنل و اتاق، هنگام ثبت توسط بک‌اند محاسبه می‌شود.
                      </span>
                    </span>
                    <input
                      className={appStyles.switchInput}
                      type="checkbox"
                      checked={accessGranted}
                      onChange={() => undefined}
                      disabled
                    />
                    <span className={appStyles.switchTrack} aria-hidden="true">
                      <span className={appStyles.switchThumb} />
                    </span>
                  </label>

                  <label
                    className={`${appStyles.switchCard} ${logStyles.switchCard}`}
                  >
                    <span className={logStyles.switchText}>
                      <strong>محاسبه در حضور و غیاب</strong>
                      <span>
                        این تردد در گزارش‌ها و محاسبات کارکرد لحاظ می‌شود.
                      </span>
                    </span>
                    <input
                      className={appStyles.switchInput}
                      type="checkbox"
                      checked={countsForAttendance}
                      onChange={(event) =>
                        setCountsForAttendance(event.target.checked)
                      }
                      disabled={isSubmitting}
                    />
                    <span className={appStyles.switchTrack} aria-hidden="true">
                      <span className={appStyles.switchThumb} />
                    </span>
                  </label>
                </div>
              </section>
            </>
          )}

          <footer className={`${appStyles.footer} ${logStyles.footer}`}>
            <button
              type="button"
              className={`${appStyles.secondaryAction} ${logStyles.action}`}
              onClick={onClose}
              disabled={isSubmitting}
            >
              انصراف
            </button>
            <button
              type="submit"
              className={`${appStyles.primaryAction} ${logStyles.action}`}
              disabled={
                isSubmitting ||
                personnelLoading ||
                Boolean(personnelError)
              }
            >
              {isSubmitting
                ? "در حال ثبت..."
                : mode === "create"
                  ? "ایجاد لاگ"
                  : "ذخیره تغییرات"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
};

export default LogModal;
