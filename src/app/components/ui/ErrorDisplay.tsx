// src/app/components/ui/ErrorDisplay.tsx
import React from "react";

type ErrorDisplayProps = {
  message: string;
  onRetry?: () => void;
  type?: "error" | "warning" | "info";
  title?: string;
  className?: string;
};

const ErrorDisplay: React.FC<ErrorDisplayProps> = ({ message, onRetry, type = "error", title, className }) => {
  const getColors = () => {
    switch (type) {
      case "error":
        return {
          background: "rgba(220, 38, 38, 0.2)",
          border: "1px solid rgba(255, 0, 0, 0.3)",
          iconColor: "#ff6b6b",
          icon: "⚠️",
          titleColor: "#ff6b6b",
          textColor: "#ffb8b8",
          buttonBg: "linear-gradient(135deg, #dc2626, #991b1b)",
          glow: "0 0 20px #ff0000, 0 0 40px #ff000040, 0 0 60px #ff000020",
        };
      case "warning":
        return {
          background: "rgba(234, 179, 8, 0.2)",
          border: "1px solid rgba(234, 179, 8, 0.3)",
          iconColor: "#f59e0b",
          icon: "⚠️",
          titleColor: "#f59e0b",
          textColor: "#fef3c7",
          buttonBg: "linear-gradient(135deg, #d97706, #b45309)",
          glow: "0 0 20px #f59e0b, 0 0 40px #f59e0b40, 0 0 60px #f59e0b20",
        };
      case "info":
        return {
          background: "rgba(var(--accent-rgb), 0.16)",
          border: "1px solid rgba(var(--accent-rgb), 0.28)",
          iconColor: "var(--accent)",
          icon: "ℹ️",
          titleColor: "var(--accent)",
          textColor: "var(--foreground)",
          buttonBg: "var(--accent-gradient)",
          glow: "0 0 20px var(--accent-glow)",
        };
    }
  };

  const colors = getColors();

  return (
    <div
      className={className}
      style={{
        textAlign: "center" as const,
        padding: "40px",
        background: colors.background,
        borderRadius: "20px",
        maxWidth: "400px",
        border: colors.border,
        boxShadow: colors.glow,
      }}
    >
      <div
        style={{
          fontSize: "3.5rem",
          marginBottom: "20px",
          animation: "shake 0.5s ease-in-out",
        }}
      >
        {colors.icon}
      </div>

      {title && (
        <p
          style={{
            fontSize: "1.6rem",
            fontWeight: "700",
            marginBottom: "12px",
            color: colors.titleColor,
          }}
        >
          {title}
        </p>
      )}

      <p
        style={{
          color: colors.textColor,
          marginBottom: onRetry ? "25px" : "0",
          lineHeight: "1.6",
        }}
      >
        {message}
      </p>

      {onRetry && (
        <button
          onClick={onRetry}
          style={{
            padding: "12px 24px",
            background: colors.buttonBg,
            color: "white",
            border: "none",
            borderRadius: "12px",
            fontWeight: "700",
            cursor: "pointer",
            fontSize: "1rem",
            transition: "all 0.3s ease",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = "translateY(-2px)";
            e.currentTarget.style.boxShadow = "0 0 5px rgba(196, 0, 0, 0.5)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = "translateY(0)";
            e.currentTarget.style.boxShadow = "none";
          }}
        >
          🔄 تلاش مجدد
        </button>
      )}
    </div>
  );
};

export default ErrorDisplay;
