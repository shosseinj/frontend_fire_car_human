"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import PermissionEditor from "../permissions/PermissionEditor";
import { URLs } from "../../config/urls";
import { authFetch } from "../../providers/AuthProvider";
import { fetchAccessDefinitions, fetchUserAccess, replaceUserAccess } from "../../services/permissionApi";
import { runUserCreationWorkflow, type CreatedManagedUser } from "../../services/userCreationWorkflow";
import type { AccessDefinition, ManagedUser, UserPermissionGrant } from "../../types/permissions";
import { readApiResponseError } from "../../utils/apiError";
import { alertSuccess, confirmApp, toastApiError, toastError } from "../../utils/alerts";
import { grantsEqual, normalizeGrants } from "../../utils/permissionGrants";
import appStyles from "./AppModal.module.css";
import styles from "./UserModal.module.css";

type UserModalMode = "create" | "edit";
type UserModalTab = "info" | "permissions";

type UserModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onChanged?: () => Promise<void> | void;
  mode?: UserModalMode;
  user?: ManagedUser | null;
  initialTab?: UserModalTab;
};

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const parseCreateUserResponse = (value: unknown): CreatedManagedUser | null => {
  if (!isRecord(value) || !Number.isInteger(value.user_id) || typeof value.username !== "string") return null;
  return { message: typeof value.message === "string" ? value.message : "", user_id: Number(value.user_id), username: value.username };
};

function validatePassword(password: string): string | null {
  if (password.length < 8) return "رمز عبور باید حداقل ۸ کاراکتر باشد";
  if (new TextEncoder().encode(password).length > 72) return "رمز عبور باید حداکثر ۷۲ بایت باشد";
  if (!/[A-Z]/.test(password)) return "رمز عبور باید حداقل یک حرف بزرگ داشته باشد";
  if (!/[a-z]/.test(password)) return "رمز عبور باید حداقل یک حرف کوچک داشته باشد";
  if (!/\d/.test(password)) return "رمز عبور باید حداقل یک عدد داشته باشد";
  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) return "رمز عبور باید حداقل یک کاراکتر ویژه داشته باشد";
  const lowered = password.toLowerCase();
  const weak = ["password", "123456", "qwerty", "abc123", "welcome", "letmein", "monkey"].find((pattern) => lowered.includes(pattern));
  if (weak) return `رمز عبور شامل الگوی ضعیف '${weak}' است`;
  if (/(.)\1{2,}/.test(password)) return "رمز عبور شامل کاراکترهای تکراری است";
  return null;
}

