// src/app/utils/alerts.ts
"use client";

import {
  collectApiValidationIssues,
  extractApiErrorMessage,
  isNetworkFailure,
  isTimeoutFailure,
  unwrapApiError,
} from "./apiError";

export type AppAlertType = "success" | "error" | "warning" | "info";
export type AppToastPosition = "top" | "top-right" | "bottom" | "bottom-right";

export type AppAlertOptions = {
  type?: AppAlertType;
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  showCancel?: boolean;
};

export type AppToastDetail = {
  field?: string;
  fieldLabel?: string;
  message: string;
  type?: string;
};

export type AppToastOptions = {
  type?: AppAlertType;
  message: string;
  title?: string;
  duration?: number;
  position?: AppToastPosition;
  details?: AppToastDetail[];
};

export type ApiValidationErrorItem = {
  field?: string;
  message?: string;
  type?: string;
  loc?: Array<string | number>;
  msg?: string;
  detail?: unknown;
};

export type ApiErrorPayload = {
  detail?: unknown;
  message?: unknown;
  error?: unknown;
  errors?: unknown;
};

const typeDefaults: Record<AppAlertType, { title: string; icon: string }> = {
  success: { title: "عملیات موفق", icon: "✓" },
  error: { title: "خطا", icon: "!" },
  warning: { title: "هشدار", icon: "!" },
  info: { title: "اطلاع‌رسانی", icon: "i" },
};

const persianFieldLabels: Record<string, string> = {
  username: "نام کاربری",
  password: "رمز عبور",
  old_password: "رمز عبور فعلی",
  new_password: "رمز عبور جدید",
  confirm_password: "تکرار رمز عبور",
  confirm_new_password: "تکرار رمز عبور جدید",
  email: "ایمیل",
  full_name: "نام کامل",
  first_name: "نام",
  last_name: "نام خانوادگی",
  fname: "نام",
  lname: "نام خانوادگی",
  national_code: "کد ملی",
  phone: "شماره تماس",
  mobile: "موبایل",
  owner_phone: "شماره تماس مالک",
  owner_name: "نام مالک",
  plate_alphabet: "حرف پلاک",
  left_digits: "ارقام سمت چپ پلاک",
  right_digits: "ارقام سمت راست پلاک",
  iran_code: "کد ایران",
  plate_full_number: "شماره کامل پلاک",
  detection_time: "زمان تشخیص",
  confidence: "میزان اطمینان",
  address: "آدرس",
  camera_url: "آدرس دوربین",
  url: "آدرس",
  rtsp_url: "آدرس RTSP",
  name: "نام",
  title: "عنوان",
  role: "نقش",
  start_date: "تاریخ شروع",
  end_date: "تاریخ پایان",
  from_date: "از تاریخ",
  to_date: "تا تاریخ",
  personnel_id: "پرسنل",
  person_id: "پرسنل",
  building_id: "ساختمان",
  room_id: "اتاق",
  section_id: "بخش",
  shift_id: "شیفت",
  file: "فایل",
  date: "تاریخ",
  description: "توضیحات",
  holiday_type: "نوع تعطیلی",
  every_year: "تکرار سالانه",
  is_active: "وضعیت فعال",
  camera_id: "دوربین",
  face_image_path: "مسیر تصویر چهره",
  body_image_path: "مسیر تصویر بدن",
  full_frame_path: "مسیر فریم کامل",
  video_path: "مسیر ویدیو",
  unknown_faces_path: "مسیر چهره‌های ناشناس",
};

function removeAlert(container: HTMLDivElement) {
  container.classList.remove("app-alert-overlay--open");
  window.setTimeout(() => container.remove(), 160);
}

