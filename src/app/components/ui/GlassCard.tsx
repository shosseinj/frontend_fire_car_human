// src/app/components/ui/GlassCard.tsx
import React, { ReactNode } from "react";

type GlassCardProps = {
  children: ReactNode;
  className?: string;
  style?: React.CSSProperties;
  onClick?: () => void;
  hoverable?: boolean;
  glowColor?: string;
  borderRadius?: string | number;
  padding?: string | number;
  background?: string;
  border?: string;
};

const GlassCard: React.FC<GlassCardProps> = ({
  children,
  className,
  style,
  onClick,
  hoverable = false,
  glowColor = "var(--accent-glow)",
  borderRadius = "20px",
  padding = "20px",
  background = "rgba(16, 18, 27, 0.7)",
  border = "1px solid rgba(255, 255, 255, 0.1)",
}) => {
  const glassStyle: React.CSSProperties = {
    background,
    backdropFilter: "blur(12px)",
    border,
    boxShadow: `0 8px 32px rgba(0, 0, 0, 0.3), 0 0 20px ${glowColor}40`,
    borderRadius: typeof borderRadius === "number" ? `${borderRadius}px` : borderRadius,
    padding: typeof padding === "number" ? `${padding}px` : padding,
    transition: "all 0.3s ease",
    ...style,
  };

  const handleMouseEnter = (e: React.MouseEvent<HTMLDivElement>) => {
    if (hoverable) {
      e.currentTarget.style.transform = "translateY(-4px)";
      e.currentTarget.style.boxShadow = `0 12px 40px rgba(0, 0, 0, 0.4), 0 0 30px ${glowColor}`;
    }
  };

  const handleMouseLeave = (e: React.MouseEvent<HTMLDivElement>) => {
    if (hoverable) {
      e.currentTarget.style.transform = "translateY(0)";
      e.currentTarget.style.boxShadow = `0 8px 32px rgba(0, 0, 0, 0.3), 0 0 20px ${glowColor}40`;
    }
  };

  return (
    <div
      className={className}
      style={{
        ...glassStyle,
        cursor: onClick || hoverable ? "pointer" : "default",
      }}
      onClick={onClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {children}
    </div>
  );
};

export default GlassCard;