export default function UserModal({ isOpen, onClose, onChanged, mode = "create", user = null, initialTab = "info" }: UserModalProps) {
  const [activeTab, setActiveTab] = useState<UserModalTab>(initialTab);
  const [username, setUsername] = useState(user?.username ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fullName, setFullName] = useState(user?.full_name ?? "");
  const [definitions, setDefinitions] = useState<AccessDefinition[]>([]);
  const [grants, setGrants] = useState<UserPermissionGrant[]>([]);
  const [initialGrants, setInitialGrants] = useState<UserPermissionGrant[]>([]);
  const [permissionsLoaded, setPermissionsLoaded] = useState(false);
  const [loadingPermissions, setLoadingPermissions] = useState(false);
  const [permissionLoadError, setPermissionLoadError] = useState<string | null>(null);
  const [permissionDraftValid, setPermissionDraftValid] = useState(true);
  const [creatingUser, setCreatingUser] = useState(false);
  const [savingPermissions, setSavingPermissions] = useState(false);
  const [createdUserId, setCreatedUserId] = useState<number | null>(null);
  const [partialFailure, setPartialFailure] = useState(false);
  const requestCounter = useRef(0);
  const permissionAbort = useRef<AbortController | null>(null);

  const isCreate = mode === "create";
  const identityLocked = !isCreate || createdUserId !== null;
  const isBusy = creatingUser || savingPermissions || loadingPermissions;
  const normalizedGrants = useMemo(() => normalizeGrants(grants, definitions), [definitions, grants]);
  const accessDirty = mode === "edit" && permissionsLoaded && !grantsEqual(normalizedGrants, initialGrants);

  const validateIdentity = useCallback(() => {
    const cleanUsername = username.trim();
    if (!/^[a-zA-Z0-9_-]{3,200}$/.test(cleanUsername)) {
      toastError("نام کاربری باید بین ۳ تا ۲۰۰ کاراکتر و فقط شامل حروف انگلیسی، عدد، خط تیره یا زیرخط باشد.", "خطای اعتبارسنجی");
      return false;
    }
    if (email.trim() && !/^\S+@\S+\.\S+$/.test(email.trim())) {
      toastError("فرمت ایمیل معتبر نیست.", "خطای اعتبارسنجی");
      return false;
    }
    const passwordError = validatePassword(password);
    if (passwordError) {
      toastError(passwordError, "خطای اعتبارسنجی");
      return false;
    }
    if (password !== confirmPassword) {
      toastError("رمز عبور و تایید رمز عبور یکسان نیست", "خطای اعتبارسنجی");
      return false;
    }
    return true;
  }, [confirmPassword, email, password, username]);

  const loadPermissionData = useCallback(async (force = false) => {
    if ((!force && permissionsLoaded) || loadingPermissions) return;
    permissionAbort.current?.abort();
    const controller = new AbortController();
    permissionAbort.current = controller;
    const requestId = ++requestCounter.current;
    setLoadingPermissions(true);
    setPermissionLoadError(null);
    try {
      if (mode === "edit") {
        if (!user?.id) throw new Error("شناسه کاربر برای دریافت دسترسی‌ها معتبر نیست");
        const [nextDefinitions, access] = await Promise.all([
          fetchAccessDefinitions(controller.signal),
          fetchUserAccess(user.id, controller.signal),
        ]);
        if (controller.signal.aborted || requestId !== requestCounter.current) return;
        const nextGrants = normalizeGrants(access.grants, nextDefinitions);
        setDefinitions(nextDefinitions);
        setGrants(nextGrants);
        setInitialGrants(nextGrants);
      } else {
        const nextDefinitions = await fetchAccessDefinitions(controller.signal);
        if (controller.signal.aborted || requestId !== requestCounter.current) return;
        setDefinitions(nextDefinitions);
        setGrants((current) => normalizeGrants(current, nextDefinitions));
      }
      setPermissionsLoaded(true);
    } catch (error: unknown) {
      if (!controller.signal.aborted) setPermissionLoadError(error instanceof Error ? error.message : "خطا در دریافت دسترسی‌ها");
    } finally {
      if (!controller.signal.aborted && requestId === requestCounter.current) setLoadingPermissions(false);
    }
  }, [loadingPermissions, mode, permissionsLoaded, user?.id]);

  useEffect(() => {
    if (activeTab === "permissions" && !permissionsLoaded && !loadingPermissions && !permissionLoadError) {
      void loadPermissionData();
    }
  }, [activeTab, loadPermissionData, loadingPermissions, permissionLoadError, permissionsLoaded]);

  const openPermissionsTab = async () => {
    if (isCreate && createdUserId === null && !validateIdentity()) return;
    setActiveTab("permissions");
    await loadPermissionData();
  };

  const requestClose = useCallback(async () => {
    if (isBusy) return;
    if (accessDirty) {
      const confirmed = await confirmApp("تغییرات دسترسی ذخیره نشده است. آیا از بستن پنجره اطمینان دارید؟");
      if (!confirmed) return;
    }
    permissionAbort.current?.abort();
    onClose();
  }, [accessDirty, isBusy, onClose]);

  const createUser = async (withPermissions: boolean) => {
    if (createdUserId !== null || !validateIdentity()) return;
    if (withPermissions && !permissionDraftValid) {
      toastError("برای عملیات‌های محدودشده، حداقل یک محدوده معتبر انتخاب کنید.", "دسترسی ناقص");
      return;
    }

    setCreatingUser(true);
    setSavingPermissions(false);
    setPartialFailure(false);

    try {
      const result = await runUserCreationWorkflow(
        {
          username: username.trim(),
          password,
          confirm_password: confirmPassword,
          email: email.trim() || null,
          full_name: fullName.trim() || null,
        },
        withPermissions ? normalizedGrants : [],
        {
          createUser: async (payload) => {
            const response = await authFetch(URLs.fastapi.auth.users, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
            });
            if (!response.ok) throw await readApiResponseError(response, "خطا در ایجاد کاربر");
            const created = parseCreateUserResponse(await response.json());
            if (!created) throw new Error("پاسخ ایجاد کاربر معتبر نیست");
            return created;
          },
          savePermissions: (userId, nextGrants) => replaceUserAccess(userId, nextGrants),
          onStageChange: (stage) => {
            const savingAccess = stage === "saving-permissions";
            setCreatingUser(!savingAccess);
            setSavingPermissions(savingAccess);
            if (savingAccess) setActiveTab("permissions");
          },
        },
        300,
      );

      if (result.status === "permissions-pending") {
        setCreatedUserId(result.created.user_id);
        setPartialFailure(true);
        await onChanged?.();
        toastApiError(result.error, "خطا در ذخیره دسترسی‌ها");
        return;
      }

      await onChanged?.();
      if (result.status === "created-with-permissions") {
        await alertSuccess("کاربر و دسترسی‌های او با موفقیت ایجاد شدند.", "ثبت موفق");
      } else {
        await alertSuccess("کاربر با موفقیت ایجاد شد.", "ثبت موفق");
      }
      onClose();
    } catch (error: unknown) {
      toastApiError(error, "خطا در ثبت کاربر");
    } finally {
      setCreatingUser(false);
      setSavingPermissions(false);
    }
  };

  const retryCreatedUserPermissions = async () => {
    if (!createdUserId || !permissionDraftValid) return;
    setSavingPermissions(true);
    try {
      await replaceUserAccess(createdUserId, normalizedGrants);
      setPartialFailure(false);
      await onChanged?.();
      await alertSuccess("دسترسی‌های کاربر با موفقیت ذخیره شد.", "ذخیره موفق");
      onClose();
    } catch (error: unknown) {
      setPartialFailure(true);
      toastApiError(error, "خطا در ذخیره دسترسی‌ها");
    } finally {
      setSavingPermissions(false);
    }
  };

  const saveExistingPermissions = async () => {
    if (!user || !permissionsLoaded || !accessDirty || !permissionDraftValid) return;
    if (initialGrants.length > 0 && normalizedGrants.length === 0) {
      const confirmed = await confirmApp("تمام دسترسی‌های این کاربر حذف خواهد شد. آیا ادامه می‌دهید؟");
      if (!confirmed) return;
    }
    setSavingPermissions(true);
    try {
      const saved = await replaceUserAccess(user.id, normalizedGrants);
      const next = normalizeGrants(saved.grants, definitions);
      setGrants(next);
      setInitialGrants(next);
      await onChanged?.();
      await alertSuccess("دسترسی‌های کاربر با موفقیت به‌روزرسانی شد.", "ذخیره موفق");
      onClose();
    } catch (error: unknown) {
      toastApiError(error, "خطا در ذخیره دسترسی‌ها");
    } finally {
      setSavingPermissions(false);
    }
  };

  if (!isOpen) return null;
  const title = isCreate ? "ایجاد کاربر جدید" : "ویرایش کاربر";
  const description = isCreate ? "اطلاعات کاربر را ثبت کنید و در صورت نیاز دسترسی‌های او را همان ابتدا تعیین کنید." : "اطلاعات هویتی فقط برای مشاهده است؛ دسترسی‌های کاربر از تب دسترسی‌ها قابل مدیریت است.";

  return (
    <div className={appStyles.overlay} role="presentation" onMouseDown={() => void requestClose()}>
      <section className={`${appStyles.modalCard} ${appStyles.modalExtraLarge} app-modal-card`} role="dialog" aria-modal="true" aria-labelledby="user-modal-title" onMouseDown={(event) => event.stopPropagation()}>
        <header className={appStyles.header}>
          <div className={appStyles.headerCopy}><span className={appStyles.eyebrow}>مدیریت کاربران و دسترسی‌ها</span><h2 id="user-modal-title" className={appStyles.title}>{title}</h2><p className={appStyles.description}>{description}</p></div>
          <button type="button" className={appStyles.closeButton} onClick={() => void requestClose()} aria-label="بستن" disabled={isBusy}>×</button>
        </header>

        <div className={styles.tabs} role="tablist" aria-label="مراحل مدیریت کاربر">
          <button type="button" role="tab" aria-selected={activeTab === "info"} aria-controls="user-info-panel" className={styles.tab} data-active={activeTab === "info" ? "true" : "false"} onClick={() => setActiveTab("info")} disabled={createdUserId !== null || isBusy}><span className={styles.tabIndex}>۱</span>اطلاعات کاربر</button>
          <button type="button" role="tab" aria-selected={activeTab === "permissions"} aria-controls="user-permissions-panel" className={styles.tab} data-active={activeTab === "permissions" ? "true" : "false"} onClick={() => void openPermissionsTab()} disabled={isBusy && activeTab !== "permissions"}><span className={styles.tabIndex}>۲</span>دسترسی‌ها</button>
        </div>

        <div className={styles.content}>
          {activeTab === "info" ? (
            <div id="user-info-panel" role="tabpanel">
              {!isCreate ? <div className={styles.identityNotice}>در نسخه فعلی backend، endpoint عمومی برای ویرایش نام کاربری، ایمیل یا نام کامل کاربران دیگر وجود ندارد؛ بنابراین این اطلاعات فقط خواندنی هستند و هیچ درخواست ساختگی برای ویرایش هویت ارسال نمی‌شود.</div> : null}
              {createdUserId !== null ? <div className={styles.infoNotice}>کاربر ایجاد شده است. اطلاعات هویتی دیگر ارسال نمی‌شود و ادامه کار فقط روی ذخیره دسترسی‌ها انجام می‌شود.</div> : null}
              <section className={appStyles.sectionCard}>
                <div className={appStyles.gridTwo}>
                  <div className={appStyles.field}><label className={appStyles.label} htmlFor="user-username">نام کاربری <span className={appStyles.required}>*</span></label><input id="user-username" className={appStyles.input} value={username} onChange={(event) => setUsername(event.target.value)} disabled={identityLocked || isBusy} autoComplete="username" autoFocus /></div>
                  <div className={appStyles.field}><label className={appStyles.label} htmlFor="user-full-name">نام کامل</label><input id="user-full-name" className={appStyles.input} value={fullName} onChange={(event) => setFullName(event.target.value)} disabled={identityLocked || isBusy} /></div>
                  <div className={appStyles.field}><label className={appStyles.label} htmlFor="user-email">ایمیل</label><input id="user-email" className={appStyles.input} type="email" dir="ltr" value={email} onChange={(event) => setEmail(event.target.value)} disabled={identityLocked || isBusy} autoComplete="email" /></div>
                  {isCreate ? <div className={appStyles.field} /> : null}
                  {isCreate ? <><div className={appStyles.field}><label className={appStyles.label} htmlFor="user-password">رمز عبور <span className={appStyles.required}>*</span></label><input id="user-password" className={appStyles.input} type="password" value={password} onChange={(event) => setPassword(event.target.value)} disabled={identityLocked || isBusy} autoComplete="new-password" /></div><div className={appStyles.field}><label className={appStyles.label} htmlFor="user-confirm-password">تکرار رمز عبور <span className={appStyles.required}>*</span></label><input id="user-confirm-password" className={appStyles.input} type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} disabled={identityLocked || isBusy} autoComplete="new-password" /></div></> : null}
                </div>
              </section>
            </div>
          ) : (
            <div id="user-permissions-panel" role="tabpanel">
              {user ? <div className={styles.userCard}><div className={styles.avatar}>{(user.full_name || user.username).trim().charAt(0) || "U"}</div><div><div className={styles.userName}>{user.full_name || user.username}</div><div className={styles.userUsername}>{user.username}</div></div></div> : null}
              {partialFailure ? <div className={styles.partialWarning}>کاربر با موفقیت ایجاد شد، اما ذخیره دسترسی‌ها با خطا مواجه شد. کاربر دوباره ایجاد نخواهد شد؛ دکمه تلاش مجدد فقط درخواست ذخیره دسترسی‌ها را ارسال می‌کند.</div> : null}
              <PermissionEditor
                key={`${mode}-${user?.id ?? "new"}-${permissionsLoaded ? "loaded" : "loading"}`}
                definitions={definitions}
                grants={grants}
                onChange={setGrants}
                loading={loadingPermissions}
                error={permissionLoadError}
                onRetry={() => { setPermissionsLoaded(false); setPermissionLoadError(null); void loadPermissionData(true); }}
                disabled={creatingUser || savingPermissions}
                onValidityChange={setPermissionDraftValid}
              />
            </div>
          )}
        </div>

        <footer className={styles.footer}>
          <div className={styles.footerSide}>
            <button type="button" className={appStyles.secondaryAction} onClick={() => void requestClose()} disabled={isBusy}>انصراف</button>
            {activeTab === "permissions" && createdUserId === null ? <button type="button" className={appStyles.secondaryAction} onClick={() => setActiveTab("info")} disabled={isBusy}>بازگشت</button> : null}
          </div>
          <div className={styles.footerSide}>
            {creatingUser ? <span className={styles.progressText}>در حال ایجاد کاربر...</span> : null}
            {savingPermissions ? <span className={styles.progressText}>در حال ذخیره دسترسی‌ها...</span> : null}
            {isCreate && createdUserId === null && activeTab === "info" ? <><button type="button" className={styles.secondaryCreate} onClick={() => void createUser(false)} disabled={isBusy}>ایجاد بدون تعیین دسترسی</button><button type="button" className={appStyles.primaryAction} onClick={() => void openPermissionsTab()} disabled={isBusy}>ادامه و تعیین دسترسی‌ها</button></> : null}
            {isCreate && createdUserId === null && activeTab === "permissions" ? <button type="button" className={appStyles.primaryAction} onClick={() => void createUser(true)} disabled={isBusy || !permissionDraftValid}>ایجاد کاربر</button> : null}
            {isCreate && createdUserId !== null && activeTab === "permissions" ? <button type="button" className={appStyles.primaryAction} onClick={() => void retryCreatedUserPermissions()} disabled={isBusy || !permissionDraftValid}>تلاش مجدد برای ذخیره دسترسی‌ها</button> : null}
            {!isCreate && activeTab === "info" ? <button type="button" className={appStyles.primaryAction} onClick={() => void openPermissionsTab()} disabled={isBusy}>مدیریت دسترسی‌ها</button> : null}
            {!isCreate && activeTab === "permissions" ? <button type="button" className={appStyles.primaryAction} onClick={() => void saveExistingPermissions()} disabled={isBusy || !permissionsLoaded || !permissionDraftValid || !accessDirty}>ذخیره تغییرات</button> : null}
          </div>
        </footer>
      </section>
    </div>
  );
}
