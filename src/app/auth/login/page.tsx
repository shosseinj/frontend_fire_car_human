// app/auth/login/page.tsx
"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Fingerprint,
  LockKeyhole,
  Network,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import AuthPageShell from "../components/AuthPageShell";
import styles from "../components/AuthPageShell.module.css";
import { useAuth } from "../../providers/AuthProvider";
import { toastError } from "../../utils/alerts";

export default function LoginPage() {
  const router = useRouter();
  const { login, user, isLoading: authLoading } = useAuth();

  const [formData, setFormData] = useState({
    username: "superadmin",
    password: "SuperAdmin123!",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (user) router.push("/");
  }, [user, router]);

  const loading = isLoading || authLoading;

  const validateForm = () => {
    const nextErrors: Record<string, string> = {};

    if (!formData.username) {
      nextErrors.username = "نام کاربری الزامی است";
    } else if (formData.username.length < 3) {
      nextErrors.username = "نام کاربری باید حداقل ۳ کاراکتر باشد";
    }

    if (!formData.password) {
      nextErrors.password = "رمز عبور الزامی است";
    } else if (formData.password.length < 8) {
      nextErrors.password = "رمز عبور باید حداقل ۸ کاراکتر باشد";
    }

    return nextErrors;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    const nextErrors = validateForm();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toastError(Object.values(nextErrors)[0], "خطای اعتبارسنجی");
      return;
    }

    setIsLoading(true);
    setErrors({});

    try {
      const success = await login(formData.username, formData.password);

      if (success) {
        router.push("/");
      } else {
        toastError("نام کاربری یا رمز عبور اشتباه است", "خطا");
        setErrors({ form: "نام کاربری یا رمز عبور اشتباه است" });
      }
    } catch {
      toastError("خطایی رخ داد. لطفاً دوباره تلاش کنید.", "خطا");
      setErrors({ form: "خطایی رخ داد. لطفاً دوباره تلاش کنید." });
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));

    if (errors[name] || errors.form) {
      setErrors((current) => {
        const next = { ...current };
        delete next[name];
        delete next.form;
        return next;
      });
    }
  };

  return (
    <AuthPageShell
      variant="login"
      heroBadge="ورود امن سازمانی"
      heroTitle="دسترسی سریع، روشن و قابل اعتماد"
      heroDescription="درگاه ورود سامانه با تم سراسری، رنگ انتخابی کاربر و استانداردهای رابط سازمانی هماهنگ شده است؛ بدون افکت‌های شلوغ و با تمرکز کامل روی ورود سریع."
      features={[
        {
          title: "نشست امن",
          description: "اعتبارسنجی و مدیریت نشست کاربر",
          icon: <ShieldCheck size={18} />,
        },
        {
          title: "کنترل هویت",
          description: "ورود با دسترسی‌های تعریف‌شده سامانه",
          icon: <Fingerprint size={18} />,
        },
        {
          title: "اتصال پایدار",
          description: "هماهنگ با سرویس‌های فعال فرانت",
          icon: <Network size={18} />,
        },
      ]}
    >
      <header className={styles.cardHeader}>
        <span className={styles.cardIcon} aria-hidden="true">
          <LockKeyhole size={30} strokeWidth={1.8} />
        </span>
        <div>
          <span className={styles.cardEyebrow}>NIKAN ACCESS</span>
          <h2 className={styles.cardTitle}>ورود به سامانه</h2>
          <p className={styles.cardSubtitle}>برای ادامه، اطلاعات حساب سازمانی خود را وارد کنید.</p>
        </div>
      </header>

      <div className={styles.securityStrip} aria-label="ویژگی‌های امنیتی">
        <div className={styles.securityItem}>
          <strong>نشست محافظت‌شده</strong>
          <span>Secure session</span>
        </div>
        <div className={styles.securityItem}>
          <strong>کنترل دسترسی</strong>
          <span>Role based access</span>
        </div>
        <div className={styles.securityItem}>
          <strong>ثبت رویداد</strong>
          <span>Auditable login</span>
        </div>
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
              className={`${styles.input} ${errors.username ? styles.inputError : ""}`}
              type="text"
              name="username"
              value={formData.username}
              onChange={handleChange}
              placeholder="نام کاربری خود را وارد کنید"
              autoComplete="username"
              aria-invalid={Boolean(errors.username)}
              aria-describedby={errors.username ? "username-error" : undefined}
            />
          </div>
          {errors.username && (
            <p id="username-error" className={styles.fieldError}>
              {errors.username}
            </p>
          )}
        </div>

        <div className={styles.field}>
          <label className={styles.fieldLabel} htmlFor="password">
            <span>رمز عبور</span>
            <small>PASSWORD</small>
          </label>
          <div className={styles.inputShell}>
            <span className={styles.inputIcon} aria-hidden="true">
              <LockKeyhole size={20} />
            </span>
            <input
              id="password"
              className={`${styles.input} ${styles.inputWithAction} ${errors.password ? styles.inputError : ""}`}
              type={showPassword ? "text" : "password"}
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="رمز عبور خود را وارد کنید"
              autoComplete="current-password"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "password-error" : undefined}
            />
            <button
              type="button"
              className={styles.inputAction}
              onClick={() => setShowPassword((current) => !current)}
              aria-label={showPassword ? "مخفی کردن رمز عبور" : "نمایش رمز عبور"}
            >
              {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>
          {errors.password && (
            <p id="password-error" className={styles.fieldError}>
              {errors.password}
            </p>
          )}
        </div>

        <div className={styles.optionsRow}>
          <label className={styles.remember}>
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(event: ChangeEvent<HTMLInputElement>) => setRememberMe(event.target.checked)}
            />
            <span>مرا به خاطر بسپار</span>
          </label>

          <Link className={styles.inlineLink} href="/auth/forgot-password">
            رمز عبور را فراموش کرده‌اید؟
          </Link>
        </div>

        {errors.form && (
          <div className={styles.formError} role="alert">
            {errors.form}
          </div>
        )}

        <button className={styles.primaryButton} type="submit" disabled={loading}>
          {loading ? (
            <>
              <span className={styles.spinner} />
              <span>در حال بررسی دسترسی...</span>
            </>
          ) : (
            <>
              <span>ورود به حساب</span>
              <ArrowLeft size={19} />
            </>
          )}
        </button>
      </form>

      <footer className={styles.cardFooter}>
        <span>Enterprise Security</span>
        <span>
          <CheckCircle2 size={16} /> سامانه نیکان
        </span>
      </footer>
    </AuthPageShell>
  );
}
