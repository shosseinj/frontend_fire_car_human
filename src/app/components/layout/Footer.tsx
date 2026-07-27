// src/app/components/layout/Footer.tsx
import React from "react";

type FooterProps = {
  fastApiUrl: string;
  wsUrl: string;
  totalPersons: number;
  className?: string;
};

const Footer: React.FC<FooterProps> = ({ fastApiUrl, wsUrl, totalPersons, className }) => {
  const glassStyle: React.CSSProperties = {
    background: "rgba(16, 18, 27, 0.7)",
    backdropFilter: "blur(12px)",
    border: "1px solid rgba(255, 255, 255, 0.1)",
    boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3)",
  };

  return (
    <footer
      className={className}
      style={{
        marginTop: "20px",
        paddingTop: "20px",
        borderTop: "1px solid rgba(255, 255, 255, 0.1)",
        textAlign: "center",
        color: "#64748b",
        fontSize: "0.9rem",
        ...glassStyle,
        padding: "15px",
        borderRadius: "16px",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div style={{ textAlign: "right" }}>
          <div
            style={{
              color: "var(--accent)",
              fontWeight: "700",
              marginBottom: "5px",
            }}
          >
            سامانه تشخیص چهره هوش مصنوعی به صورت آنلاین
          </div>
        </div>
        <div
          style={{
            color: "#94a3b8",
            fontSize: "0.9rem",
            fontFamily: "'JetBrains Mono', monospace",
          }}
        >
          {new Date().toLocaleTimeString("fa-IR", {
            hour: "2-digit",
            minute: "2-digit",
          })}{" "}
          | شناسایی: {totalPersons} نفر
        </div>
      </div>
    </footer>
  );
};

export default React.memo(Footer);
