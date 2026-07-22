// app/auth/forgot-password/page.tsx
"use client";

import { useEffect, useState } from "react";
import type { CSSProperties, ChangeEvent, FormEvent } from "react";
import Link from "next/link";
import { useTheme } from "../../providers/ThemeProvider";
import { alertSuccess, toastError } from "../../utils/alerts";

type ThemeMode = "dark" | "light";

const codeRain = ["RECOVERY", "VERIFY", "ACCESS", "TOKEN", "RESET", "NIKAN", "SECURE", "MAIL", "HASH", "AUTH", "GATE", "LOCK", "USER-ID", "AES-256"];

export default function ForgotPasswordPage() {
  const themeContext = useTheme() as {
    theme?: string;
    setTheme?: (theme: ThemeMode) => void;
    toggleTheme?: () => void;
  };

  const providerTheme: ThemeMode = themeContext.theme === "light" ? "light" : "dark";
  const [localTheme, setLocalTheme] = useState<ThemeMode>(providerTheme);

  const [username, setUsername] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setLocalTheme(providerTheme);
  }, [providerTheme]);

  const activeTheme = localTheme;
  const isDark = activeTheme === "dark";

  const handleThemeToggle = () => {
    const nextTheme: ThemeMode = activeTheme === "dark" ? "light" : "dark";

    setLocalTheme(nextTheme);

    if (themeContext.setTheme) {
      themeContext.setTheme(nextTheme);
    } else if (themeContext.toggleTheme) {
      themeContext.toggleTheme();
    }

    if (typeof window !== "undefined") {
      document.documentElement.setAttribute("data-theme", nextTheme);
      localStorage.setItem("theme", nextTheme);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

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

    setTimeout(() => {
      setIsLoading(false);
      setIsSubmitted(true);
      void alertSuccess("درخواست بازیابی رمز عبور ثبت شد", "ثبت موفق");
    }, 1500);
  };

  const handleUsernameChange = (e: ChangeEvent<HTMLInputElement>) => {
    setUsername(e.target.value);
    setError("");
  };

  return (
    <main className="recovery-login" dir="rtl" data-mode={activeTheme}>
      <style>{`
        .recovery-login,
        .recovery-login * {
          box-sizing: border-box;
          font-family: var(--app-font-family), Vazir, Tahoma, sans-serif;
        }

        .recovery-login {
          --text: ${isDark ? "#f8fafc" : "#0f172a"};
          --muted: ${isDark ? "#94a3b8" : "#526175"};
          --cyan: #22d3ee;
          --blue: #2563eb;
          --violet: #8b5cf6;
          --pink: #ec4899;
          --green: #34d399;
          --red: #fb7185;
          --glass: ${isDark ? "rgba(2, 8, 23, 0.72)" : "rgba(255, 255, 255, 0.74)"};
          --input-bg: ${isDark ? "rgba(15, 23, 42, 0.62)" : "rgba(255, 255, 255, 0.70)"};
          --input-text: ${isDark ? "#f8fafc" : "#0f172a"};
          --form-title: ${isDark ? "#f8fafc" : "#0f172a"};
          --form-sub: ${isDark ? "rgba(203, 213, 225, 0.78)" : "rgba(71, 85, 105, 0.84)"};
          --chip-bg: ${isDark ? "rgba(15, 23, 42, 0.48)" : "rgba(255, 255, 255, 0.50)"};

          position: fixed;
          inset: 0;
          width: 100vw;
          height: 100vh;
          overflow: hidden;
          color: var(--text);
          isolation: isolate;
          display: grid;
          place-items: center;
          background:
            radial-gradient(circle at 50% 44%, ${isDark ? "rgba(34, 211, 238, 0.22)" : "rgba(37, 99, 235, 0.18)"}, transparent 24%),
            radial-gradient(circle at 24% 22%, ${isDark ? "rgba(139, 92, 246, 0.26)" : "rgba(14, 165, 233, 0.22)"}, transparent 30%),
            radial-gradient(circle at 78% 72%, ${isDark ? "rgba(236, 72, 153, 0.15)" : "rgba(139, 92, 246, 0.18)"}, transparent 30%),
            radial-gradient(circle at 88% 18%, ${isDark ? "rgba(16, 185, 129, 0.10)" : "rgba(34, 211, 238, 0.22)"}, transparent 26%),
            linear-gradient(135deg, ${isDark ? "#020617 0%, #030712 42%, #08111f 100%" : "#dbeafe 0%, #f8fbff 46%, #eef2ff 100%"});
        }

        .recovery-login::before {
          content: "";
          position: absolute;
          inset: 0;
          z-index: 0;
          pointer-events: none;
          background:
            linear-gradient(${isDark ? "rgba(34,211,238,0.045)" : "rgba(37,99,235,0.045)"} 1px, transparent 1px),
            linear-gradient(90deg, ${isDark ? "rgba(34,211,238,0.045)" : "rgba(37,99,235,0.045)"} 1px, transparent 1px);
          background-size: 54px 54px;
          transform: perspective(900px) rotateX(62deg) translateY(18%);
          transform-origin: center bottom;
          opacity: ${isDark ? 0.46 : 0.55};
          animation: gridDepth 8s linear infinite;
        }

        .recovery-login::after {
          content: "";
          position: absolute;
          inset: 0;
          z-index: 2;
          pointer-events: none;
          opacity: ${isDark ? 0.3 : 0.16};
          background:
            repeating-linear-gradient(
              0deg,
              transparent 0px,
              transparent 8px,
              rgba(34,211,238,0.055) 9px,
              transparent 10px
            );
          animation: scanNoise 6s linear infinite;
        }

        .theme-toggle {
          position: absolute;
          top: 28px;
          left: 28px;
          z-index: 20;
          width: 48px;
          height: 48px;
          border: 1px solid ${isDark ? "rgba(125, 211, 252, 0.28)" : "rgba(37, 99, 235, 0.22)"};
          border-radius: 17px;
          color: ${isDark ? "#e0f2fe" : "#172554"};
          background:
            radial-gradient(circle at 30% 22%, rgba(255,255,255,0.24), transparent 32%),
            ${isDark ? "rgba(2, 8, 23, 0.58)" : "rgba(255,255,255,0.68)"};
          backdrop-filter: blur(18px);
          -webkit-backdrop-filter: blur(18px);
          box-shadow:
            0 18px 45px rgba(0,0,0,0.18),
            0 0 28px ${isDark ? "rgba(34,211,238,0.10)" : "rgba(37,99,235,0.10)"} inset;
          display: grid;
          place-items: center;
          cursor: pointer;
          transition: transform 170ms ease, border-color 170ms ease, box-shadow 170ms ease;
        }

        .theme-toggle:hover {
          transform: translateY(-2px);
          border-color: rgba(34,211,238,0.58);
          box-shadow:
            0 22px 50px rgba(0,0,0,0.20),
            0 0 34px rgba(34,211,238,0.18);
        }

        .aurora {
          position: absolute;
          inset: -32%;
          z-index: 0;
          pointer-events: none;
          background:
            conic-gradient(
              from 90deg at 50% 50%,
              transparent,
              ${isDark ? "rgba(34,211,238,0.22)" : "rgba(37,99,235,0.16)"},
              ${isDark ? "rgba(37,99,235,0.10)" : "rgba(14,165,233,0.18)"},
              ${isDark ? "rgba(139,92,246,0.24)" : "rgba(139,92,246,0.14)"},
              ${isDark ? "rgba(236,72,153,0.14)" : "rgba(255,255,255,0.22)"},
              transparent
            );
          filter: blur(58px);
          opacity: ${isDark ? 0.84 : 0.74};
          animation: auroraRotate 28s linear infinite;
        }

        .matrix-rain {
          position: absolute;
          inset: 0;
          z-index: 1;
          display: grid;
          grid-template-columns: repeat(18, 1fr);
          gap: 18px;
          padding-inline: 28px;
          overflow: hidden;
          opacity: ${isDark ? 0.23 : 0.15};
          mask-image: radial-gradient(circle at 50% 45%, black 0%, transparent 70%);
          pointer-events: none;
        }

        .matrix-col {
          display: flex;
          flex-direction: column;
          gap: 18px;
          color: ${isDark ? "rgba(34,211,238,0.88)" : "rgba(37,99,235,0.72)"};
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace !important;
          font-size: 0.72rem;
          direction: ltr;
          white-space: nowrap;
          text-shadow: 0 0 14px rgba(34,211,238,0.55);
          animation: matrixDrop 12s linear infinite;
          animation-delay: calc(var(--i) * -0.55s);
        }

        .matrix-col span:nth-child(2n) {
          color: ${isDark ? "rgba(139,92,246,0.78)" : "rgba(14,165,233,0.68)"};
        }

        .matrix-col span:nth-child(3n) {
          color: ${isDark ? "rgba(52,211,153,0.74)" : "rgba(15,118,110,0.58)"};
        }

        .orb {
          position: absolute;
          z-index: 0;
          border-radius: 999px;
          filter: blur(40px);
          pointer-events: none;
          animation: orbMove 10s ease-in-out infinite;
        }

        .orb.one {
          width: 430px;
          height: 430px;
          right: -130px;
          top: -120px;
          background: ${isDark ? "rgba(34,211,238,0.34)" : "rgba(14,165,233,0.32)"};
        }

        .orb.two {
          width: 560px;
          height: 560px;
          left: -190px;
          bottom: -220px;
          background: ${isDark ? "rgba(139,92,246,0.34)" : "rgba(37,99,235,0.20)"};
          animation-delay: -4s;
        }

        .orb.three {
          width: 310px;
          height: 310px;
          left: 22%;
          top: 20%;
          background: ${isDark ? "rgba(236,72,153,0.18)" : "rgba(139,92,246,0.15)"};
          animation-delay: -7s;
        }

        .recovery-stage {
          position: relative;
          z-index: 5;
          width: min(1160px, calc(100vw - 64px));
          min-height: min(720px, calc(100vh - 64px));
          display: grid;
          grid-template-columns: minmax(0, 1fr) 470px;
          align-items: center;
          gap: 44px;
        }

        .holo-zone {
          position: relative;
          min-height: 650px;
          display: grid;
          place-items: center;
        }

        .hero-copy {
          position: absolute;
          right: 0;
          top: 46px;
          max-width: 540px;
        }

        .hero-kicker {
          width: max-content;
          margin-bottom: 12px;
          padding: 7px 12px;
          border-radius: 999px;
          color: ${isDark ? "rgba(34,211,238,0.98)" : "rgba(37,99,235,0.96)"};
          background: ${isDark ? "rgba(34,211,238,0.08)" : "rgba(255,255,255,0.56)"};
          border: 1px solid ${isDark ? "rgba(34,211,238,0.18)" : "rgba(37,99,235,0.16)"};
          direction: ltr;
          font-size: 0.74rem;
          font-weight: 900;
          letter-spacing: 0.14em;
          backdrop-filter: blur(12px);
        }

        .hero-title {
          margin: 0;
          color: ${isDark ? "#f8fafc" : "#0f172a"};
          font-size: clamp(2.15rem, 4vw, 4.5rem);
          line-height: 1.08;
          letter-spacing: -0.075em;
          font-weight: 950;
          text-shadow:
            0 0 34px rgba(34,211,238,0.22),
            0 0 72px rgba(139,92,246,0.12);
        }

        .hero-subtitle {
          margin: 18px 0 0;
          color: ${isDark ? "rgba(203,213,225,0.82)" : "rgba(51,65,85,0.82)"};
          font-size: 1rem;
          line-height: 2;
          max-width: 480px;
          font-weight: 650;
        }

        .gate {
          position: relative;
          width: min(560px, 44vw);
          aspect-ratio: 1;
          display: grid;
          place-items: center;
        }

        .gate-ring {
          position: absolute;
          border-radius: 50%;
          border: 1px solid ${isDark ? "rgba(34,211,238,0.22)" : "rgba(37,99,235,0.18)"};
          box-shadow:
            0 0 56px ${isDark ? "rgba(34,211,238,0.08)" : "rgba(37,99,235,0.08)"} inset,
            0 0 44px ${isDark ? "rgba(34,211,238,0.08)" : "rgba(37,99,235,0.08)"};
        }

        .gate-ring.one {
          width: 100%;
          height: 100%;
          border-top-color: rgba(34,211,238,0.95);
          border-left-color: rgba(139,92,246,0.80);
          animation: spinRight 20s linear infinite;
        }

        .gate-ring.two {
          width: 82%;
          height: 82%;
          border-style: dashed;
          border-color: rgba(34,211,238,0.42);
          animation: spinLeft 26s linear infinite;
        }

        .gate-ring.three {
          width: 64%;
          height: 64%;
          border-top-color: rgba(236,72,153,0.68);
          border-right-color: rgba(34,211,238,0.48);
          animation: spinRight 32s linear infinite;
        }

        .gate-ring.four {
          width: 45%;
          height: 45%;
          border-color: rgba(34,211,238,0.26);
          animation: pulseCore 3.2s ease-in-out infinite;
        }

        .gate-beam {
          position: absolute;
          inset-inline: 8%;
          height: 2px;
          background: linear-gradient(90deg, transparent, rgba(34,211,238,1), rgba(236,72,153,0.82), transparent);
          box-shadow: 0 0 36px rgba(34,211,238,0.84);
          animation: gateBeam 3.8s ease-in-out infinite;
        }

        .gate-core {
          position: relative;
          width: 230px;
          height: 300px;
          display: grid;
          place-items: center;
          animation: coreFloat 5s ease-in-out infinite;
        }

        .key-core {
          width: 178px;
          height: 178px;
          border-radius: 44px;
          position: relative;
          display: grid;
          place-items: center;
          border: 1px solid rgba(34,211,238,0.42);
          background:
            radial-gradient(circle at 50% 35%, rgba(34,211,238,0.32), transparent 34%),
            radial-gradient(circle at 50% 68%, rgba(139,92,246,0.22), transparent 44%);
          box-shadow:
            0 0 44px rgba(34,211,238,0.30),
            0 0 100px rgba(37,99,235,0.15) inset;
          overflow: hidden;
        }

        .key-core::before {
          content: "";
          position: absolute;
          inset: 0;
          opacity: 0.58;
          background-image:
            radial-gradient(circle, rgba(34,211,238,0.95) 1.35px, transparent 1.85px),
            linear-gradient(115deg, transparent 0 48%, rgba(34,211,238,0.20) 49% 51%, transparent 52% 100%);
          background-size: 30px 30px, 100% 100%;
        }

        .key-core::after {
          content: "";
          position: absolute;
          right: 16%;
          left: 16%;
          top: 50%;
          height: 2px;
          background: rgba(34,211,238,0.98);
          box-shadow: 0 0 22px rgba(34,211,238,0.96);
          animation: faceScanner 2.5s ease-in-out infinite;
        }

        .key-core svg {
          position: relative;
          z-index: 2;
          filter: drop-shadow(0 0 18px rgba(34,211,238,0.42));
        }

        .scan-corners {
          position: absolute;
          z-index: 6;
          width: 62%;
          height: 62%;
        }

        .scan-corners span {
          position: absolute;
          width: 50px;
          height: 50px;
          border-color: rgba(34,211,238,0.9);
          filter: drop-shadow(0 0 14px rgba(34,211,238,0.54));
          animation: cornerPulse 2.4s ease-in-out infinite;
        }

        .scan-corners span:nth-child(1) {
          top: 0;
          right: 0;
          border-top: 3px solid;
          border-right: 3px solid;
        }

        .scan-corners span:nth-child(2) {
          top: 0;
          left: 0;
          border-top: 3px solid;
          border-left: 3px solid;
          animation-delay: -0.6s;
        }

        .scan-corners span:nth-child(3) {
          bottom: 0;
          right: 0;
          border-bottom: 3px solid;
          border-right: 3px solid;
          animation-delay: -1.2s;
        }

        .scan-corners span:nth-child(4) {
          bottom: 0;
          left: 0;
          border-bottom: 3px solid;
          border-left: 3px solid;
          animation-delay: -1.8s;
        }

        .form-wrap {
          position: relative;
          z-index: 7;
          width: 100%;
          max-width: 470px;
          padding: 1px;
          border-radius: 36px;
          background:
            conic-gradient(
              from var(--angle),
              rgba(34,211,238,0.88),
              rgba(37,99,235,0.18),
              rgba(139,92,246,0.88),
              rgba(236,72,153,0.30),
              rgba(34,211,238,0.88)
            );
          box-shadow:
            0 36px 90px rgba(0,0,0,${isDark ? 0.5 : 0.2}),
            0 0 80px rgba(34,211,238,0.13);
          animation: borderFlow 7s linear infinite;
        }

        .form-card {
          position: relative;
          overflow: hidden;
          min-height: ${isSubmitted ? "600px" : "585px"};
          border-radius: 35px;
          padding: 40px;
          background:
            linear-gradient(145deg, rgba(255,255,255,${isDark ? 0.1 : 0.46}), rgba(255,255,255,${isDark ? 0.024 : 0.16})),
            var(--glass);
          backdrop-filter: blur(30px);
          -webkit-backdrop-filter: blur(30px);
          box-shadow:
            0 0 0 1px rgba(255,255,255,0.06) inset,
            0 0 54px rgba(34,211,238,0.08) inset;
        }

        .form-card::before {
          content: "";
          position: absolute;
          inset: 0;
          background:
            radial-gradient(circle at 84% 7%, rgba(34,211,238,0.18), transparent 27%),
            radial-gradient(circle at 18% 42%, rgba(139,92,246,0.14), transparent 28%);
          pointer-events: none;
        }

        .form-card::after {
          content: "";
          position: absolute;
          inset-inline: 34px;
          top: -2px;
          height: 2px;
          background: linear-gradient(90deg, transparent, rgba(34,211,238,1), rgba(236,72,153,0.78), transparent);
          box-shadow: 0 0 24px rgba(34,211,238,0.80);
          animation: formScan 4.5s ease-in-out infinite;
        }

        .form-corner {
          position: absolute;
          z-index: 2;
          width: 42px;
          height: 42px;
          border-color: rgba(34,211,238,0.74);
          filter: drop-shadow(0 0 13px rgba(34,211,238,0.50));
          animation: smallCornerPulse 2.8s ease-in-out infinite;
        }

        .form-corner.tr {
          top: 20px;
          right: 20px;
          border-top: 2px solid;
          border-right: 2px solid;
        }

        .form-corner.tl {
          top: 20px;
          left: 20px;
          border-top: 2px solid;
          border-left: 2px solid;
          animation-delay: -0.7s;
        }

        .form-corner.br {
          bottom: 20px;
          right: 20px;
          border-bottom: 2px solid;
          border-right: 2px solid;
          animation-delay: -1.4s;
        }

        .form-corner.bl {
          bottom: 20px;
          left: 20px;
          border-bottom: 2px solid;
          border-left: 2px solid;
          animation-delay: -2.1s;
        }

        .brand {
          position: relative;
          z-index: 3;
          display: flex;
          align-items: center;
          gap: 16px;
          margin-bottom: 30px;
        }

        .brand-mark {
          width: 72px;
          height: 72px;
          flex: 0 0 auto;
          position: relative;
          display: grid;
          place-items: center;
          border-radius: 25px;
          background:
            radial-gradient(circle at 30% 20%, rgba(255,255,255,0.24), transparent 30%),
            linear-gradient(135deg, rgba(34,211,238,0.18), rgba(139,92,246,0.20));
          border: 1px solid rgba(34,211,238,0.32);
          box-shadow:
            0 0 0 1px rgba(255,255,255,0.05) inset,
            0 0 34px rgba(34,211,238,0.22);
        }

        .brand-mark::before,
        .brand-mark::after {
          content: "";
          position: absolute;
          border-radius: inherit;
          border: 1px solid rgba(34,211,238,0.22);
        }

        .brand-mark::before {
          inset: -8px;
          animation: iconPulse 3s ease-in-out infinite;
        }

        .brand-mark::after {
          inset: 11px;
          border-color: rgba(139,92,246,0.34);
          animation: iconPulse 3s ease-in-out infinite -1.5s;
        }

        .brand-meta {
          width: max-content;
          margin-bottom: 7px;
          padding: 5px 10px;
          border-radius: 999px;
          color: ${isDark ? "var(--cyan)" : "#1d4ed8"};
          background: ${isDark ? "rgba(34,211,238,0.09)" : "rgba(37,99,235,0.08)"};
          border: 1px solid ${isDark ? "rgba(34,211,238,0.18)" : "rgba(37,99,235,0.14)"};
          direction: ltr;
          font-size: 0.68rem;
          font-weight: 950;
          letter-spacing: 0.13em;
        }

        .form-title {
          margin: 0;
          font-size: 2.12rem;
          line-height: 1.14;
          font-weight: 950;
          letter-spacing: -0.06em;
          color: var(--form-title);
        }

        .form-subtitle {
          margin: 10px 0 0;
          color: var(--form-sub);
          line-height: 1.9;
          font-size: 0.94rem;
          font-weight: 650;
        }

        .notice-box {
          position: relative;
          z-index: 3;
          margin-bottom: 24px;
          padding: 15px 16px;
          border-radius: 18px;
          color: var(--form-sub);
          background: ${isDark ? "rgba(15,23,42,0.42)" : "rgba(255,255,255,0.52)"};
          border: 1px solid ${isDark ? "rgba(148,163,184,0.14)" : "rgba(37,99,235,0.10)"};
          line-height: 1.9;
          font-size: 0.86rem;
          font-weight: 650;
        }

        .form {
          position: relative;
          z-index: 3;
        }

        .field {
          margin-bottom: 19px;
        }

        .field-label {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 9px;
          color: ${isDark ? "#dbeafe" : "#1e293b"};
          font-size: 0.88rem;
          font-weight: 900;
        }

        .field-label small {
          direction: ltr;
          color: ${isDark ? "rgba(148,163,184,0.86)" : "rgba(71,85,105,0.66)"};
          font-size: 0.64rem;
          letter-spacing: 0.08em;
          font-weight: 900;
        }

        .field-shell {
          position: relative;
        }

        .field-shell::before {
          content: "";
          position: absolute;
          inset: -1px;
          border-radius: 21px;
          background: linear-gradient(120deg, rgba(34,211,238,0.62), rgba(139,92,246,0.28), transparent 62%);
          opacity: 0;
          transition: opacity 180ms ease;
        }

        .field-shell:focus-within::before {
          opacity: 1;
        }

        .field-icon {
          position: absolute;
          z-index: 3;
          right: 16px;
          top: 50%;
          transform: translateY(-50%);
          color: ${isDark ? "rgba(148,163,184,0.94)" : "rgba(71,85,105,0.72)"};
          display: flex;
          pointer-events: none;
        }

        .input {
          position: relative;
          z-index: 2;
          width: 100%;
          height: 58px;
          border: 1px solid ${isDark ? "rgba(125,211,252,0.18)" : "rgba(37,99,235,0.15)"};
          border-radius: 20px;
          background:
            linear-gradient(180deg, rgba(255,255,255,${isDark ? 0.07 : 0.58}), transparent),
            var(--input-bg);
          color: var(--input-text);
          outline: none;
          padding: 0 50px 0 20px;
          font-size: 0.96rem;
          font-weight: 650;
          box-shadow:
            0 14px 30px rgba(0,0,0,${isDark ? 0.16 : 0.07}),
            0 1px 0 rgba(255,255,255,0.12) inset;
          transition:
            border-color 170ms ease,
            box-shadow 170ms ease,
            transform 170ms ease,
            background 170ms ease;
        }

        .input::placeholder {
          color: ${isDark ? "rgba(148,163,184,0.72)" : "rgba(100,116,139,0.68)"};
          font-weight: 500;
        }

        .input:hover {
          border-color: rgba(34,211,238,0.42);
        }

        .input:focus {
          border-color: rgba(34,211,238,0.88);
          background:
            linear-gradient(180deg, rgba(34,211,238,0.08), transparent),
            ${isDark ? "rgba(15,23,42,0.68)" : "rgba(255,255,255,0.80)"};
          box-shadow:
            0 0 0 4px rgba(34,211,238,0.11),
            0 0 38px rgba(34,211,238,0.16),
            0 1px 0 rgba(255,255,255,0.12) inset;
          transform: translateY(-1px);
        }

        .input.has-error {
          border-color: rgba(251,113,133,0.92);
          box-shadow: 0 0 0 4px rgba(251,113,133,0.12);
        }

        .field-error {
          margin: 7px 4px 0 0;
          color: var(--red);
          font-size: 0.76rem;
          font-weight: 850;
        }

        .form-error {
          margin-bottom: 18px;
          padding: 12px 14px;
          border-radius: 16px;
          color: ${isDark ? "#fecdd3" : "#be123c"};
          background: rgba(244,63,94,0.11);
          border: 1px solid rgba(251,113,133,0.30);
          font-size: 0.84rem;
          font-weight: 850;
          text-align: center;
          box-shadow: 0 0 24px rgba(251,113,133,0.08);
        }

        .submit-btn,
        .primary-link {
          width: 100%;
          height: 60px;
          border: 0;
          border-radius: 21px;
          color: white;
          cursor: pointer;
          overflow: hidden;
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          font-size: 1rem;
          font-weight: 950;
          letter-spacing: -0.01em;
          background:
            linear-gradient(90deg, rgba(255,255,255,0.20), transparent 20%, transparent 80%, rgba(255,255,255,0.18)),
            linear-gradient(135deg, var(--blue), var(--cyan) 48%, var(--violet));
          box-shadow:
            0 18px 40px rgba(34,211,238,0.26),
            0 0 0 1px rgba(255,255,255,0.14) inset;
          transition: transform 170ms ease, box-shadow 170ms ease, opacity 170ms ease;
          text-decoration: none;
        }

        .submit-btn::before,
        .primary-link::before {
          content: "";
          position: absolute;
          inset: 0;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.38), transparent);
          transform: translateX(115%);
          animation: buttonFlash 3.3s ease-in-out infinite;
        }

        .submit-btn::after,
        .primary-link::after {
          content: "";
          position: absolute;
          inset: 2px;
          border-radius: 19px;
          border: 1px solid rgba(255,255,255,0.18);
          pointer-events: none;
        }

        .submit-btn:hover:not(:disabled),
        .primary-link:hover {
          transform: translateY(-2px);
          box-shadow:
            0 26px 48px rgba(34,211,238,0.33),
            0 0 42px rgba(139,92,246,0.20),
            0 0 0 1px rgba(255,255,255,0.18) inset;
        }

        .submit-btn:disabled {
          cursor: not-allowed;
          opacity: 0.68;
        }

        .secondary-btn,
        .back-link {
          width: 100%;
          height: 48px;
          border-radius: 17px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          text-decoration: none;
          cursor: pointer;
          color: ${isDark ? "rgba(103,232,249,0.92)" : "#2563eb"};
          background: ${isDark ? "rgba(34,211,238,0.055)" : "rgba(37,99,235,0.055)"};
          border: 1px solid ${isDark ? "rgba(34,211,238,0.14)" : "rgba(37,99,235,0.10)"};
          font-size: 0.86rem;
          font-weight: 850;
          transition: transform 150ms ease, background 150ms ease, box-shadow 150ms ease;
        }

        .secondary-btn:hover,
        .back-link:hover {
          transform: translateY(-1px);
          background: ${isDark ? "rgba(34,211,238,0.10)" : "rgba(37,99,235,0.10)"};
          box-shadow: 0 0 18px rgba(34,211,238,0.12);
        }

        .spinner {
          width: 20px;
          height: 20px;
          border-radius: 50%;
          border: 2px solid rgba(255,255,255,0.30);
          border-top-color: white;
          animation: spin 850ms linear infinite;
        }

        .success-state {
          position: relative;
          z-index: 3;
          text-align: center;
        }

        .success-mark {
          width: 92px;
          height: 92px;
          margin: 2px auto 24px;
          border-radius: 32px;
          display: grid;
          place-items: center;
          color: white;
          background:
            radial-gradient(circle at 30% 22%, rgba(255,255,255,0.32), transparent 34%),
            linear-gradient(135deg, #10b981, #22d3ee);
          box-shadow:
            0 18px 45px rgba(16,185,129,0.22),
            0 0 42px rgba(34,211,238,0.20);
        }

        .success-title {
          margin: 0 0 14px;
          color: var(--form-title);
          font-size: 1.55rem;
          font-weight: 950;
          letter-spacing: -0.04em;
        }

        .success-text {
          margin: 0 0 28px;
          color: var(--form-sub);
          line-height: 2;
          font-size: 0.94rem;
          font-weight: 650;
        }

        .success-text strong {
          color: ${isDark ? "var(--cyan)" : "#2563eb"};
          font-weight: 950;
        }

        .action-stack {
          display: grid;
          gap: 12px;
        }

        .card-footer {
          position: relative;
          z-index: 3;
          margin-top: 24px;
          padding-top: 18px;
          border-top: 1px solid ${isDark ? "rgba(148,163,184,0.14)" : "rgba(37,99,235,0.10)"};
          display: flex;
          align-items: center;
          justify-content: space-between;
          color: ${isDark ? "rgba(203,213,225,0.66)" : "rgba(71,85,105,0.64)"};
          font-size: 0.78rem;
          font-weight: 750;
        }

        .floating-dots {
          position: absolute;
          inset: 0;
          z-index: 3;
          pointer-events: none;
          overflow: hidden;
        }

        .dot {
          position: absolute;
          width: 3px;
          height: 3px;
          border-radius: 50%;
          background: rgba(34,211,238,0.88);
          box-shadow: 0 0 15px rgba(34,211,238,0.78);
          opacity: 0;
          animation: dotRise 8s linear infinite;
        }

        .dot:nth-child(1) { right: 12%; bottom: 7%; animation-delay: -1s; }
        .dot:nth-child(2) { right: 34%; bottom: 16%; animation-delay: -4s; }
        .dot:nth-child(3) { right: 52%; bottom: 8%; animation-delay: -6s; }
        .dot:nth-child(4) { left: 24%; bottom: 18%; animation-delay: -2s; }
        .dot:nth-child(5) { left: 12%; bottom: 27%; animation-delay: -7s; }
        .dot:nth-child(6) { left: 42%; bottom: 12%; animation-delay: -3s; }
        .dot:nth-child(7) { left: 56%; bottom: 30%; animation-delay: -8s; }
        .dot:nth-child(8) { right: 63%; bottom: 20%; animation-delay: -5s; }

        @property --angle {
          syntax: "<angle>";
          initial-value: 0deg;
          inherits: false;
        }

        @keyframes borderFlow {
          to { --angle: 360deg; }
        }

        @keyframes auroraRotate {
          to { transform: rotate(360deg); }
        }

        @keyframes gridDepth {
          from { background-position: 0 0; }
          to { background-position: 0 54px; }
        }

        @keyframes scanNoise {
          from { background-position: 0 0; }
          to { background-position: 0 130px; }
        }

        @keyframes matrixDrop {
          from { transform: translateY(-42%); }
          to { transform: translateY(42%); }
        }

        @keyframes orbMove {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          50% { transform: translate3d(22px, -18px, 0) scale(1.06); }
        }

        @keyframes spinRight {
          to { transform: rotate(360deg); }
        }

        @keyframes spinLeft {
          to { transform: rotate(-360deg); }
        }

        @keyframes pulseCore {
          0%, 100% { opacity: 0.46; transform: scale(1); }
          50% { opacity: 0.96; transform: scale(1.05); }
        }

        @keyframes gateBeam {
          0%, 100% { transform: translateY(-170px); opacity: 0.18; }
          48%, 55% { opacity: 0.94; }
          50% { transform: translateY(160px); }
        }

        @keyframes coreFloat {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-12px); }
        }

        @keyframes faceScanner {
          0%, 100% { transform: translateY(-24px); opacity: 0.48; }
          50% { transform: translateY(40px); opacity: 1; }
        }

        @keyframes cornerPulse {
          0%, 100% { opacity: 0.52; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.10); }
        }

        @keyframes formScan {
          0%, 100% { transform: translateY(0); opacity: 0.32; }
          50% { transform: translateY(600px); opacity: 0.88; }
        }

        @keyframes smallCornerPulse {
          0%, 100% { opacity: 0.50; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.08); }
        }

        @keyframes iconPulse {
          0%, 100% { opacity: 0.44; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.04); }
        }

        @keyframes buttonFlash {
          0%, 42% { transform: translateX(115%); }
          58%, 100% { transform: translateX(-115%); }
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        @keyframes dotRise {
          0% { transform: translateY(0); opacity: 0; }
          20% { opacity: 0.68; }
          100% { transform: translateY(-76vh); opacity: 0; }
        }

        @media (max-width: 1120px) {
          .recovery-stage {
            grid-template-columns: 1fr 440px;
            gap: 28px;
          }

          .gate {
            width: min(520px, 43vw);
          }
        }

        @media (max-width: 920px) {
          .recovery-login {
            position: relative;
            height: auto;
            min-height: 100dvh;
            overflow: auto;
            padding: 24px;
          }

          .theme-toggle {
            top: 18px;
            left: 18px;
          }

          .recovery-stage {
            width: 100%;
            min-height: auto;
            grid-template-columns: 1fr;
          }

          .holo-zone {
            display: none;
          }

          .form-wrap {
            max-width: 520px;
            margin: auto;
          }

          .form-card {
            min-height: auto;
            padding: 34px 28px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .recovery-login *,
          .recovery-login *::before,
          .recovery-login *::after {
            animation-duration: 0.001ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.001ms !important;
          }
        }
      `}</style>

      <button type="button" className="theme-toggle" onClick={handleThemeToggle} aria-label={activeTheme === "dark" ? "تغییر به حالت روشن" : "تغییر به حالت تاریک"} title={activeTheme === "dark" ? "حالت روشن" : "حالت تاریک"}>
        {activeTheme === "dark" ? <SunIcon /> : <MoonIcon />}
      </button>

      <div className="aurora" />
      <div className="orb one" />
      <div className="orb two" />
      <div className="orb three" />

      <div className="matrix-rain" aria-hidden="true">
        {Array.from({ length: 18 }).map((_, col) => (
          <div key={col} className="matrix-col" style={{ "--i": col } as CSSProperties}>
            {Array.from({ length: 16 }).map((_, row) => (
              <span key={row}>{codeRain[(col + row) % codeRain.length]}</span>
            ))}
          </div>
        ))}
      </div>

      <div className="floating-dots" aria-hidden="true">
        {Array.from({ length: 8 }).map((_, index) => (
          <span key={index} className="dot" />
        ))}
      </div>

      <section className="recovery-stage">
        <div className="holo-zone" aria-hidden="true">
          <div className="gate">
            <div className="gate-ring one" />
            <div className="gate-ring two" />
            <div className="gate-ring three" />
            <div className="gate-ring four" />
            <div className="gate-beam" />

            <div className="scan-corners">
              <span />
              <span />
              <span />
              <span />
            </div>

            <div className="gate-core">
              <div className="key-core">
                <RecoveryKeyIcon />
              </div>
            </div>
          </div>
        </div>

        <div className="form-wrap">
          <div className="form-card">
            <span className="form-corner tr" />
            <span className="form-corner tl" />
            <span className="form-corner br" />
            <span className="form-corner bl" />

            <header className="brand">
              <div className="brand-mark" aria-hidden="true">
                <RecoveryKeyIcon />
              </div>

              <div>
                <div className="brand-meta">RECOVERY GATE</div>
                <h2 className="form-title">{isSubmitted ? "درخواست ثبت شد" : "بازیابی رمز عبور"}</h2>
                <p className="form-subtitle">{isSubmitted ? "راهنمای بازیابی برای حساب شما ارسال شد" : "نام کاربری خود را برای شروع فرایند وارد کنید"}</p>
              </div>
            </header>

            {!isSubmitted ? (
              <form className="form" onSubmit={handleSubmit}>
                <div className="notice-box">لینک یا راهنمای بازیابی رمز عبور به ایمیل ثبت‌شده حساب شما ارسال خواهد شد. لطفاً نام کاربری را دقیق وارد کنید.</div>

                <div className="field">
                  <label className="field-label" htmlFor="username">
                    <span>نام کاربری</span>
                    <small>IDENTITY</small>
                  </label>

                  <div className="field-shell">
                    <span className="field-icon" aria-hidden="true">
                      <UserIcon />
                    </span>

                    <input id="username" className={`input ${error ? "has-error" : ""}`} type="text" value={username} onChange={handleUsernameChange} placeholder="نام کاربری خود را وارد کنید" autoComplete="username" />
                  </div>

                  {error && <p className="field-error">{error}</p>}
                </div>

                <button className="submit-btn" type="submit" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <span className="spinner" />
                      <span>در حال ثبت درخواست...</span>
                    </>
                  ) : (
                    <>
                      <span>ارسال لینک بازیابی</span>
                      <ArrowIcon />
                    </>
                  )}
                </button>

                <div style={{ marginTop: 12 }}>
                  <Link className="back-link" href="/auth/login">
                    بازگشت به صفحه ورود
                  </Link>
                </div>
              </form>
            ) : (
              <div className="success-state">
                <div className="success-mark">
                  <CheckIcon />
                </div>

                <h3 className="success-title">لینک بازیابی ارسال شد</h3>

                <p className="success-text">
                  راهنمای بازیابی رمز عبور برای حساب کاربری <strong>{username}</strong> ارسال شد. صندوق ورودی ایمیل خود را بررسی کنید.
                </p>

                <div className="action-stack">
                  <button type="button" className="secondary-btn" onClick={() => setIsSubmitted(false)}>
                    ارسال مجدد
                  </button>

                  <Link className="primary-link" href="/auth/login">
                    بازگشت به صفحه ورود
                  </Link>
                </div>
              </div>
            )}

            <footer className="card-footer">
              <span>Secure Recovery</span>
              <span>Nikan Access</span>
            </footer>
          </div>
        </div>
      </section>
    </main>
  );
}