export function showAppAlert(options: AppAlertOptions): Promise<boolean> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return Promise.resolve(false);
  }

  const type = options.type ?? "info";
  const defaults = typeDefaults[type];
  const container = document.createElement("div");
  container.className = "app-alert-overlay";
  container.setAttribute("role", "presentation");

  const dialog = document.createElement("div");
  dialog.className = `app-alert app-alert--${type}`;
  dialog.setAttribute("role", "alertdialog");
  dialog.setAttribute("aria-modal", "true");
  dialog.setAttribute("dir", "rtl");

  const icon = document.createElement("div");
  icon.className = "app-alert__icon";
  icon.textContent = defaults.icon;

  const title = document.createElement("h2");
  title.className = "app-alert__title";
  title.textContent = options.title ?? defaults.title;

  const message = document.createElement("p");
  message.className = "app-alert__message";
  message.textContent = options.message;

  const actions = document.createElement("div");
  actions.className = "app-alert__actions";

  const confirmButton = document.createElement("button");
  confirmButton.type = "button";
  confirmButton.className = "app-alert__button app-alert__button--primary";
  confirmButton.textContent = options.confirmText ?? "تأیید";

  const cancelButton = document.createElement("button");
  cancelButton.type = "button";
  cancelButton.className = "app-alert__button app-alert__button--ghost";
  cancelButton.textContent = options.cancelText ?? "انصراف";

  actions.appendChild(confirmButton);
  if (options.showCancel) actions.appendChild(cancelButton);

  dialog.append(icon, title, message, actions);
  container.appendChild(dialog);
  document.body.appendChild(container);

  window.requestAnimationFrame(() => {
    container.classList.add("app-alert-overlay--open");
    confirmButton.focus();
  });

  return new Promise((resolve) => {
    const finish = (value: boolean) => {
      document.removeEventListener("keydown", onKeyDown);
      removeAlert(container);
      resolve(value);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") finish(false);
      if (event.key === "Enter") finish(true);
    };

    confirmButton.addEventListener("click", () => finish(true), { once: true });
    cancelButton.addEventListener("click", () => finish(false), { once: true });
    container.addEventListener("click", (event) => {
      if (event.target === container) finish(false);
    });
    document.addEventListener("keydown", onKeyDown);
  });
}

export function alertSuccess(message: string, title?: string) {
  return showAppAlert({ type: "success", title, message });
}

export function alertError(message: string, title?: string) {
  return showAppAlert({ type: "error", title, message });
}

export function alertInfo(message: string, title?: string) {
  return showAppAlert({ type: "info", title, message });
}

function getToastRegion(position: AppToastPosition): HTMLDivElement {
  const id = `app-toast-region-${position}`;
  const existing = document.getElementById(id);
  if (existing instanceof HTMLDivElement) return existing;

  const region = document.createElement("div");
  region.id = id;
  region.className = `app-toast-region app-toast-region--${position}`;
  region.setAttribute("role", "status");
  region.setAttribute("aria-live", "polite");
  region.setAttribute("dir", "rtl");
  document.body.appendChild(region);
  return region;
}

function getFieldLabel(field?: string): string {
  if (!field) return "فیلد";
  return persianFieldLabels[field] ?? persianFieldLabels[field.split(".").pop() ?? ""] ?? field;
}

function getErrorField(item: { field?: string; loc?: Array<string | number> }): string | undefined {
  if (item.field) return item.field;
  if (!Array.isArray(item.loc)) return undefined;
  const loc = item.loc.filter((part) => part !== "body");
  const last = loc[loc.length - 1];
  return typeof last === "string" ? last : String(last ?? "");
}

export function normalizeApiError(error: unknown): {
  title: string;
  message: string;
  details: AppToastDetail[];
} {
  if (isTimeoutFailure(error)) {
    return {
      title: "پایان زمان درخواست",
      message: "زمان پاسخ‌گویی سرور به پایان رسید. لطفاً دوباره تلاش کنید.",
      details: [],
    };
  }

  if (isNetworkFailure(error)) {
    return {
      title: "خطای ارتباط",
      message: "ارتباط با سرور برقرار نشد. اتصال شبکه و وضعیت سرور را بررسی کنید.",
      details: [],
    };
  }

  const payload = unwrapApiError(error);
  const issues = collectApiValidationIssues(payload);
  const seen = new Set<string>();
  const details: AppToastDetail[] = [];

  for (const issue of issues) {
    const field = getErrorField(issue);
    const key = `${field ?? ""}:${issue.message}`;
    if (seen.has(key)) continue;
    seen.add(key);
    details.push({
      field,
      fieldLabel: getFieldLabel(field),
      message: issue.message,
      type: issue.type,
    });
  }

  if (details.length > 0) {
    return {
      title: "خطای اعتبارسنجی ورودی",
      message: details.map((item) => item.message).join("\n"),
      details,
    };
  }

  return {
    title: "خطا",
    message: extractApiErrorMessage(error, "خطایی رخ داد. لطفاً دوباره تلاش کنید."),
    details: [],
  };
}

