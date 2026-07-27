// src/app/components/ui/UserMenu.tsx
"use client";
/* eslint-disable @next/next/no-img-element */

import React, { useState, useRef, useEffect } from "react";
import { useAuth } from "../../providers/AuthProvider";
import { useTheme } from "../../providers/ThemeProvider";
import { useRouter } from "next/navigation";
import { safeProfileImageUrl } from "../../utils/safeMediaUrl";
import { roleLabel } from "../../utils/permissions";

type UserMenuProps = {
  onLogout: () => void;
};

type MenuItem =
  | {
      label: string;
      icon: string;
      action?: () => void;
      danger?: boolean;
      divider?: never;
    }
  | {
      divider: boolean;
      label?: never;
      icon?: never;
      action?: never;
      danger?: never;
    };

const UserMenu: React.FC<UserMenuProps> = ({ onLogout }) => {
  const { user } = useAuth();
  const { theme } = useTheme();
  const profileImageUrl = safeProfileImageUrl(user?.profilePicture);
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const router = useRouter();
  const menuItems: MenuItem[] = [
    { label: "پروفایل", icon: "👤", action: () => router.push("/profile") },
    { label: "تنظیمات", icon: "⚙️", action: () => router.push("/settings") },
    { label: "راهنما", icon: "❓", action: () => router.push("/help") },
    { divider: true },
    { label: "خروج", icon: "🚪", action: onLogout, danger: true },
  ];

  const handleItemClick = (item: MenuItem) => {
    if (item.action) {
      item.action();
    }
    setIsOpen(false);
  };

  return (
    <div ref={menuRef} style={{ position: "relative" }}>
      {/* User Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          padding: "4px 12px 4px 8px",
          background: theme === "dark" ? "rgba(255, 255, 255, 0.05)" : "rgba(var(--accent-rgb), 0.05)",
          borderRadius: "50px",
          border: `1px solid ${theme === "dark" ? "rgba(255, 255, 255, 0.1)" : "rgba(var(--accent-rgb), 0.2)"}`,
          cursor: "pointer",
          transition: "all 0.2s ease",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.backgroundColor = theme === "dark" ? "rgba(255, 255, 255, 0.1)" : "rgba(var(--accent-rgb), 0.1)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.backgroundColor = theme === "dark" ? "rgba(255, 255, 255, 0.05)" : "rgba(var(--accent-rgb), 0.05)";
        }}
      >
        {/* Profile Image or Initial */}
        <div
          style={{
            width: "28px",
            height: "28px",
            borderRadius: "50%",
            overflow: "hidden",
            background: "var(--accent-gradient)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {profileImageUrl ? (
            <img
              src={profileImageUrl}
              decoding="async"
              alt="Profile"
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
              }}
            />
          ) : (
            <span
              style={{
                color: "white",
                fontSize: "0.8rem",
                fontWeight: "600",
              }}
            >
              {user?.username?.charAt(0).toUpperCase() || "👤"}
            </span>
          )}
        </div>
        <span
          style={{
            fontSize: "0.8rem",
            fontWeight: "500",
            color: theme === "dark" ? "#e2e8f0" : "#1e293b",
            maxWidth: "120px",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {user?.username || "کاربر"}
        </span>
        <span style={{ fontSize: "var(--app-font-size-sm)", color: theme === "dark" ? "#94a3b8" : "#64748b" }}>▼</span>
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div
          style={{
            position: "absolute",
            top: "calc(100% + 8px)",
            right: 0,
            minWidth: "220px",
            backgroundColor: theme === "dark" ? "rgba(17, 24, 39, 0.98)" : "rgba(255, 255, 255, 0.98)",
            backdropFilter: "blur(12px)",
            border: `1px solid ${theme === "dark" ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.1)"}`,
            borderRadius: "12px",
            boxShadow: theme === "dark" ? "0 8px 32px rgba(0, 0, 0, 0.3)" : "0 8px 32px rgba(0, 0, 0, 0.15)",
            zIndex: 1000,
            overflow: "hidden",
          }}
        >
          {/* User info header in dropdown */}
          <div
            style={{
              padding: "12px 16px",
              display: "flex",
              alignItems: "center",
              gap: "12px",
              borderBottom: `1px solid ${theme === "dark" ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.1)"}`,
            }}
          >
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "50%",
                overflow: "hidden",
                background: "var(--accent-gradient)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {profileImageUrl ? (
                <img
                  src={profileImageUrl}
                  decoding="async"
                  alt="Profile"
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                  }}
                />
              ) : (
                <span
                  style={{
                    color: "white",
                    fontSize: "1rem",
                    fontWeight: "600",
                  }}
                >
                  {user?.username?.charAt(0).toUpperCase() || "👤"}
                </span>
              )}
            </div>
            <div>
              <div
                style={{
                  fontSize: "0.85rem",
                  fontWeight: "600",
                  color: theme === "dark" ? "#e2e8f0" : "#1e293b",
                }}
              >
                {user?.full_name || user?.username}{" "}
              </div>
              <div
                style={{
                  fontSize: "var(--app-font-size-sm)",
                  color: theme === "dark" ? "#94a3b8" : "#64748b",
                }}
              >
                @{user?.username} · {roleLabel(user?.role)}
              </div>
            </div>
          </div>

          {menuItems.map((item, index) => {
            if ("divider" in item && item.divider) {
              return (
                <div
                  key={`divider-${index}`}
                  style={{
                    height: "1px",
                    backgroundColor: theme === "dark" ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.1)",
                    margin: "4px 0",
                  }}
                />
              );
            }

            return (
              <button
                key={item.label}
                onClick={() => handleItemClick(item)}
                style={{
                  width: "100%",
                  padding: "10px 16px",
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  border: "none",
                  background: "transparent",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                  color: item.danger ? "#ef4444" : theme === "dark" ? "#e2e8f0" : "#1e293b",
                  fontSize: "0.9rem",
                  textAlign: "right",
                  fontFamily: "inherit",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = theme === "dark" ? "rgba(255, 255, 255, 0.05)" : "rgba(0, 0, 0, 0.05)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = "transparent";
                }}
              >
                <span style={{ fontSize: "1rem" }}>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default UserMenu;