function RecoveryKeyIcon() {
  return (
    <svg width="50" height="50" viewBox="0 0 64 64" fill="none">
      <path d="M25 35C18.9249 35 14 30.0751 14 24C14 17.9249 18.9249 13 25 13C31.0751 13 36 17.9249 36 24C36 30.0751 31.0751 35 25 35Z" stroke="#22d3ee" strokeWidth="3" />
      <path d="M33 32L51 50M42 41L47 36M47 46L52 41" stroke="#8b5cf6" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M21 24C21 21.7909 22.7909 20 25 20" stroke="#22d3ee" strokeWidth="2" strokeLinecap="round" />
      <path d="M12 13L6 13M13 52L7 58M52 12L58 6" stroke="#2563eb" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none">
      <path d="M20 21C20 17.2 16.4 14.5 12 14.5C7.6 14.5 4 17.2 4 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M12 12C14.4853 12 16.5 9.98528 16.5 7.5C16.5 5.01472 14.4853 3 12 3C9.51472 3 7.5 5.01472 7.5 7.5C7.5 9.98528 9.51472 12 12 12Z" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="42" height="42" viewBox="0 0 24 24" fill="none">
      <path d="M5 12.5L10 17.5L20 7" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none">
      <path d="M5 12H19" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M13 6L19 12L13 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="2" />
      <path d="M12 2V5M12 19V22M4.93 4.93L7.05 7.05M16.95 16.95L19.07 19.07M2 12H5M19 12H22M4.93 19.07L7.05 16.95M16.95 7.05L19.07 4.93" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none">
      <path
        d="M21 14.4C19.78 15.04 18.39 15.4 16.92 15.4C12.33 15.4 8.6 11.67 8.6 7.08C8.6 5.61 8.96 4.22 9.6 3C5.8 4.06 3 7.55 3 11.7C3 16.84 7.16 21 12.3 21C16.45 21 19.94 18.2 21 14.4Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}
