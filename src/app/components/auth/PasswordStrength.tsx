// src/app/components/auth/PasswordStrength.tsx
"use client";

import React from "react";
import { useTheme } from "../../providers/ThemeProvider";

type PasswordStrengthProps = {
  password: string;
};

const PasswordStrength: React.FC<PasswordStrengthProps> = ({ password }) => {
  const { theme } = useTheme();

  const calculateStrength = (pwd: string) => {
    let score = 0;

    // Length check
    if (pwd.length >= 8) score += 1;
    if (pwd.length >= 12) score += 1;

    // Complexity checks
    if (/[a-z]/.test(pwd)) score += 1;
    if (/[A-Z]/.test(pwd)) score += 1;
    if (/[0-9]/.test(pwd)) score += 1;
    if (/[^a-zA-Z0-9]/.test(pwd)) score += 1;

    return score;
  };

  const getStrengthInfo = (score: number) => {
    if (score <= 2) return { label: "ضعیف", color: "#ef4444", width: "25%" };
    if (score <= 4) return { label: "متوسط", color: "#f59e0b", width: "50%" };
    if (score <= 5) return { label: "قوی", color: "#10b981", width: "75%" };
    return { label: "بسیار قوی", color: "var(--accent)", width: "100%" };
  };

  const score = calculateStrength(password);
  const strength = getStrengthInfo(score);

  const requirements = [
    { label: "حداقل ۸ کاراکتر", met: password.length >= 8 },
    { label: "حداقل ۱۲ کاراکتر (اختیاری)", met: password.length >= 12 },
    { label: "حروف کوچک (a-z)", met: /[a-z]/.test(password) },
    { label: "حروف بزرگ (A-Z)", met: /[A-Z]/.test(password) },
    { label: "اعداد (0-9)", met: /[0-9]/.test(password) },
    { label: "کاراکترهای خاص (!@#$%^&*)", met: /[^a-zA-Z0-9]/.test(password) },
  ];

  return (
    <div style={{ marginTop: "8px" }}>
      {/* Strength bar */}
      <div
        style={{
          height: "4px",
          background: theme === "dark" ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.1)",
          borderRadius: "2px",
          overflow: "hidden",
          marginBottom: "8px",
        }}
      >
        <div
          style={{
            height: "100%",
            width: strength.width,
            background: strength.color,
            transition: "width 0.3s ease, background 0.3s ease",
          }}
        />
      </div>

      {/* Strength label */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "12px",
        }}
      >
        <span
          style={{
            fontSize: "0.8rem",
            color: theme === "dark" ? "#94a3b8" : "#64748b",
          }}
        >
          قدرت رمز عبور:
        </span>
        <span
          style={{
            fontSize: "0.8rem",
            fontWeight: "600",
            color: strength.color,
          }}
        >
          {strength.label}
        </span>
      </div>

      {/* Requirements list */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, 1fr)",
          gap: "8px",
        }}
      >
        {requirements.map((req, index) => (
          <div
            key={index}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "var(--app-font-size-2xs)",
              color: req.met ? (theme === "dark" ? "#4ade80" : "#16a34a") : theme === "dark" ? "#94a3b8" : "#64748b",
            }}
          >
            <span>{req.met ? "✅" : "❌"}</span>
            <span>{req.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PasswordStrength;
