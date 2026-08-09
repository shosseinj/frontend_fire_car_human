// src/app/profile/page.tsx
"use client";

import { useState, useEffect, useRef } from "react";
import {
  AtSign,
  Camera,
  CheckCircle2,
  FileText,
  Globe2,
  KeyRound,
  Loader2,
  LockKeyhole,
  Mail,
  MapPin,
  Pencil,
  Save,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import { useAuth } from "../providers/AuthProvider";
import { useTheme } from "../providers/ThemeProvider";
import ProtectedRoute from "../components/auth/ProtectedRoute";
import Layout from "../components/layout/Layout";
import { alertSuccess, toastError } from "../utils/alerts";

export default function ProfilePage() {
  return (
    <ProtectedRoute>
      <ProfileContent />
    </ProtectedRoute>
  );
}

function ProfileContent() {
  const {
    user,
    updateUser,
    changePassword,
    isLoading: authLoading,
  } = useAuth();
  const { theme } = useTheme();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<"info" | "password">("info");
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    full_name: "", // Changed from fullName
    bio: "",
    location: "",
    website: "",
    profilePicture: "",
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>(
    {},
  );
  const [avatarColor, setAvatarColor] = useState("");

  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        username: user.username || "",
        email: user.email || "",
        full_name: user.full_name || "", // Changed from fullName
        profilePicture: user.profilePicture || "",
        // Note: bio, location, and website are removed from mapping because they don't exist in your backend User model
      }));
    }
  }, [user]);

  useEffect(() => {
    if (user?.username) {
      const colors = [
        "var(--accent)",
        "#ef4444",
        "#10b981",
        "#f59e0b",
        "var(--accent-2)",
        "#ec4899",
        "#06b6d4",
      ];
      const index = user.username.length % colors.length;
      setAvatarColor(colors[index]);
    }
  }, [user?.username]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setPasswordData((prev) => ({ ...prev, [name]: value }));
    if (passwordErrors[name]) {
      setPasswordErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const handleProfilePictureUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      // فرمت‌های مجاز برای عکس
      const allowedFormats = [
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/gif",
        "image/webp",
        "image/bmp",
      ];

      // بررسی فرمت فایل
      if (!allowedFormats.includes(file.type)) {
        toastError(
          "فرمت فایل نامعتبر است. فقط فرمت‌های JPG, PNG, GIF, WEBP, BMP مجاز هستند",
          "خطای اعتبارسنجی",
        );
        setErrors((prev) => ({
          ...prev,
          profilePicture:
            "فرمت فایل نامعتبر است. فقط فرمت‌های JPG, PNG, GIF, WEBP, BMP مجاز هستند",
        }));
        return;
      }

      // بررسی سایز فایل (مثلاً حداکثر 5 مگابایت)
      const maxSize = 5 * 1024 * 1024; // 5MB
      if (file.size > maxSize) {
        toastError("حجم فایل بیشتر از 5 مگابایت است", "خطای اعتبارسنجی");
        setErrors((prev) => ({
          ...prev,
          profilePicture: "حجم فایل بیشتر از 5 مگابایت است",
        }));
        return;
      }

      // پاک کردن خطا اگر بود
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors.profilePicture;
        return newErrors;
      });

      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData((prev) => ({
          ...prev,
          profilePicture: reader.result as string,
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.username) {
      newErrors.username = "نام کاربری الزامی است";
    } else if (formData.username.length < 3) {
      newErrors.username = "حداقل ۳ کاراکتر";
    }

    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "ایمیل نامعتبر";
    }

    if (
      formData.website &&
      !/^https?:\/\/(?:www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b(?:[-a-zA-Z0-9()@:%_\+.~#?&\/=]*)$/.test(
        formData.website,
      )
    ) {
      newErrors.website = "آدرس نامعتبر";
    }

    return newErrors;
  };

  const validatePassword = () => {
    const newErrors: Record<string, string> = {};

    if (!passwordData.currentPassword) {
      newErrors.currentPassword = "رمز فعلی الزامی است";
    }

    if (!passwordData.newPassword) {
      newErrors.newPassword = "رمز جدید الزامی است";
    } else if (passwordData.newPassword.length < 8) {
      newErrors.newPassword = "حداقل ۸ کاراکتر";
    } else if (!/[A-Z]/.test(passwordData.newPassword)) {
      newErrors.newPassword = "حداقل یک حرف بزرگ";
    } else if (!/[a-z]/.test(passwordData.newPassword)) {
      newErrors.newPassword = "حداقل یک حرف کوچک";
    } else if (!/[0-9]/.test(passwordData.newPassword)) {
      newErrors.newPassword = "حداقل یک عدد";
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      newErrors.confirmPassword = "رمزها مطابقت ندارند";
    }

    return newErrors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors = validateForm();
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      toastError(Object.values(newErrors)[0], "خطای اعتبارسنجی");
      return;
    }

    setIsLoading(true);
    setErrors({});
    try {
      // Assuming you add a PUT /auth/me endpoint in FastAPI to update profile
      const success = await updateUser({
        full_name: formData.full_name,
        email: formData.email,
        // Add other fields as your backend supports them
      });

      if (success) {
        setIsEditing(false);
        await alertSuccess("پروفایل با موفقیت به‌روزرسانی شد", "ذخیره موفق");
      } else {
        toastError("خطا در به‌روزرسانی", "خطا");
        setErrors({ form: "خطا در به‌روزرسانی" });
      }
    } catch (error) {
      toastError("خطایی رخ داد", "خطا");
      setErrors({ form: "خطایی رخ داد" });
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors = validatePassword();
    if (Object.keys(newErrors).length > 0) {
      setPasswordErrors(newErrors);
      toastError(Object.values(newErrors)[0], "خطای اعتبارسنجی");
      return;
    }

    setIsLoading(true);
    setPasswordErrors({});
    try {
      const success = await changePassword(
        passwordData.currentPassword,
        passwordData.newPassword,
      );

      if (success) {
        setPasswordData({
          currentPassword: "",
          newPassword: "",
          confirmPassword: "",
        });
        await alertSuccess("رمز عبور با موفقیت تغییر کرد", "ذخیره موفق");
      } else {
        toastError("رمز فعلی اشتباه است یا خطایی رخ داد", "خطا");
        setPasswordErrors({
          currentPassword: "رمز فعلی اشتباه است یا خطایی رخ داد",
        });
      }
    } catch (error) {
      toastError("خطایی رخ داد", "خطا");
      setPasswordErrors({ form: "خطایی رخ داد" });
    } finally {
      setIsLoading(false);
    }
  };

  const fieldClassName = (field?: string) =>
    ["profile-field", field && errors[field] ? "is-invalid" : ""]
      .filter(Boolean)
      .join(" ");

  const passwordFieldClassName = (field?: string) =>
    ["profile-field", field && passwordErrors[field] ? "is-invalid" : ""]
      .filter(Boolean)
      .join(" ");

  return (
    <Layout
      title="پنل کاربری"
      subtitle="مدیریت حساب کاربری و اطلاعات شخصی"
      showHeader={true}
      showFooter={false}
      fullWidth={true}
    >
      <style>{`
        @keyframes profileFadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes profileSpin {
          to { transform: rotate(360deg); }
        }

        .profile-page {
          --profile-bg: #f6f8fb;
          --profile-card: rgba(255, 255, 255, .94);
          --profile-card-strong: #ffffff;
          --profile-text: #162033;
          --profile-muted: #697586;
          --profile-soft: #f5f7fa;
          --profile-soft-2: #eef2f6;
          --profile-border: rgba(15, 23, 42, .09);
          --profile-danger: #dc2626;
          --profile-danger-soft: rgba(220, 38, 38, .08);
          --profile-shadow: 0 18px 48px rgba(15, 23, 42, .08);
          min-height: 100%;
          color: var(--profile-text);
          background:
            radial-gradient(circle at 85% 0%, rgba(var(--accent-rgb), .10), transparent 31rem),
            linear-gradient(180deg, rgba(var(--accent-rgb), .025), transparent 18rem),
            var(--profile-bg);
        }

        .profile-page[data-theme="dark"] {
          --profile-bg: #0d1119;
          --profile-card: rgba(20, 27, 39, .92);
          --profile-card-strong: #151c28;
          --profile-text: #f2f5f9;
          --profile-muted: #9aa7b8;
          --profile-soft: rgba(255, 255, 255, .045);
          --profile-soft-2: rgba(255, 255, 255, .065);
          --profile-border: rgba(255, 255, 255, .085);
          --profile-danger: #fb7185;
          --profile-danger-soft: rgba(251, 113, 133, .10);
          --profile-shadow: 0 22px 52px rgba(0, 0, 0, .30);
        }

        .profile-scroll {
          height: 100%;
          overflow-y: auto;
          padding: 18px 22px 28px;
          scrollbar-width: thin;
        }

        .profile-shell {
          width: min(1120px, 100%);
          margin: 0 auto;
          animation: profileFadeIn .28s ease-out;
        }

        .profile-hero {
          position: relative;
          overflow: hidden;
          display: grid;
          grid-template-columns: auto minmax(0, 1fr) auto;
          gap: 22px;
          align-items: center;
          padding: 26px;
          border: 1px solid var(--profile-border);
          border-radius: 24px;
          background: var(--profile-card);
          box-shadow: var(--profile-shadow);
          backdrop-filter: blur(18px);
        }

        .profile-hero::before {
          content: "";
          position: absolute;
          inset: 0 auto 0 0;
          width: 5px;
          background: var(--accent-gradient);
        }

        .profile-avatar-wrap {
          position: relative;
          width: 104px;
          height: 104px;
          flex: 0 0 auto;
        }

        .profile-avatar,
        .profile-avatar-fallback {
          width: 104px;
          height: 104px;
          border-radius: 24px;
          border: 1px solid rgba(var(--accent-rgb), .28);
          box-shadow:
            0 12px 26px rgba(var(--accent-rgb), .16),
            inset 0 0 0 4px rgba(255, 255, 255, .10);
        }

        .profile-avatar {
          object-fit: cover;
          display: block;
        }

        .profile-avatar-fallback {
          display: grid;
          place-items: center;
          background: linear-gradient(135deg, var(--profile-avatar-color), var(--accent-2));
          color: #fff;
          font-size: 2.35rem;
          font-weight: 800;
          letter-spacing: -.04em;
        }

        .profile-camera-button {
          position: absolute;
          left: -6px;
          bottom: -6px;
          width: 36px;
          height: 36px;
          display: grid;
          place-items: center;
          border: 3px solid var(--profile-card-strong);
          border-radius: 12px;
          background: var(--accent-gradient);
          color: #fff;
          cursor: pointer;
          box-shadow: 0 8px 20px rgba(var(--accent-rgb), .24);
          transition: transform .16s ease, box-shadow .16s ease;
        }

        .profile-camera-button:hover {
          transform: translateY(-2px);
          box-shadow: 0 10px 24px rgba(var(--accent-rgb), .34);
        }

        .profile-identity {
          min-width: 0;
        }

        .profile-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          margin-bottom: 7px;
          color: var(--accent);
          font-size: .75rem;
          font-weight: 750;
        }

        .profile-name {
          margin: 0;
          color: var(--profile-text);
          font-size: clamp(1.35rem, 2.2vw, 1.8rem);
          font-weight: 800;
          line-height: 1.45;
        }

        .profile-username {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          margin: 5px 0 0;
          color: var(--profile-muted);
          font-size: .84rem;
          direction: ltr;
        }

        .profile-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 14px;
        }

        .profile-meta-chip {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          min-height: 30px;
          padding: 5px 10px;
          border: 1px solid var(--profile-border);
          border-radius: 999px;
          background: var(--profile-soft);
          color: var(--profile-muted);
          font-size: .75rem;
          font-weight: 600;
        }

        .profile-edit-button,
        .profile-primary-button,
        .profile-secondary-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          min-height: 42px;
          padding: 9px 16px;
          border-radius: 12px;
          font: inherit;
          font-size: .82rem;
          font-weight: 750;
          cursor: pointer;
          transition: transform .16s ease, box-shadow .16s ease, background .16s ease, border-color .16s ease;
        }

        .profile-edit-button,
        .profile-primary-button {
          border: 0;
          background: var(--accent-gradient);
          color: #fff;
          box-shadow: 0 8px 20px rgba(var(--accent-rgb), .20);
        }

        .profile-edit-button:hover:not(:disabled),
        .profile-primary-button:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 10px 26px rgba(var(--accent-rgb), .28);
        }

        .profile-secondary-button {
          border: 1px solid var(--profile-border);
          background: var(--profile-soft);
          color: var(--profile-text);
        }

        .profile-secondary-button:hover:not(:disabled) {
          border-color: rgba(var(--accent-rgb), .28);
          background: rgba(var(--accent-rgb), .07);
        }

        .profile-edit-button:disabled,
        .profile-primary-button:disabled,
        .profile-secondary-button:disabled {
          opacity: .58;
          cursor: not-allowed;
          transform: none;
          box-shadow: none;
        }

        .profile-avatar-error {
          grid-column: 1 / -1;
          margin: -8px 0 0;
          color: var(--profile-danger);
          font-size: .75rem;
        }

        .profile-tabs {
          display: inline-flex;
          gap: 4px;
          margin: 18px 0;
          padding: 5px;
          border: 1px solid var(--profile-border);
          border-radius: 14px;
          background: var(--profile-card);
          box-shadow: 0 8px 22px rgba(15, 23, 42, .04);
        }

        .profile-tab {
          position: relative;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          min-height: 40px;
          padding: 8px 15px;
          border: 0;
          border-radius: 10px;
          background: transparent;
          color: var(--profile-muted);
          font: inherit;
          font-size: .81rem;
          font-weight: 700;
          cursor: pointer;
          transition: background .16s ease, color .16s ease, box-shadow .16s ease;
        }

        .profile-tab:hover {
          color: var(--profile-text);
          background: var(--profile-soft);
        }

        .profile-tab.is-active {
          background: rgba(var(--accent-rgb), .10);
          color: var(--accent);
          box-shadow: inset 0 0 0 1px rgba(var(--accent-rgb), .14);
        }

        .profile-content-card {
          border: 1px solid var(--profile-border);
          border-radius: 22px;
          background: var(--profile-card);
          box-shadow: var(--profile-shadow);
          overflow: hidden;
          backdrop-filter: blur(18px);
        }

        .profile-card-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 18px;
          padding: 20px 22px;
          border-bottom: 1px solid var(--profile-border);
          background:
            linear-gradient(180deg, rgba(var(--accent-rgb), .035), transparent),
            var(--profile-card);
        }

        .profile-card-title {
          display: flex;
          gap: 11px;
          align-items: flex-start;
        }

        .profile-card-icon {
          width: 38px;
          height: 38px;
          display: grid;
          place-items: center;
          flex: 0 0 auto;
          border: 1px solid rgba(var(--accent-rgb), .16);
          border-radius: 12px;
          background: rgba(var(--accent-rgb), .09);
          color: var(--accent);
        }

        .profile-card-title h2 {
          margin: 0;
          color: var(--profile-text);
          font-size: 1rem;
          font-weight: 800;
        }

        .profile-card-title p {
          margin: 4px 0 0;
          color: var(--profile-muted);
          font-size: .76rem;
          line-height: 1.8;
        }

        .profile-card-badge {
          flex: 0 0 auto;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 5px 9px;
          border-radius: 999px;
          background: var(--profile-soft);
          color: var(--profile-muted);
          font-size: .72rem;
          font-weight: 650;
        }

        .profile-card-body {
          padding: 22px;
        }

        .profile-alert {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 18px;
          padding: 10px 12px;
          border: 1px solid rgba(220, 38, 38, .20);
          border-radius: 11px;
          background: var(--profile-danger-soft);
          color: var(--profile-danger);
          font-size: .78rem;
          font-weight: 650;
        }

        .profile-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 17px;
        }

        .profile-field-group {
          min-width: 0;
        }

        .profile-field-group.is-wide {
          grid-column: 1 / -1;
        }

        .profile-label {
          display: flex;
          align-items: center;
          gap: 7px;
          margin-bottom: 7px;
          color: var(--profile-text);
          font-size: .78rem;
          font-weight: 700;
        }

        .profile-label svg {
          color: var(--profile-muted);
        }

        .profile-required {
          color: var(--profile-danger);
        }

        .profile-field {
          width: 100%;
          min-height: 43px;
          padding: 10px 12px;
          border: 1px solid var(--profile-border);
          border-radius: 11px;
          outline: 0;
          background: var(--profile-card-strong);
          color: var(--profile-text);
          font: inherit;
          font-size: .82rem;
          transition: border-color .16s ease, box-shadow .16s ease, background .16s ease;
        }

        textarea.profile-field {
          min-height: 104px;
          resize: vertical;
          line-height: 1.9;
        }

        .profile-field:focus {
          border-color: rgba(var(--accent-rgb), .58);
          box-shadow: 0 0 0 3px rgba(var(--accent-rgb), .10);
        }

        .profile-field:disabled {
          cursor: not-allowed;
          background: var(--profile-soft);
          color: var(--profile-muted);
        }

        .profile-field.is-invalid {
          border-color: rgba(220, 38, 38, .52);
          box-shadow: 0 0 0 3px rgba(220, 38, 38, .07);
        }

        .profile-error-text {
          margin: 5px 2px 0;
          color: var(--profile-danger);
          font-size: .72rem;
        }

        .profile-hint {
          margin: 5px 2px 0;
          color: var(--profile-muted);
          font-size: .69rem;
          line-height: 1.7;
        }

        .profile-form-actions {
          display: flex;
          justify-content: flex-end;
          gap: 9px;
          margin-top: 22px;
          padding-top: 18px;
          border-top: 1px solid var(--profile-border);
        }

        .profile-password-layout {
          display: grid;
          grid-template-columns: minmax(220px, .72fr) minmax(0, 1.28fr);
          gap: 22px;
          align-items: start;
        }

        .profile-security-panel {
          position: sticky;
          top: 12px;
          padding: 18px;
          border: 1px solid var(--profile-border);
          border-radius: 16px;
          background:
            linear-gradient(145deg, rgba(var(--accent-rgb), .08), transparent 70%),
            var(--profile-soft);
        }

        .profile-security-icon {
          width: 44px;
          height: 44px;
          display: grid;
          place-items: center;
          margin-bottom: 14px;
          border-radius: 13px;
          background: rgba(var(--accent-rgb), .12);
          color: var(--accent);
        }

        .profile-security-panel h3 {
          margin: 0 0 6px;
          color: var(--profile-text);
          font-size: .92rem;
          font-weight: 800;
        }

        .profile-security-panel p {
          margin: 0;
          color: var(--profile-muted);
          font-size: .73rem;
          line-height: 1.9;
        }

        .profile-security-points {
          display: grid;
          gap: 9px;
          margin-top: 16px;
        }

        .profile-security-point {
          display: flex;
          align-items: flex-start;
          gap: 7px;
          color: var(--profile-muted);
          font-size: .71rem;
          line-height: 1.7;
        }

        .profile-security-point svg {
          margin-top: 2px;
          color: var(--accent);
          flex: 0 0 auto;
        }

        .profile-password-form {
          display: grid;
          gap: 16px;
        }

        .profile-password-submit {
          margin-top: 4px;
          justify-self: end;
          min-width: 170px;
        }

        .profile-loading-icon {
          animation: profileSpin .8s linear infinite;
        }

        @media (max-width: 760px) {
          .profile-scroll {
            padding: 12px 12px 22px;
          }

          .profile-hero {
            grid-template-columns: auto minmax(0, 1fr);
            padding: 18px;
            gap: 15px;
          }

          .profile-hero-action {
            grid-column: 1 / -1;
            width: 100%;
          }

          .profile-edit-button {
            width: 100%;
          }

          .profile-avatar-wrap,
          .profile-avatar,
          .profile-avatar-fallback {
            width: 82px;
            height: 82px;
          }

          .profile-avatar-fallback {
            font-size: 1.9rem;
            border-radius: 20px;
          }

          .profile-avatar {
            border-radius: 20px;
          }

          .profile-tabs {
            display: grid;
            grid-template-columns: 1fr 1fr;
            width: 100%;
          }

          .profile-tab {
            justify-content: center;
          }

          .profile-grid,
          .profile-password-layout {
            grid-template-columns: 1fr;
          }

          .profile-security-panel {
            position: static;
          }

          .profile-card-header {
            padding: 17px;
          }

          .profile-card-body {
            padding: 17px;
          }

          .profile-form-actions {
            flex-direction: column;
          }

          .profile-form-actions button,
          .profile-password-submit {
            width: 100%;
          }
        }

        @media (max-width: 480px) {
          .profile-hero {
            grid-template-columns: 1fr;
            text-align: center;
          }

          .profile-avatar-wrap {
            margin: 0 auto;
          }

          .profile-meta {
            justify-content: center;
          }

          .profile-username {
            justify-content: center;
          }

          .profile-card-badge {
            display: none;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .profile-shell,
          .profile-camera-button,
          .profile-edit-button,
          .profile-primary-button,
          .profile-secondary-button {
            animation: none !important;
            transition: none !important;
          }
        }
      `}</style>

      <main className="profile-page" data-theme={theme} dir="rtl">
        <div className="profile-scroll">
          <div className="profile-shell">
            <section className="profile-hero">
              <div className="profile-avatar-wrap">
                {formData.profilePicture ? (
                  <img
                    src={formData.profilePicture}
                    decoding="async"
                    alt="تصویر پروفایل"
                    className="profile-avatar"
                  />
                ) : (
                  <div
                    className="profile-avatar-fallback"
                    style={{
                      ["--profile-avatar-color" as string]:
                        avatarColor || "var(--accent)",
                    }}
                    aria-label="تصویر پیش‌فرض پروفایل"
                  >
                    {user?.full_name?.charAt(0) ||
                      user?.username?.charAt(0) ||
                      "ک"}
                  </div>
                )}

                <button
                  type="button"
                  className="profile-camera-button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="انتخاب تصویر پروفایل"
                  title="تغییر تصویر پروفایل"
                >
                  <Camera size={16} />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/gif,image/webp,image/bmp"
                  onChange={handleProfilePictureUpload}
                  style={{ display: "none" }}
                />
              </div>

              <div className="profile-identity">
                <span className="profile-eyebrow">
                  <UserRound size={14} />
                  حساب کاربری
                </span>
                <h1 className="profile-name">
                  {user?.full_name || user?.username || "کاربر"}
                </h1>
                <p className="profile-username">
                  <AtSign size={14} />
                  {user?.username}
                </p>

                <div className="profile-meta">
                  {user?.email && (
                    <span className="profile-meta-chip">
                      <Mail size={13} />
                      {user.email}
                    </span>
                  )}
                  {formData.location && (
                    <span className="profile-meta-chip">
                      <MapPin size={13} />
                      {formData.location}
                    </span>
                  )}
                  <span className="profile-meta-chip">
                    <ShieldCheck size={13} />
                    پروفایل محافظت‌شده
                  </span>
                </div>
              </div>

              <div className="profile-hero-action">
                {activeTab === "info" && !isEditing && (
                  <button
                    type="button"
                    className="profile-edit-button"
                    onClick={() => setIsEditing(true)}
                  >
                    <Pencil size={15} />
                    ویرایش پروفایل
                  </button>
                )}
              </div>

              {errors.profilePicture && (
                <p className="profile-avatar-error">{errors.profilePicture}</p>
              )}
            </section>

            <nav className="profile-tabs" aria-label="بخش‌های حساب کاربری">
              <button
                type="button"
                className={`profile-tab ${activeTab === "info" ? "is-active" : ""}`}
                onClick={() => {
                  setActiveTab("info");
                  setIsEditing(false);
                }}
                aria-current={activeTab === "info" ? "page" : undefined}
              >
                <UserRound size={16} />
                اطلاعات شخصی
              </button>
              <button
                type="button"
                className={`profile-tab ${activeTab === "password" ? "is-active" : ""}`}
                onClick={() => {
                  setActiveTab("password");
                  setIsEditing(false);
                }}
                aria-current={activeTab === "password" ? "page" : undefined}
              >
                <LockKeyhole size={16} />
                تغییر رمز عبور
              </button>
            </nav>

            {activeTab === "info" && (
              <section className="profile-content-card">
                <header className="profile-card-header">
                  <div className="profile-card-title">
                    <span className="profile-card-icon">
                      <UserRound size={18} />
                    </span>
                    <div>
                      <h2>اطلاعات حساب</h2>
                      <p>
                        اطلاعات اصلی پروفایل و مشخصات نمایشی حساب کاربری را مدیریت کنید.
                      </p>
                    </div>
                  </div>
                  <span className="profile-card-badge">
                    {isEditing ? "در حال ویرایش" : "حالت مشاهده"}
                  </span>
                </header>

                <div className="profile-card-body">
                  {errors.form && (
                    <div className="profile-alert" role="alert">
                      <X size={15} />
                      {errors.form}
                    </div>
                  )}

                  <form onSubmit={handleSubmit}>
                    <div className="profile-grid">
                      <div className="profile-field-group">
                        <label className="profile-label" htmlFor="profile-username">
                          <AtSign size={14} />
                          نام کاربری
                          <span className="profile-required">*</span>
                        </label>
                        <input
                          id="profile-username"
                          type="text"
                          name="username"
                          value={formData.username}
                          onChange={handleChange}
                          disabled={!isEditing}
                          className={fieldClassName("username")}
                        />
                        {errors.username && (
                          <p className="profile-error-text">{errors.username}</p>
                        )}
                      </div>

                      <div className="profile-field-group">
                        <label className="profile-label" htmlFor="profile-full-name">
                          <UserRound size={14} />
                          نام و نام خانوادگی
                        </label>
                        <input
                          id="profile-full-name"
                          type="text"
                          name="full_name"
                          value={formData.full_name}
                          onChange={handleChange}
                          disabled={!isEditing}
                          className="profile-field"
                        />
                      </div>

                      <div className="profile-field-group">
                        <label className="profile-label" htmlFor="profile-email">
                          <Mail size={14} />
                          ایمیل
                        </label>
                        <input
                          id="profile-email"
                          type="email"
                          name="email"
                          value={formData.email}
                          onChange={handleChange}
                          disabled={!isEditing}
                          className={fieldClassName("email")}
                          dir="ltr"
                        />
                        {errors.email && (
                          <p className="profile-error-text">{errors.email}</p>
                        )}
                      </div>

                      <div className="profile-field-group">
                        <label className="profile-label" htmlFor="profile-location">
                          <MapPin size={14} />
                          آدرس
                        </label>
                        <input
                          id="profile-location"
                          type="text"
                          name="location"
                          value={formData.location}
                          onChange={handleChange}
                          disabled={!isEditing}
                          className="profile-field"
                        />
                      </div>

                      <div className="profile-field-group is-wide">
                        <label className="profile-label" htmlFor="profile-website">
                          <Globe2 size={14} />
                          وب‌سایت
                        </label>
                        <input
                          id="profile-website"
                          type="url"
                          name="website"
                          value={formData.website}
                          onChange={handleChange}
                          disabled={!isEditing}
                          className={fieldClassName("website")}
                          dir="ltr"
                        />
                        {errors.website && (
                          <p className="profile-error-text">{errors.website}</p>
                        )}
                      </div>

                      <div className="profile-field-group is-wide">
                        <label className="profile-label" htmlFor="profile-bio">
                          <FileText size={14} />
                          بیوگرافی
                        </label>
                        <textarea
                          id="profile-bio"
                          name="bio"
                          value={formData.bio}
                          onChange={handleChange}
                          disabled={!isEditing}
                          rows={4}
                          className="profile-field"
                        />
                      </div>
                    </div>

                    {isEditing && (
                      <div className="profile-form-actions">
                        <button
                          type="button"
                          className="profile-secondary-button"
                          onClick={() => {
                            setIsEditing(false);
                            if (user) {
                              setFormData((prev) => ({
                                ...prev,
                                username: user.username || "",
                                email: user.email || "",
                                full_name: user.full_name || "",
                                profilePicture: user.profilePicture || "",
                              }));
                            }
                            setErrors({});
                          }}
                        >
                          <X size={15} />
                          انصراف
                        </button>

                        <button
                          type="submit"
                          className="profile-primary-button"
                          disabled={isLoading || authLoading}
                        >
                          {isLoading || authLoading ? (
                            <>
                              <Loader2 size={16} className="profile-loading-icon" />
                              در حال ذخیره...
                            </>
                          ) : (
                            <>
                              <Save size={16} />
                              ذخیره تغییرات
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </form>
                </div>
              </section>
            )}

            {activeTab === "password" && (
              <section className="profile-content-card">
                <header className="profile-card-header">
                  <div className="profile-card-title">
                    <span className="profile-card-icon">
                      <KeyRound size={18} />
                    </span>
                    <div>
                      <h2>امنیت حساب</h2>
                      <p>
                        رمز عبور حساب را با رعایت الزامات امنیتی تغییر دهید.
                      </p>
                    </div>
                  </div>
                  <span className="profile-card-badge">
                    <ShieldCheck size={13} />
                    بخش امنیتی
                  </span>
                </header>

                <div className="profile-card-body">
                  {passwordErrors.form && (
                    <div className="profile-alert" role="alert">
                      <X size={15} />
                      {passwordErrors.form}
                    </div>
                  )}

                  <div className="profile-password-layout">
                    <aside className="profile-security-panel">
                      <span className="profile-security-icon">
                        <LockKeyhole size={20} />
                      </span>
                      <h3>تغییر رمز عبور</h3>
                      <p>
                        برای امنیت حساب، رمز جدید باید حداقل ۸ کاراکتر و شامل
                        حرف بزرگ، حرف کوچک و عدد باشد.
                      </p>

                      <div className="profile-security-points">
                        <span className="profile-security-point">
                          <CheckCircle2 size={14} />
                          رمز فعلی برای تأیید هویت لازم است.
                        </span>
                        <span className="profile-security-point">
                          <CheckCircle2 size={14} />
                          رمز جدید را در اختیار افراد دیگر قرار ندهید.
                        </span>
                      </div>
                    </aside>

                    <form
                      className="profile-password-form"
                      onSubmit={handlePasswordSubmit}
                    >
                      <div className="profile-field-group">
                        <label
                          className="profile-label"
                          htmlFor="profile-current-password"
                        >
                          <LockKeyhole size={14} />
                          رمز عبور فعلی
                        </label>
                        <input
                          id="profile-current-password"
                          type="password"
                          name="currentPassword"
                          value={passwordData.currentPassword}
                          onChange={handlePasswordChange}
                          className={passwordFieldClassName("currentPassword")}
                          autoComplete="current-password"
                        />
                        {passwordErrors.currentPassword && (
                          <p className="profile-error-text">
                            {passwordErrors.currentPassword}
                          </p>
                        )}
                      </div>

                      <div className="profile-field-group">
                        <label
                          className="profile-label"
                          htmlFor="profile-new-password"
                        >
                          <KeyRound size={14} />
                          رمز عبور جدید
                        </label>
                        <input
                          id="profile-new-password"
                          type="password"
                          name="newPassword"
                          value={passwordData.newPassword}
                          onChange={handlePasswordChange}
                          className={passwordFieldClassName("newPassword")}
                          autoComplete="new-password"
                        />
                        {passwordErrors.newPassword && (
                          <p className="profile-error-text">
                            {passwordErrors.newPassword}
                          </p>
                        )}
                      </div>

                      <div className="profile-field-group">
                        <label
                          className="profile-label"
                          htmlFor="profile-confirm-password"
                        >
                          <ShieldCheck size={14} />
                          تکرار رمز عبور جدید
                        </label>
                        <input
                          id="profile-confirm-password"
                          type="password"
                          name="confirmPassword"
                          value={passwordData.confirmPassword}
                          onChange={handlePasswordChange}
                          className={passwordFieldClassName("confirmPassword")}
                          autoComplete="new-password"
                        />
                        {passwordErrors.confirmPassword && (
                          <p className="profile-error-text">
                            {passwordErrors.confirmPassword}
                          </p>
                        )}
                      </div>

                      <button
                        type="submit"
                        className="profile-primary-button profile-password-submit"
                        disabled={isLoading}
                      >
                        {isLoading ? (
                          <>
                            <Loader2 size={16} className="profile-loading-icon" />
                            در حال تغییر...
                          </>
                        ) : (
                          <>
                            <KeyRound size={16} />
                            تغییر رمز عبور
                          </>
                        )}
                      </button>
                    </form>
                  </div>
                </div>
              </section>
            )}
          </div>
        </div>
      </main>
    </Layout>
  );
}