export function showAppToast(options: AppToastOptions): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const type = options.type ?? "info";
  const defaults = typeDefaults[type];
  const hasDetails = Boolean(options.details?.length);
  const duration = options.duration ?? (hasDetails ? 7000 : 3600);
  const region = getToastRegion(options.position ?? "top-right");

  const toast = document.createElement("div");
  toast.className = `app-toast app-toast--${type} ${hasDetails ? "app-toast--detailed" : ""}`;
  toast.setAttribute("role", type === "error" ? "alert" : "status");

  const icon = document.createElement("span");
  icon.className = "app-toast__icon";
  icon.textContent = defaults.icon;

  const content = document.createElement("div");
  content.className = "app-toast__content";

  if (options.title) {
    const title = document.createElement("strong");
    title.className = "app-toast__title";
    title.textContent = options.title;
    content.appendChild(title);
  }

  const message = document.createElement("p");
  message.className = "app-toast__message";
  message.textContent = options.message;
  content.appendChild(message);

  if (options.details?.length) {
    const list = document.createElement("ul");
    list.className = "app-toast__details";
    list.setAttribute("aria-label", "جزئیات خطاهای اعتبارسنجی");

    for (const detail of options.details) {
      const item = document.createElement("li");
      item.className = "app-toast__detail-item";

      const field = document.createElement("span");
      field.className = "app-toast__detail-field";
      field.textContent = detail.fieldLabel ?? getFieldLabel(detail.field);

      const text = document.createElement("span");
      text.className = "app-toast__detail-message";
      text.textContent = detail.message;

      item.append(field, text);
      list.appendChild(item);
    }

    content.appendChild(list);
  }

  if (process.env.NODE_ENV === "development" && options.details?.some((detail) => detail.type)) {
    const meta = document.createElement("p");
    meta.className = "app-toast__dev-meta";
    meta.textContent = options.details.map((detail) => detail.type).filter(Boolean).join("، ");
    content.appendChild(meta);
  }

  const closeButton = document.createElement("button");
  closeButton.type = "button";
  closeButton.className = "app-toast__close";
  closeButton.setAttribute("aria-label", "بستن پیام");
  closeButton.textContent = "×";

  toast.append(icon, content, closeButton);
  region.appendChild(toast);

  const close = () => {
    toast.classList.remove("app-toast--open");
    window.setTimeout(() => {
      toast.remove();
      if (!region.childElementCount) region.remove();
    }, 180);
  };

  closeButton.addEventListener("click", close, { once: true });
  window.requestAnimationFrame(() => toast.classList.add("app-toast--open"));
  window.setTimeout(close, duration);
}

export function toastSuccess(message: string, title?: string) {
  showAppToast({ type: "success", title, message });
}

export function toastError(message: string, title?: string) {
  showAppToast({ type: "error", title, message });
}

export function toastApiError(error: unknown, title?: string) {
  const normalized = normalizeApiError(error);
  showAppToast({
    type: "error",
    title: title ?? normalized.title,
    message: normalized.message,
    details: normalized.details,
    duration: normalized.details.length ? 7000 : 4200,
  });
}

export function toastWarning(message: string, title?: string) {
  showAppToast({ type: "warning", title, message });
}

export function toastInfo(message: string, title?: string) {
  showAppToast({ type: "info", title, message });
}

export function confirmApp(message: string, title = "تأیید عملیات") {
  return showAppAlert({
    type: "warning",
    title,
    message,
    showCancel: true,
    confirmText: "بله، ادامه بده",
    cancelText: "انصراف",
  });
}
