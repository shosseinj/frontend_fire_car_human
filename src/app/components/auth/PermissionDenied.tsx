"use client";

import { useRouter } from "next/navigation";

export default function PermissionDenied({ message = "شما مجوز مشاهده این بخش را ندارید." }: { message?: string }) {
  const router = useRouter();
  return (
    <section
      dir="rtl"
      role="alert"
      style={{
        margin: "auto",
        width: "min(680px, calc(100% - 32px))",
        padding: "32px",
        borderRadius: "18px",
        border: "1px solid var(--border)",
        background: "var(--surface, rgba(15, 23, 42, 0.04))",
        textAlign: "center",
        boxShadow: "0 16px 48px rgba(15, 23, 42, 0.08)",
      }}
    >
      <div aria-hidden="true" style={{ fontSize: 42, marginBottom: 12 }}>🔒</div>
      <h2 style={{ margin: "0 0 8px", color: "var(--text-primary)" }}>دسترسی به این بخش محدود است</h2>
      <p style={{ margin: "0 auto 22px", color: "var(--text-muted)", lineHeight: 1.9 }}>{message}</p>
      <button
        type="button"
        onClick={() => router.push("/")}
        style={{
          border: "1px solid rgba(var(--accent-rgb), 0.28)",
          background: "rgba(var(--accent-rgb), 0.12)",
          color: "var(--accent)",
          borderRadius: 10,
          padding: "10px 18px",
          fontFamily: "var(--app-font-family)",
          fontWeight: 700,
          cursor: "pointer",
        }}
      >
        بازگشت به صفحه اصلی
      </button>
    </section>
  );
}
