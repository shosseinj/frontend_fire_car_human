// app/auth/forgot-password/page.tsx
"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Clock3,
  KeyRound,
  MailCheck,
  RotateCcw,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import AuthPageShell from "../components/AuthPageShell";
import styles from "../components/AuthPageShell.module.css";
import { alertSuccess, toastError } from "../../utils/alerts";

export default function ForgotPasswordPage() {
  const [username, setUsername] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    if (!username) {
      toastError("نام کاربری الزامی است", "خطای اعتبارسنجی");
      setError("نام کاربری الزامی است");
      return;
    }

    if (username.length < 3) {
      toastError("نام کاربری باید حداقل ۳ کاراکتر باشد", "خطای اعتبارسنجی");
      setError("نام کاربری باید حداقل ۳ کاراکتر باشد");
      return;
    }

    setIsLoading(true);
    setError("");

    window.setTimeout(() => {
      setIsLoading(false);
      setIsSubmitted(true);
      void alertSuccess("درخواست بازیابی رمز عبور ثبت شد", "ثبت موفق");
    }, 1500);
  };

  const handleUsernameChange = (event: ChangeEvent<HTMLInputElement>) => {
    setUsername(event.target.value);
    setError("");
  };

  return (
    <AuthPageShell
      variant="recovery"
      heroBadge="بازیابی امن دسترسی"
      heroTitle="بازگشت کنترل‌شده به حساب کاربری"
      heroDescription="فرایند بازیابی با همان ظاهر سازمانی صفحه ورود، تنظیمات تم سراسری و مسیر ساده و قابل فهم برای کاربر طراحی شده است."
      features={[
        {
          title: "ثبت درخواست",
          description: "ثبت شناسه حساب برای شروع فرایند",
          icon: <KeyRound size={18} />,
        },
        {
          title: "بررسی حساب",
          description: "تطبیق حساب با اطلاعات ثبت‌شده",
          icon: <ShieldCheck size={18} />,
        },
        {
          title: "ارسال راهنما",
          description: "ارسال راهنمای بازیابی به کاربر",
          icon: <MailCheck size={18} />,
        },
      ]}
    >
      <header className={styles.cardHeader}>
        <span className={styles.cardIcon} aria-hidden="true">
          {isSubmitted ? <MailCheck size={30} strokeWidth={1.8} /> : <KeyRound size={30} strokeWidth={1.8} />}
        </span>
        <div>
          <span className={styles.cardEyebrow}>ACCOUNT RECOVERY</span>
          <h2 className={styles.cardTitle}>{isSubmitted ? "درخواست ثبت شد" : "بازیابی رمز عبور"}</h2>
          <p className={styles.cardSubtitle}>
            {isSubmitted
              ? "راهنمای ادامه فرایند برای حساب شما ثبت شد."
              : "نام کاربری حساب را وارد کنید تا فرایند بازیابی آغاز شود."}
          </p>
        </div>
      </header>

      {!isSubmitted ? (
        <>
          <div className={styles.notice}>
            <Clock3 size={19} aria-hidden="true" />
            <span>
              لینک یا راهنمای بازیابی به ایمیل ثبت‌شده حساب ارسال می‌شود. برای جلوگیری از خطا، نام کاربری را دقیق وارد کنید.
            </span>
          </div>

          <form className={styles.form} onSubmit={handleSubmit} noValidate>
            <div className={styles.field}>
              <label className={styles.fieldLabel} htmlFor="username">
                <span>نام کاربری</span>
                <small>IDENTITY</small>
              </label>
              <div className={styles.inputShell}>
                <span className={styles.inputIcon} aria-hidden="true">
                  <UserRound size={20} />
                </span>
                <input
                  id="username"
                  className={`${styles.input} ${error ? styles.inputError : ""}`}
                  type="text"
                  value={username}
                  onChange={handleUsernameChange}
                  placeholder="نام کاربری خود را وارد کنید"
                  autoComplete="username"
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? "recovery-username-error" : undefined}
                />
              </div>
              {error && (
                <p id="recovery-username-error" className={styles.fieldError}>
                  {error}
                </p>
              )}
            </div>

            <button className={styles.primaryButton} type="submit" disabled={isLoading}>
              {isLoading ? (
                <>
                  <span className={styles.spinner} />
                  <span>در حال ثبت درخواست...</span>
                </>
              ) : (
                <>
                  <span>ارسال راهنمای بازیابی</span>
                  <ArrowLeft size={19} />
                </>
              )}
            </button>

            <Link className={styles.secondaryButton} href="/auth/login">
              بازگشت به صفحه ورود
            </Link>
          </form>
        </>
      ) : (
        <div className={styles.successState}>
          <span className={styles.successIcon}>
            <Check size={38} strokeWidth={2.8} />
          </span>
          <h3 className={styles.successTitle}>درخواست بازیابی ثبت شد</h3>
          <p className={styles.successDescription}>
            راهنمای بازیابی رمز عبور برای حساب <strong>{username}</strong> ثبت شد. صندوق ورودی ایمیل مرتبط با حساب را بررسی کنید.
          </p>
          <div className={styles.actionStack}>
            <button type="button" className={styles.secondaryButton} onClick={() => setIsSubmitted(false)}>
              <RotateCcw size={18} />
              ارسال مجدد درخواست
            </button>
            <Link className={styles.primaryButton} href="/auth/login">
              بازگشت به صفحه ورود
              <ArrowLeft size={19} />
            </Link>
          </div>
        </div>
      )}

      <footer className={styles.cardFooter}>
        <span>Secure Recovery</span>
        <span>Nikan Access</span>
      </footer>
    </AuthPageShell>
  );
}
