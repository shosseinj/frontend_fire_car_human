// src/app/attendance-reports/components/UI.tsx

import React, { memo, CSSProperties, ReactNode } from "react";
import { token, useDark } from "../utils/shared";

// ─── Card ──────────────────────────────────────────────────────
export const Card = memo(({ children, style, className }: { children: ReactNode; style?: CSSProperties; className?: string }) => {
  const isDark = useDark();
  return (
    <div className={className} style={{
      background: token.glass(isDark),
      backdropFilter: "blur(10px)",
      border: token.border(isDark),
      borderRadius: token.card,
      padding: "16px",
      ...style,
    }}>
      {children}
    </div>
  );
});
Card.displayName = "Card";

// ─── ActionBtn ─────────────────────────────────────────────────
export const ActionBtn = memo(({
  gradient = "var(--accent-gradient)",
  shadow = "rgba(var(--accent-rgb), 0.3)",
  style,
  children,
  onClick,
  disabled,
}: {
  gradient?: string;
  shadow?: string;
  style?: CSSProperties;
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
}) => (
  <button
    onClick={onClick}
    disabled={disabled}
    style={{
      padding: "7px 20px",
      borderRadius: token.btn,
      border: "none",
      background: gradient,
      color: "white",
      fontWeight: 600,
      fontSize: "0.85rem",
      cursor: disabled ? "not-allowed" : "pointer",
      boxShadow: `0 2px 10px ${shadow}`,
      transition: token.transition,
      display: "flex",
      alignItems: "center",
      gap: "6px",
      whiteSpace: "nowrap" as const,
      opacity: disabled ? 0.6 : 1,
      ...style,
    }}
  >
    {children}
  </button>
));
ActionBtn.displayName = "ActionBtn";

// ─── FilterLabel ──────────────────────────────────────────────
export const FilterLabel = ({ children }: { children: ReactNode }) => (
  <span style={{ color: token.muted, fontSize: "var(--app-font-size-sm)", fontWeight: 600, whiteSpace: "nowrap" as const }}>{children}</span>
);

// ─── FilterGroup ──────────────────────────────────────────────
export const FilterGroup = ({ label, children }: { label: string; children: ReactNode }) => (
  <div style={{ display: "flex", alignItems: "center", gap: "6px", flexShrink: 0 }}>
    <FilterLabel>{label}</FilterLabel>
    {children}
  </div>
);

// ─── Alert ─────────────────────────────────────────────────────
export const Alert = memo(({ type, message }: { type: "success" | "error"; message: string }) => {
  const isSuccess = type === "success";
  return (
    <div style={{
      padding: "8px 12px",
      background: isSuccess ? "rgba(34,197,94,0.1)" : "rgba(239,68,68,0.1)",
      border: `1px solid ${isSuccess ? "rgba(34,197,94,0.3)" : "rgba(239,68,68,0.3)"}`,
      borderRadius: "8px",
      color: isSuccess ? "#22c55e" : "#ef4444",
      textAlign: "center" as const,
    }}>
      {isSuccess ? "✅" : "⚠️"} {message}
    </div>
  );
});
Alert.displayName = "Alert";

// ─── SimpleModal ──────────────────────────────────────────────
export const SimpleModal = memo(({ isOpen, onClose, title, children }: {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) => {
  const isDark = useDark();
  if (!isOpen) return null;
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.7)",
        backdropFilter: "blur(8px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: isDark ? "rgba(16,18,27,0.95)" : "rgba(255,255,255,0.95)",
          borderRadius: "16px",
          padding: "24px",
          maxWidth: "550px",
          width: "90%",
          maxHeight: "90vh",
          overflowY: "auto",
          border: isDark ? "1px solid rgba(255,255,255,0.1)" : "1px solid rgba(0,0,0,0.1)",
          boxShadow: isDark ? "0 8px 32px rgba(0,0,0,0.4)" : "0 8px 32px rgba(0,0,0,0.1)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 style={{ fontSize: "1.2rem", fontWeight: 700, marginBottom: "16px", color: isDark ? "#f1f5f9" : "#0f172a" }}>
          {title}
        </h3>
        {children}
      </div>
    </div>
  );
});
SimpleModal.displayName = "SimpleModal";

// ─── DeleteModal ──────────────────────────────────────────────
export const DeleteModal = memo(({ show, name, entity, onConfirm, onCancel }: {
  show: boolean;
  name: string;
  entity: string;
  onConfirm: () => void;
  onCancel: () => void;
}) => {
  const isDark = useDark();
  return (
    <SimpleModal isOpen={show} onClose={onCancel} title="🗑️ تأیید حذف">
      <p style={{ textAlign: "center" as const, color: isDark ? "#f1f5f9" : "#0f172a" }}>
        آیا از حذف {entity} <strong>"{name}"</strong> اطمینان دارید؟
      </p>
      <div style={{ display: "flex", gap: "12px", justifyContent: "center", marginTop: "20px" }}>
        <button onClick={onConfirm} style={{ padding: "8px 24px", borderRadius: "8px", border: "none", background: "#ef4444", color: "white", cursor: "pointer", fontWeight: 600 }}>
          بله، حذف شود
        </button>
        <button onClick={onCancel} style={{ padding: "8px 24px", borderRadius: "8px", border: `1px solid ${isDark ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.2)"}`, background: "transparent", color: isDark ? "#f1f5f9" : "#0f172a", cursor: "pointer", fontWeight: 500 }}>
          انصراف
        </button>
      </div>
    </SimpleModal>
  );
});
DeleteModal.displayName = "DeleteModal";

// ─── formBtnRow ───────────────────────────────────────────────
export const formBtnRow = (isDark: boolean, onCancel: () => void, submitLabel: string, gradient: string) => (
  <div style={{ display: "flex", gap: "12px", justifyContent: "flex-end", marginTop: "8px" }}>
    <button type="button" onClick={onCancel} style={{ padding: "8px 20px", borderRadius: "8px", border: `1px solid ${isDark ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.2)"}`, background: "transparent", color: isDark ? "#f1f5f9" : "#0f172a", cursor: "pointer", fontWeight: 500 }}>
      انصراف
    </button>
    <button type="submit" style={{ padding: "8px 20px", borderRadius: "8px", border: "none", background: gradient, color: "white", cursor: "pointer", fontWeight: 600 }}>
      {submitLabel}
    </button>
  </div>
);

// ─── PersonnelCell (برای نمایش نام پرسنل در جدول) ────────────
export const PersonnelCell = memo(({ row, isDark }: { row: { full_name?: string; person?: string }; isDark: boolean }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: "2px", padding: "4px 0", lineHeight: 1.3 }}>
    <span style={{ fontWeight: 700, color: isDark ? "#f1f5f9" : "#0f172a", fontSize: "0.93rem" }}>
      {row.full_name || "—"}
    </span>
    <span style={{ fontFamily: "'Space Mono',monospace", fontSize: "var(--app-font-size-2xs)", color: token.muted }}>
      {row.person || "—"}
    </span>
  </div>
));
PersonnelCell.displayName = "PersonnelCell";