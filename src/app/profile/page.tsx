// src/app/profile/page.tsx
"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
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
  const router = useRouter();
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

  const textColor = theme === "dark" ? "#ffffff" : "#1e293b";
  const accentColor = "var(--accent)";
  const cardBg =
    theme === "dark" ? "rgba(15, 23, 42, 0.9)" : "rgba(255, 255, 255, 0.95)";
  const borderColor =
    theme === "dark" ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.08)";

  return (
    <Layout
      title="پنل کاربری"
      subtitle="مدیریت حساب کاربری و اطلاعات شخصی"
      showHeader={true}
      showFooter={false}
      fullWidth={true}
    >
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes slideIn {
          from { opacity: 0; transform: translateX(20px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        @keyframes pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.05); }
        }
        .fade-in {
          animation: fadeIn 0.4s ease-out;
        }
        .slide-in {
          animation: slideIn 0.3s ease-out;
        }
        .tab-active {
          position: relative;
        }
        .tab-active::after {
          content: '';
          position: absolute;
          bottom: -2px;
          left: 0;
          right: 0;
          height: 2px;
          background: ${accentColor};
          border-radius: 2px;
        }
      `}</style>

      <div
        style={{
          height: "100%",
          overflowY: "auto",
          padding: "0 20px 20px 20px",
          scrollbarWidth: "thin",
        }}
      >
        {/* Profile Header Card */}
        <div className="fade-in">
          <div
            style={{
              background: cardBg,
              backdropFilter: "blur(20px)",
              borderRadius: "28px",
              padding: "24px",
              marginBottom: "20px",
              border: `1px solid ${borderColor}`,
              boxShadow:
                theme === "dark"
                  ? "0 8px 32px rgba(0, 0, 0, 0.4)"
                  : "0 8px 32px rgba(0, 0, 0, 0.08)",
              display: "flex",
              alignItems: "center",
              gap: "24px",
              flexWrap: "wrap",
            }}
          >
            {/* Avatar Section */}
            <div style={{ position: "relative" }}>
              {formData.profilePicture ? (
                <img
                  src={formData.profilePicture}
                  decoding="async"
                  alt="Profile"
                  style={{
                    width: "100px",
                    height: "100px",
                    borderRadius: "50%",
                    objectFit: "cover",
                    border: `3px solid ${accentColor}`,
                    boxShadow: `0 8px 24px rgba(var(--accent-rgb), 0.25)`,
                  }}
                />
              ) : (
                <div
                  style={{
                    width: "100px",
                    height: "100px",
                    borderRadius: "50%",
                    background: `linear-gradient(135deg, ${avatarColor || accentColor}, ${"var(--accent-2)"})`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "2.625rem",
                    fontWeight: "600",
                    color: "white",
                    border: `3px solid ${accentColor}`,
                    boxShadow: `0 8px 24px rgba(var(--accent-rgb), 0.25)`,
                  }}
                >
                  {user?.full_name?.charAt(0) ||
                    user?.username?.charAt(0) ||
                    "👤"}{" "}
                </div>
              )}

              <button
                onClick={() => fileInputRef.current?.click()}
                style={{
                  position: "absolute",
                  bottom: "4px",
                  right: "4px",
                  width: "32px",
                  height: "32px",
                  borderRadius: "50%",
                  background: "var(--accent-gradient)",
                  border: "none",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "1rem",
                  transition: "all 0.3s ease",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "scale(1.1)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "scale(1)";
                }}
              >
                📷
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/gif,image/webp,image/bmp"
                onChange={handleProfilePictureUpload}
                style={{ display: "none" }}
              />
            </div>

            {errors.profilePicture && (
              <p
                style={{
                  color: "#ef4444",
                  fontSize: "var(--app-font-size-sm)",
                  marginTop: "8px",
                  textAlign: "center",
                  maxWidth: "200px",
                }}
              >
                {errors.profilePicture}
              </p>
            )}

            {/* User Info */}
            <div style={{ flex: 1 }}>
              <h1
                style={{
                  fontSize: "1.6rem",
                  fontWeight: "700",
                  color: textColor,
                  marginBottom: "4px",
                }}
              >
                {user?.full_name || user?.username}{" "}
              </h1>
              <p
                style={{
                  fontSize: "0.85rem",
                  color: theme === "dark" ? "#94a3b8" : "#64748b",
                  marginBottom: "8px",
                }}
              >
                @{user?.username}
              </p>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  fontSize: "var(--app-font-size-sm)",
                  color: theme === "dark" ? "#64748b" : "#94a3b8",
                  flexWrap: "wrap",
                }}
              >
                <span>📅 عضویت: جدید</span>
                {formData.location && <span>📍 {formData.location}</span>}
              </div>
            </div>

            {activeTab === "info" && !isEditing && (
              <button
                onClick={() => setIsEditing(true)}
                style={{
                  padding: "8px 20px",
                  background: "var(--accent-gradient)",
                  color: "white",
                  border: "none",
                  borderRadius: "40px",
                  fontSize: "0.85rem",
                  fontWeight: "500",
                  cursor: "pointer",
                  transition: "all 0.3s ease",
                  boxShadow: `0 4px 12px rgba(var(--accent-rgb), 0.25)`,
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "translateY(-2px)";
                  e.currentTarget.style.boxShadow = `0 6px 20px rgba(var(--accent-rgb), 0.38)`;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.boxShadow = `0 4px 12px rgba(var(--accent-rgb), 0.25)`;
                }}
              >
                ✏️ ویرایش پروفایل
              </button>
            )}
          </div>

          {/* Tabs */}
          <div
            style={{
              display: "flex",
              gap: "8px",
              marginBottom: "20px",
              borderBottom: `1px solid ${borderColor}`,
            }}
          >
            <button
              onClick={() => {
                setActiveTab("info");
                setIsEditing(false);
              }}
              className={activeTab === "info" ? "tab-active" : ""}
              style={{
                padding: "10px 24px",
                background: "transparent",
                border: "none",
                color:
                  activeTab === "info"
                    ? accentColor
                    : theme === "dark"
                      ? "#94a3b8"
                      : "#64748b",
                fontSize: "0.9rem",
                fontWeight: "500",
                cursor: "pointer",
                transition: "all 0.2s ease",
                position: "relative",
              }}
            >
              👤 اطلاعات شخصی
            </button>
            <button
              onClick={() => {
                setActiveTab("password");
                setIsEditing(false);
              }}
              className={activeTab === "password" ? "tab-active" : ""}
              style={{
                padding: "10px 24px",
                background: "transparent",
                border: "none",
                color:
                  activeTab === "password"
                    ? accentColor
                    : theme === "dark"
                      ? "#94a3b8"
                      : "#64748b",
                fontSize: "0.9rem",
                fontWeight: "500",
                cursor: "pointer",
                transition: "all 0.2s ease",
                position: "relative",
              }}
            >
              🔒 تغییر رمز عبور
            </button>
          </div>

          {/* Success Message */}

          {/* Tab Content */}
          <div className="slide-in">
            {/* Personal Info Tab */}
            {activeTab === "info" && (
              <div
                style={{
                  background: cardBg,
                  backdropFilter: "blur(20px)",
                  borderRadius: "28px",
                  padding: "28px",
                  border: `1px solid ${borderColor}`,
                  boxShadow:
                    theme === "dark"
                      ? "0 8px 32px rgba(0, 0, 0, 0.4)"
                      : "0 8px 32px rgba(0, 0, 0, 0.08)",
                }}
              >
                {errors.form && (
                  <div
                    style={{
                      marginBottom: "20px",
                      padding: "10px",
                      background: "rgba(239, 68, 68, 0.1)",
                      border: "1px solid rgba(239, 68, 68, 0.3)",
                      borderRadius: "12px",
                      color: "#ef4444",
                      fontSize: "0.8rem",
                      textAlign: "center",
                    }}
                  >
                    {errors.form}
                  </div>
                )}

                <form onSubmit={handleSubmit}>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "20px",
                    }}
                  >
                    {/* Username */}
                    <div>
                      <label
                        style={{
                          display: "block",
                          marginBottom: "8px",
                          fontSize: "0.8rem",
                          fontWeight: "600",
                          color: theme === "dark" ? "#e2e8f0" : "#334155",
                        }}
                      >
                        نام کاربری <span style={{ color: "#ef4444" }}>*</span>
                      </label>
                      <input
                        type="text"
                        name="username"
                        value={formData.username}
                        onChange={handleChange}
                        disabled={!isEditing}
                        style={{
                          width: "100%",
                          padding: "12px 16px",
                          background: !isEditing
                            ? theme === "dark"
                              ? "rgba(0, 0, 0, 0.3)"
                              : "rgba(0, 0, 0, 0.04)"
                            : theme === "dark"
                              ? "rgba(0, 0, 0, 0.4)"
                              : "#ffffff",
                          border: `1px solid ${errors.username ? "#ef4444" : borderColor}`,
                          borderRadius: "14px",
                          color: textColor,
                          fontSize: "0.85rem",
                          fontFamily: "var(--app-font-family)",
                          cursor: !isEditing ? "not-allowed" : "text",
                          transition: "all 0.2s ease",
                        }}
                        onFocus={(e) => {
                          if (isEditing) {
                            e.target.style.borderColor = accentColor;
                            e.target.style.boxShadow = `0 0 0 3px rgba(var(--accent-rgb), 0.12)`;
                          }
                        }}
                        onBlur={(e) => {
                          e.target.style.borderColor = borderColor;
                          e.target.style.boxShadow = "none";
                        }}
                      />
                      {errors.username && (
                        <p
                          style={{
                            color: "#ef4444",
                            fontSize: "var(--app-font-size-sm)",
                            marginTop: "6px",
                          }}
                        >
                          {errors.username}
                        </p>
                      )}
                    </div>

                    {/* Full Name */}
                    <div>
                      <label
                        style={{
                          display: "block",
                          marginBottom: "8px",
                          fontSize: "0.8rem",
                          fontWeight: "600",
                          color: theme === "dark" ? "#e2e8f0" : "#334155",
                        }}
                      >
                        نام و نام خانوادگی
                      </label>
                      <input
                        type="text"
                        name="full_name"
                        value={formData.full_name}
                        onChange={handleChange}
                        disabled={!isEditing}
                        style={{
                          width: "100%",
                          padding: "12px 16px",
                          background: !isEditing
                            ? theme === "dark"
                              ? "rgba(0, 0, 0, 0.3)"
                              : "rgba(0, 0, 0, 0.04)"
                            : theme === "dark"
                              ? "rgba(0, 0, 0, 0.4)"
                              : "#ffffff",
                          border: `1px solid ${borderColor}`,
                          borderRadius: "14px",
                          color: textColor,
                          fontSize: "0.85rem",
                          fontFamily: "var(--app-font-family)",
                          cursor: !isEditing ? "not-allowed" : "text",
                          transition: "all 0.2s ease",
                        }}
                        onFocus={(e) => {
                          if (isEditing) {
                            e.target.style.borderColor = accentColor;
                            e.target.style.boxShadow = `0 0 0 3px rgba(var(--accent-rgb), 0.12)`;
                          }
                        }}
                        onBlur={(e) => {
                          e.target.style.borderColor = borderColor;
                          e.target.style.boxShadow = "none";
                        }}
                      />
                    </div>

                    {/* Email */}
                    <div>
                      <label
                        style={{
                          display: "block",
                          marginBottom: "8px",
                          fontSize: "0.8rem",
                          fontWeight: "600",
                          color: theme === "dark" ? "#e2e8f0" : "#334155",
                        }}
                      >
                        ایمیل
                      </label>
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        disabled={!isEditing}
                        style={{
                          width: "100%",
                          padding: "12px 16px",
                          background: !isEditing
                            ? theme === "dark"
                              ? "rgba(0, 0, 0, 0.3)"
                              : "rgba(0, 0, 0, 0.04)"
                            : theme === "dark"
                              ? "rgba(0, 0, 0, 0.4)"
                              : "#ffffff",
                          border: `1px solid ${errors.email ? "#ef4444" : borderColor}`,
                          borderRadius: "14px",
                          color: textColor,
                          fontSize: "0.85rem",
                          fontFamily: "var(--app-font-family)",
                          cursor: !isEditing ? "not-allowed" : "text",
                          transition: "all 0.2s ease",
                        }}
                        onFocus={(e) => {
                          if (isEditing) {
                            e.target.style.borderColor = accentColor;
                            e.target.style.boxShadow = `0 0 0 3px rgba(var(--accent-rgb), 0.12)`;
                          }
                        }}
                        onBlur={(e) => {
                          e.target.style.borderColor = borderColor;
                          e.target.style.boxShadow = "none";
                        }}
                      />
                      {errors.email && (
                        <p
                          style={{
                            color: "#ef4444",
                            fontSize: "var(--app-font-size-sm)",
                            marginTop: "6px",
                          }}
                        >
                          {errors.email}
                        </p>
                      )}
                    </div>

                    {/* Location */}
                    <div>
                      <label
                        style={{
                          display: "block",
                          marginBottom: "8px",
                          fontSize: "0.8rem",
                          fontWeight: "600",
                          color: theme === "dark" ? "#e2e8f0" : "#334155",
                        }}
                      >
                        آدرس{" "}
                      </label>
                      <input
                        type="text"
                        name="location"
                        value={formData.location}
                        onChange={handleChange}
                        disabled={!isEditing}
                        style={{
                          width: "100%",
                          padding: "12px 16px",
                          background: !isEditing
                            ? theme === "dark"
                              ? "rgba(0, 0, 0, 0.3)"
                              : "rgba(0, 0, 0, 0.04)"
                            : theme === "dark"
                              ? "rgba(0, 0, 0, 0.4)"
                              : "#ffffff",
                          border: `1px solid ${borderColor}`,
                          borderRadius: "14px",
                          color: textColor,
                          fontSize: "0.85rem",
                          fontFamily: "var(--app-font-family)",
                          cursor: !isEditing ? "not-allowed" : "text",
                          transition: "all 0.2s ease",
                        }}
                        onFocus={(e) => {
                          if (isEditing) {
                            e.target.style.borderColor = accentColor;
                            e.target.style.boxShadow = `0 0 0 3px rgba(var(--accent-rgb), 0.12)`;
                          }
                        }}
                        onBlur={(e) => {
                          e.target.style.borderColor = borderColor;
                          e.target.style.boxShadow = "none";
                        }}
                      />
                    </div>

                    {/* Website */}
                    <div style={{ gridColumn: "span 2" }}>
                      <label
                        style={{
                          display: "block",
                          marginBottom: "8px",
                          fontSize: "0.8rem",
                          fontWeight: "600",
                          color: theme === "dark" ? "#e2e8f0" : "#334155",
                        }}
                      >
                        وبسایت
                      </label>
                      <input
                        type="url"
                        name="website"
                        value={formData.website}
                        onChange={handleChange}
                        disabled={!isEditing}
                        style={{
                          width: "100%",
                          padding: "12px 16px",
                          background: !isEditing
                            ? theme === "dark"
                              ? "rgba(0, 0, 0, 0.3)"
                              : "rgba(0, 0, 0, 0.04)"
                            : theme === "dark"
                              ? "rgba(0, 0, 0, 0.4)"
                              : "#ffffff",
                          border: `1px solid ${errors.website ? "#ef4444" : borderColor}`,
                          borderRadius: "14px",
                          color: textColor,
                          fontSize: "0.85rem",
                          fontFamily: "var(--app-font-family)",
                          cursor: !isEditing ? "not-allowed" : "text",
                          transition: "all 0.2s ease",
                        }}
                        onFocus={(e) => {
                          if (isEditing) {
                            e.target.style.borderColor = accentColor;
                            e.target.style.boxShadow = `0 0 0 3px rgba(var(--accent-rgb), 0.12)`;
                          }
                        }}
                        onBlur={(e) => {
                          e.target.style.borderColor = borderColor;
                          e.target.style.boxShadow = "none";
                        }}
                      />
                      {errors.website && (
                        <p
                          style={{
                            color: "#ef4444",
                            fontSize: "var(--app-font-size-sm)",
                            marginTop: "6px",
                          }}
                        >
                          {errors.website}
                        </p>
                      )}
                    </div>

                    {/* Bio */}
                    <div style={{ gridColumn: "span 2" }}>
                      <label
                        style={{
                          display: "block",
                          marginBottom: "8px",
                          fontSize: "0.8rem",
                          fontWeight: "600",
                          color: theme === "dark" ? "#e2e8f0" : "#334155",
                        }}
                      >
                        بیوگرافی
                      </label>
                      <textarea
                        name="bio"
                        value={formData.bio}
                        onChange={handleChange}
                        disabled={!isEditing}
                        rows={3}
                        style={{
                          width: "100%",
                          padding: "12px 16px",
                          background: !isEditing
                            ? theme === "dark"
                              ? "rgba(0, 0, 0, 0.3)"
                              : "rgba(0, 0, 0, 0.04)"
                            : theme === "dark"
                              ? "rgba(0, 0, 0, 0.4)"
                              : "#ffffff",
                          border: `1px solid ${borderColor}`,
                          borderRadius: "14px",
                          color: !isEditing
                            ? theme === "dark"
                              ? "#94a3b8"
                              : "#64748b"
                            : textColor,
                          fontSize: "0.85rem",
                          fontFamily: "var(--app-font-family)",
                          cursor: !isEditing ? "not-allowed" : "text",
                          resize: "vertical",
                          transition: "all 0.2s ease",
                        }}
                        onFocus={(e) => {
                          if (isEditing) {
                            e.target.style.borderColor = accentColor;
                            e.target.style.boxShadow = `0 0 0 3px rgba(var(--accent-rgb), 0.12)`;
                          }
                        }}
                        onBlur={(e) => {
                          e.target.style.borderColor = borderColor;
                          e.target.style.boxShadow = "none";
                        }}
                      />
                    </div>
                  </div>

                  {/* Action Buttons */}
                  {isEditing && (
                    <div
                      style={{
                        display: "flex",
                        gap: "12px",
                        marginTop: "28px",
                        paddingTop: "20px",
                        borderTop: `1px solid ${borderColor}`,
                      }}
                    >
                      <button
                        type="submit"
                        disabled={isLoading || authLoading}
                        style={{
                          flex: 1,
                          padding: "12px",
                          background: "var(--accent-gradient)",
                          color: "white",
                          border: "none",
                          borderRadius: "14px",
                          fontSize: "0.85rem",
                          fontWeight: "600",
                          cursor:
                            isLoading || authLoading
                              ? "not-allowed"
                              : "pointer",
                          opacity: isLoading || authLoading ? 0.7 : 1,
                          transition: "all 0.3s ease",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "8px",
                        }}
                      >
                        {isLoading || authLoading ? (
                          <>
                            <svg
                              width="18"
                              height="18"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              style={{ animation: "spin 1s linear infinite" }}
                            >
                              <circle
                                cx="12"
                                cy="12"
                                r="10"
                                stroke="currentColor"
                                strokeOpacity="0.25"
                                fill="none"
                              />
                              <path
                                d="M12 2a10 10 0 0 1 10 10"
                                stroke="currentColor"
                                fill="none"
                              />
                            </svg>
                            <span>در حال ذخیره...</span>
                          </>
                        ) : (
                          "💾 ذخیره تغییرات"
                        )}
                      </button>

                      <button
                        type="button"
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
                        style={{
                          padding: "12px 28px",
                          background: "transparent",
                          color: theme === "dark" ? "#94a3b8" : "#64748b",
                          border: `1px solid ${borderColor}`,
                          borderRadius: "14px",
                          fontSize: "0.85rem",
                          fontWeight: "500",
                          cursor: "pointer",
                          transition: "all 0.3s ease",
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background =
                            theme === "dark"
                              ? "rgba(255, 255, 255, 0.05)"
                              : "rgba(0, 0, 0, 0.05)";
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = "transparent";
                        }}
                      >
                        انصراف
                      </button>
                    </div>
                  )}
                </form>
              </div>
            )}

            {/* Password Tab */}
            {activeTab === "password" && (
              <div
                style={{
                  background: cardBg,
                  backdropFilter: "blur(20px)",
                  borderRadius: "28px",
                  padding: "28px",
                  border: `1px solid ${borderColor}`,
                  boxShadow:
                    theme === "dark"
                      ? "0 8px 32px rgba(0, 0, 0, 0.4)"
                      : "0 8px 32px rgba(0, 0, 0, 0.08)",
                }}
              >
                <div style={{ textAlign: "center", marginBottom: "28px" }}>
                  <div
                    style={{
                      width: "60px",
                      height: "60px",
                      background:
                        "linear-gradient(135deg, rgba(var(--accent-rgb), 0.12), rgba(var(--accent-rgb), 0.06))",
                      borderRadius: "50%",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      margin: "0 auto 12px",
                      fontSize: "1.75rem",
                    }}
                  >
                    🔒
                  </div>
                  <h3
                    style={{
                      fontSize: "1.2rem",
                      fontWeight: "600",
                      color: textColor,
                      marginBottom: "4px",
                    }}
                  >
                    تغییر رمز عبور
                  </h3>
                  <p
                    style={{
                      fontSize: "var(--app-font-size-xs)",
                      color: theme === "dark" ? "#94a3b8" : "#64748b",
                    }}
                  >
                    برای امنیت بیشتر، رمز عبور خود را مرتباً تغییر دهید
                  </p>
                </div>

                {passwordErrors.form && (
                  <div
                    style={{
                      marginBottom: "20px",
                      padding: "10px",
                      background: "rgba(239, 68, 68, 0.1)",
                      border: "1px solid rgba(239, 68, 68, 0.3)",
                      borderRadius: "12px",
                      color: "#ef4444",
                      fontSize: "0.8rem",
                      textAlign: "center",
                    }}
                  >
                    {passwordErrors.form}
                  </div>
                )}

                <form onSubmit={handlePasswordSubmit}>
                  <div style={{ maxWidth: "400px", margin: "0 auto" }}>
                    <div style={{ marginBottom: "20px" }}>
                      <label
                        style={{
                          display: "block",
                          marginBottom: "8px",
                          fontSize: "0.8rem",
                          fontWeight: "600",
                          color: theme === "dark" ? "#e2e8f0" : "#334155",
                        }}
                      >
                        رمز عبور فعلی
                      </label>
                      <input
                        type="password"
                        name="currentPassword"
                        value={passwordData.currentPassword}
                        onChange={handlePasswordChange}
                        style={{
                          width: "100%",
                          padding: "12px 16px",
                          background:
                            theme === "dark" ? "rgba(0, 0, 0, 0.4)" : "#ffffff",
                          border: `1px solid ${passwordErrors.currentPassword ? "#ef4444" : borderColor}`,
                          borderRadius: "14px",
                          color: textColor,
                          fontSize: "0.85rem",
                          fontFamily: "var(--app-font-family)",
                          transition: "all 0.2s ease",
                        }}
                        onFocus={(e) => {
                          e.target.style.borderColor = accentColor;
                          e.target.style.boxShadow = `0 0 0 3px rgba(var(--accent-rgb), 0.12)`;
                        }}
                        onBlur={(e) => {
                          e.target.style.borderColor = borderColor;
                          e.target.style.boxShadow = "none";
                        }}
                      />
                      {passwordErrors.currentPassword && (
                        <p
                          style={{
                            color: "#ef4444",
                            fontSize: "var(--app-font-size-sm)",
                            marginTop: "6px",
                          }}
                        >
                          {passwordErrors.currentPassword}
                        </p>
                      )}
                    </div>

                    <div style={{ marginBottom: "20px" }}>
                      <label
                        style={{
                          display: "block",
                          marginBottom: "8px",
                          fontSize: "0.8rem",
                          fontWeight: "600",
                          color: theme === "dark" ? "#e2e8f0" : "#334155",
                        }}
                      >
                        رمز عبور جدید
                      </label>
                      <input
                        type="password"
                        name="newPassword"
                        value={passwordData.newPassword}
                        onChange={handlePasswordChange}
                        style={{
                          width: "100%",
                          padding: "12px 16px",
                          background:
                            theme === "dark" ? "rgba(0, 0, 0, 0.4)" : "#ffffff",
                          border: `1px solid ${passwordErrors.newPassword ? "#ef4444" : borderColor}`,
                          borderRadius: "14px",
                          color: textColor,
                          fontSize: "0.85rem",
                          fontFamily: "var(--app-font-family)",
                          transition: "all 0.2s ease",
                        }}
                        onFocus={(e) => {
                          e.target.style.borderColor = accentColor;
                          e.target.style.boxShadow = `0 0 0 3px rgba(var(--accent-rgb), 0.12)`;
                        }}
                        onBlur={(e) => {
                          e.target.style.borderColor = borderColor;
                          e.target.style.boxShadow = "none";
                        }}
                      />
                      {passwordErrors.newPassword && (
                        <p
                          style={{
                            color: "#ef4444",
                            fontSize: "var(--app-font-size-sm)",
                            marginTop: "6px",
                          }}
                        >
                          {passwordErrors.newPassword}
                        </p>
                      )}
                    </div>

                    <div style={{ marginBottom: "24px" }}>
                      <label
                        style={{
                          display: "block",
                          marginBottom: "8px",
                          fontSize: "0.8rem",
                          fontWeight: "600",
                          color: theme === "dark" ? "#e2e8f0" : "#334155",
                        }}
                      >
                        تکرار رمز عبور جدید
                      </label>
                      <input
                        type="password"
                        name="confirmPassword"
                        value={passwordData.confirmPassword}
                        onChange={handlePasswordChange}
                        style={{
                          width: "100%",
                          padding: "12px 16px",
                          background:
                            theme === "dark" ? "rgba(0, 0, 0, 0.4)" : "#ffffff",
                          border: `1px solid ${passwordErrors.confirmPassword ? "#ef4444" : borderColor}`,
                          borderRadius: "14px",
                          color: textColor,
                          fontSize: "0.85rem",
                          fontFamily: "var(--app-font-family)",
                          transition: "all 0.2s ease",
                        }}
                        onFocus={(e) => {
                          e.target.style.borderColor = accentColor;
                          e.target.style.boxShadow = `0 0 0 3px rgba(var(--accent-rgb), 0.12)`;
                        }}
                        onBlur={(e) => {
                          e.target.style.borderColor = borderColor;
                          e.target.style.boxShadow = "none";
                        }}
                      />
                      {passwordErrors.confirmPassword && (
                        <p
                          style={{
                            color: "#ef4444",
                            fontSize: "var(--app-font-size-sm)",
                            marginTop: "6px",
                          }}
                        >
                          {passwordErrors.confirmPassword}
                        </p>
                      )}
                    </div>

                    <div
                      style={{
                        display: "flex",
                        gap: "12px",
                        marginTop: "8px",
                      }}
                    >
                      <button
                        type="submit"
                        disabled={isLoading}
                        style={{
                          flex: 1,
                          padding: "12px",
                          background: "var(--accent-gradient)",
                          color: "white",
                          border: "none",
                          borderRadius: "14px",
                          fontSize: "0.85rem",
                          fontWeight: "600",
                          cursor: isLoading ? "not-allowed" : "pointer",
                          opacity: isLoading ? 0.7 : 1,
                          transition: "all 0.3s ease",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "8px",
                        }}
                      >
                        {isLoading ? (
                          <>
                            <svg
                              width="18"
                              height="18"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              style={{ animation: "spin 1s linear infinite" }}
                            >
                              <circle
                                cx="12"
                                cy="12"
                                r="10"
                                stroke="currentColor"
                                strokeOpacity="0.25"
                                fill="none"
                              />
                              <path
                                d="M12 2a10 10 0 0 1 10 10"
                                stroke="currentColor"
                                fill="none"
                              />
                            </svg>
                            <span>در حال تغییر...</span>
                          </>
                        ) : (
                          "✅ تغییر رمز عبور"
                        )}
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
