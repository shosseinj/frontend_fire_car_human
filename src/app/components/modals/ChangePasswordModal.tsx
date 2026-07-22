// src/app/components/modals/ChangePasswordModal.tsx
"use client";
import React, { useState } from "react";
import styles from "./AppModal.module.css";
import { toastApiError, toastError } from "../../utils/alerts";

type ChangePasswordModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (formData: {
    old_password: string;
    new_password: string;
    confirm_new_password: string;
  }) => Promise<boolean | void>;
};

const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
}) => {

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const resetForm = () => {
    setOldPassword("");
    setNewPassword("");
    setConfirmNewPassword("");
  };


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!oldPassword.trim()) {
      toastError("رمز عبور فعلی الزامی است", "خطای اعتبارسنجی");
      return;
    }
    if (!newPassword.trim()) {
      toastError("رمز عبور جدید الزامی است", "خطای اعتبارسنجی");
      return;
    }
    if (newPassword.length < 8) {
      toastError("رمز عبور جدید باید حداقل ۸ کاراکتر باشد", "خطای اعتبارسنجی");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      toastError("رمز عبور جدید و تکرار آن مطابقت ندارند", "خطای اعتبارسنجی");
      return;
    }
    if (oldPassword === newPassword) {
      toastError(
        "رمز عبور جدید نمی‌تواند با رمز عبور فعلی یکسان باشد",
        "خطای اعتبارسنجی",
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const success = await onSubmit({
        old_password: oldPassword,
        new_password: newPassword,
        confirm_new_password: confirmNewPassword,
      });

      if (success !== false) {
        resetForm();
        onClose();
      }
    } catch (err: unknown) {
      toastApiError(err, "خطا در تغییر رمز عبور");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

return (
    <div className={styles.overlay} role="presentation" onMouseDown={onClose}>
      <section className={`${styles.modalCard} ${styles.modalSmall} app-modal-card`} role="dialog" aria-modal="true" aria-labelledby="password-modal-title" onMouseDown={(event) => event.stopPropagation()}>
        <header className={styles.header}>
          <div className={styles.headerCopy}>
            <span className={styles.eyebrow}>امنیت حساب</span>
            <h2 id="password-modal-title" className={styles.title}>تغییر رمز عبور</h2>
            <p className={styles.description}>رمز جدید باید حداقل ۸ کاراکتر داشته باشد و با رمز فعلی متفاوت باشد.</p>
          </div>
          <button type="button" className={styles.closeButton} onClick={onClose} aria-label="بستن">×</button>
        </header>
        <form className={styles.form} onSubmit={handleSubmit}>
          <section className={styles.sectionCard}>
            <div className={styles.fieldsList}>
              <div className={styles.field}><label className={styles.label} htmlFor="old-password">رمز عبور فعلی <span className={styles.required}>*</span></label><input id="old-password" className={styles.input} type="password" value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} disabled={isSubmitting} autoComplete="current-password" autoFocus /></div>
              <div className={styles.field}><label className={styles.label} htmlFor="new-password">رمز عبور جدید <span className={styles.required}>*</span></label><input id="new-password" className={styles.input} type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} disabled={isSubmitting} autoComplete="new-password" /></div>
              <div className={styles.field}><label className={styles.label} htmlFor="confirm-password">تکرار رمز عبور جدید <span className={styles.required}>*</span></label><input id="confirm-password" className={styles.input} type="password" value={confirmNewPassword} onChange={(e) => setConfirmNewPassword(e.target.value)} disabled={isSubmitting} autoComplete="new-password" /></div>
            </div>
          </section>
          <footer className={styles.footer}>
            <button type="button" className={styles.secondaryAction} onClick={onClose} disabled={isSubmitting}>انصراف</button>
            <button type="submit" className={styles.primaryAction} disabled={isSubmitting}>{isSubmitting ? "در حال تغییر..." : "تغییر رمز عبور"}</button>
          </footer>
        </form>
      </section>
    </div>
  );
};

export default ChangePasswordModal;
