"use client";
import React, { useState } from "react";
import styles from "./AppModal.module.css";
import { toastApiError, toastError } from "../../utils/alerts";
import ComboBox from "../ui/ComboBox";

type UserSubmitData = {
  username: string;
  email: string;
  password: string;
  confirm_password: string;
  full_name: string;
  role: "user" | "admin" | "superadmin";
};

type UserModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (formData: UserSubmitData) => Promise<boolean | void>;
};

const UserModal: React.FC<UserModalProps> = ({ isOpen, onClose, onSubmit }) => {

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<"user" | "admin" | "superadmin">("user");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const resetForm = () => {
    setUsername("");
    setEmail("");
    setPassword("");
    setConfirmPassword("");
    setFullName("");
    setRole("user");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !email.trim() || !password.trim()) {
      toastError("نام کاربری، ایمیل و رمز عبور الزامی است", "خطای اعتبارسنجی");
      return;
    }
    if (password.length < 8) {
      toastError("رمز عبور باید حداقل ۸ کاراکتر باشد", "خطای اعتبارسنجی");
      return;
    }
    if (password !== confirmPassword) {
      toastError("رمز عبور و تکرار آن مطابقت ندارند", "خطای اعتبارسنجی");
      return;
    }

    setIsSubmitting(true);
    try {
      const success = await onSubmit({
        username: username.trim(),
        email: email.trim(),
        password,
        confirm_password: confirmPassword,
        full_name: fullName.trim(),
        role,
      });

      if (success !== false) {
        resetForm();
        onClose();
      }
    } catch (err: unknown) {
      toastApiError(err, "خطا در ثبت کاربر");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

return (
    <div className={styles.overlay} role="presentation" onMouseDown={onClose}>
      <section className={`${styles.modalCard} ${styles.modalMedium} app-modal-card`} role="dialog" aria-modal="true" aria-labelledby="user-modal-title" onMouseDown={(event) => event.stopPropagation()}>
        <header className={styles.header}><div className={styles.headerCopy}><span className={styles.eyebrow}>مدیریت کاربران</span><h2 id="user-modal-title" className={styles.title}>ایجاد کاربر جدید</h2><p className={styles.description}>اطلاعات هویتی، دسترسی و رمز عبور کاربر را ثبت کنید.</p></div><button type="button" className={styles.closeButton} onClick={onClose} aria-label="بستن">×</button></header>
        <form className={styles.form} onSubmit={handleSubmit}>
          <section className={styles.sectionCard}><div className={styles.gridTwo}>
            <div className={styles.field}><label className={styles.label} htmlFor="user-username">نام کاربری <span className={styles.required}>*</span></label><input id="user-username" className={styles.input} value={username} onChange={(e) => setUsername(e.target.value)} disabled={isSubmitting} autoComplete="username" autoFocus /></div>
            <div className={styles.field}><label className={styles.label} htmlFor="user-full-name">نام کامل</label><input id="user-full-name" className={styles.input} value={fullName} onChange={(e) => setFullName(e.target.value)} disabled={isSubmitting} /></div>
            <div className={styles.field}><label className={styles.label} htmlFor="user-email">ایمیل <span className={styles.required}>*</span></label><input id="user-email" className={styles.input} type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} disabled={isSubmitting} autoComplete="email" /></div>
            <div className={styles.field}><label className={styles.label} htmlFor="user-role">نقش</label><ComboBox<"user" | "admin" | "superadmin"> id="user-role" options={[{ value: "user", label: "کاربر" }, { value: "admin", label: "مدیر" }, { value: "superadmin", label: "سوپرادمین" }]} value={role} onChange={setRole} disabled={isSubmitting} searchable={false} ariaLabel="نقش کاربر" /></div>
            <div className={styles.field}><label className={styles.label} htmlFor="user-password">رمز عبور <span className={styles.required}>*</span></label><input id="user-password" className={styles.input} type="password" value={password} onChange={(e) => setPassword(e.target.value)} disabled={isSubmitting} autoComplete="new-password" /></div>
            <div className={styles.field}><label className={styles.label} htmlFor="user-confirm-password">تکرار رمز عبور <span className={styles.required}>*</span></label><input id="user-confirm-password" className={styles.input} type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} disabled={isSubmitting} autoComplete="new-password" /></div>
          </div></section>
          <footer className={styles.footer}><button type="button" className={styles.secondaryAction} onClick={onClose} disabled={isSubmitting}>انصراف</button><button type="submit" className={styles.primaryAction} disabled={isSubmitting}>{isSubmitting ? "در حال ثبت..." : "ایجاد کاربر"}</button></footer>
        </form>
      </section>
    </div>
  );
};

export default UserModal;
