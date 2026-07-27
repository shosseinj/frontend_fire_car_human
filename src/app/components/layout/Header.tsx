// src/app/components/layout/Header.tsx
"use client";

/* eslint-disable @next/next/no-img-element */

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import ThemeToggle from "../ui/ThemeToggle";
import {
  clearAuthStorage,
  useAuth,
} from "../../providers/AuthProvider";
import { roleLabel } from "../../utils/permissions";
import { safeProfileImageUrl } from "../../utils/safeMediaUrl";

type HeaderProps = {
  title: string;
  subtitle: string;
  className?: string;
  showThemeToggle?: boolean;
  showBackButton?: boolean;
  children?: React.ReactNode;
  onMenuClick?: () => void;
  isMenuOpen?: boolean;
};

type HeaderIconName =
  | "user"
  | "settings"
  | "sliders"
  | "calendar"
  | "help"
  | "logout"
  | "chevron"
  | "arrow"
  | "shield";

type HeaderMenuItem =
  | {
      type: "item";
      label: string;
      icon: HeaderIconName;
      action: () => void;
      danger?: boolean;
    }
  | {
      type: "divider";
    };

type HeaderIconProps = {
  name: HeaderIconName;
  size?: number;
  className?: string;
};

function HeaderIcon({
  name,
  size = 19,
  className,
}: HeaderIconProps) {
  const commonProps = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.9,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
    "aria-hidden": true,
  };

  switch (name) {
    case "user":
      return (
        <svg {...commonProps}>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0" />
        </svg>
      );

    case "settings":
      return (
        <svg {...commonProps}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.83 2.83-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.03 1.56V21h-4v-.08A1.7 1.7 0 0 0 9 19.36a1.7 1.7 0 0 0-1.88.34l-.06.06-2.83-2.83.06-.06A1.7 1.7 0 0 0 4.63 15 1.7 1.7 0 0 0 3.08 14H3v-4h.08A1.7 1.7 0 0 0 4.64 9a1.7 1.7 0 0 0-.34-1.88l-.06-.06 2.83-2.83.06.06A1.7 1.7 0 0 0 9 4.63 1.7 1.7 0 0 0 10 3.08V3h4v.08A1.7 1.7 0 0 0 15 4.64a1.7 1.7 0 0 0 1.88-.34l.06-.06 2.83 2.83-.06.06A1.7 1.7 0 0 0 19.37 9 1.7 1.7 0 0 0 20.92 10H21v4h-.08A1.7 1.7 0 0 0 19.4 15Z" />
        </svg>
      );

    case "sliders":
      return (
        <svg {...commonProps}>
          <path d="M4 7h10" />
          <path d="M18 7h2" />
          <circle cx="16" cy="7" r="2" />

          <path d="M4 17h2" />
          <path d="M10 17h10" />
          <circle cx="8" cy="17" r="2" />

          <path d="M4 12h5" />
          <path d="M13 12h7" />
          <circle cx="11" cy="12" r="2" />
        </svg>
      );

    case "calendar":
      return (
        <svg {...commonProps}>
          <rect
            x="3"
            y="5"
            width="18"
            height="16"
            rx="2"
          />

          <path d="M16 3v4" />
          <path d="M8 3v4" />
          <path d="M3 10h18" />

          <path d="M8 14h.01" />
          <path d="M12 14h.01" />
          <path d="M16 14h.01" />

          <path d="M8 17h.01" />
          <path d="M12 17h.01" />
        </svg>
      );

    case "help":
      return (
        <svg {...commonProps}>
          <circle cx="12" cy="12" r="9" />
          <path d="M9.7 9a2.5 2.5 0 1 1 3.8 2.12c-.9.55-1.5 1.08-1.5 2.38" />
          <path d="M12 17h.01" />
        </svg>
      );

    case "logout":
      return (
        <svg {...commonProps}>
          <path d="M10 17l5-5-5-5" />
          <path d="M15 12H3" />
          <path d="M15 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" />
        </svg>
      );

    case "chevron":
      return (
        <svg {...commonProps}>
          <path d="m7 10 5 5 5-5" />
        </svg>
      );

    case "arrow":
      return (
        <svg {...commonProps}>
          <path d="M19 12H5" />
          <path d="m12 19-7-7 7-7" />
        </svg>
      );

    case "shield":
      return (
        <svg {...commonProps}>
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );

    default:
      return null;
  }
}

const Header: React.FC<HeaderProps> = ({
  title,
  subtitle,
  className = "",
  showThemeToggle = true,
  showBackButton = false,
  children,
  onMenuClick,
  isMenuOpen = false,
}) => {
  const router = useRouter();
  const { user, logout } = useAuth();

  const [showUserMenu, setShowUserMenu] =
    useState(false);

  const userMenuRef =
    useRef<HTMLDivElement>(null);

  const profileImageUrl = safeProfileImageUrl(
    user?.profilePicture,
  );

  const displayName =
    user?.full_name ||
    user?.username ||
    "کاربر";

  const usernameInitial =
    user?.username?.charAt(0).toUpperCase() ||
    "U";

  useEffect(() => {
    const handleClickOutside = (
      event: MouseEvent,
    ) => {
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(
          event.target as Node,
        )
      ) {
        setShowUserMenu(false);
      }
    };

    const handleEscape = (
      event: KeyboardEvent,
    ) => {
      if (event.key === "Escape") {
        setShowUserMenu(false);
      }
    };

    document.addEventListener(
      "mousedown",
      handleClickOutside,
    );

    document.addEventListener(
      "keydown",
      handleEscape,
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleClickOutside,
      );

      document.removeEventListener(
        "keydown",
        handleEscape,
      );
    };
  }, []);

  const navigateTo = (path: string) => {
    setShowUserMenu(false);
    router.push(path);
  };

  const handleLogout = () => {
    setShowUserMenu(false);
    clearAuthStorage();
    void logout();
  };

  const menuItems: HeaderMenuItem[] = [
    {
      type: "item",
      label: "پروفایل",
      icon: "user",
      action: () => navigateTo("/profile"),
    },
    {
      type: "item",
      label: "تنظیمات",
      icon: "settings",
      action: () => navigateTo("/settings"),
    },
    {
      type: "item",
      label: "تنظیمات عمومی",
      icon: "sliders",
      action: () =>
        navigateTo("/general-settings"),
    },
    {
      type: "item",
      label: "تعطیلی‌ها",
      icon: "calendar",
      action: () => navigateTo("/holidays"),
    },
    {
      type: "item",
      label: "راهنما",
      icon: "help",
      action: () => navigateTo("/help"),
    },
    {
      type: "divider",
    },
    {
      type: "item",
      label: "خروج از حساب",
      icon: "logout",
      action: handleLogout,
      danger: true,
    },
  ];

  return (
    <header
      className={`app-header site-header ${className}`}
      dir="rtl"
    >
      <span
        className="site-header__glow site-header__glow--first"
        aria-hidden="true"
      />

      <span
        className="site-header__glow site-header__glow--second"
        aria-hidden="true"
      />

      <span
        className="site-header__top-line"
        aria-hidden="true"
      />

      <div className="site-header__inner">
        <div className="site-header__left">
          {showBackButton && (
            <button
              type="button"
              onClick={() => router.push("/")}
              className="site-header__back-button"
            >
              <span className="site-header__back-icon">
                <HeaderIcon
                  name="arrow"
                  size={17}
                />
              </span>

              <span className="site-header__back-content">
                <strong>صفحه اصلی</strong>
                <small>بازگشت به داشبورد</small>
              </span>
            </button>
          )}

          {showThemeToggle && <ThemeToggle />}
        </div>

        <div className="site-header__right">
          {/* دکمه سایدبار در سمت راست قرار می‌گیرد */}
          <button
            id="menu-button"
            type="button"
            onClick={() => {
              setShowUserMenu(false);
              onMenuClick?.();
            }}
            className={`site-header__menu-button ${
              isMenuOpen
                ? "site-header__menu-button--open"
                : ""
            }`}
            aria-label={
              isMenuOpen
                ? "بستن منو"
                : "باز کردن منو"
            }
            aria-expanded={isMenuOpen}
            aria-controls="main-sidebar"
          >
            <span className="site-header__menu-glow" />

            {[0, 1, 2].map((line) => (
              <span
                key={line}
                className="site-header__menu-line"
              />
            ))}
          </button>

          {/* دکمه حساب کاربری کنار دکمه سایدبار */}
          {user && (
            <div
              ref={userMenuRef}
              className="site-header__user-wrapper"
            >
              <button
                type="button"
                onClick={() =>
                  setShowUserMenu(
                    (currentValue) =>
                      !currentValue,
                  )
                }
                className={`site-header__profile-button ${
                  showUserMenu
                    ? "site-header__profile-button--open"
                    : ""
                }`}
                aria-label="باز کردن منوی حساب کاربری"
                aria-haspopup="menu"
                aria-expanded={showUserMenu}
              >
                <span className="site-header__avatar">
                  {profileImageUrl ? (
                    <img
                      src={profileImageUrl}
                      decoding="async"
                      alt={displayName}
                      className="site-header__avatar-image"
                    />
                  ) : (
                    <span>{usernameInitial}</span>
                  )}

                  <span
                    className="site-header__online-status"
                    title="آنلاین"
                  />
                </span>

                <span className="site-header__profile-content">
                  <strong>{displayName}</strong>

                  <small>
                    {roleLabel(user.role)}
                  </small>
                </span>

                <span
                  className={`site-header__profile-chevron ${
                    showUserMenu
                      ? "site-header__profile-chevron--open"
                      : ""
                  }`}
                >
                  <HeaderIcon
                    name="chevron"
                    size={16}
                  />
                </span>
              </button>

              {showUserMenu && (
                <div
                  className="site-user-dropdown"
                  role="menu"
                  aria-label="منوی حساب کاربری"
                >
                  <div className="site-user-dropdown__accent" />

                  <div className="site-user-dropdown__header">
                    <span className="site-user-dropdown__avatar">
                      {profileImageUrl ? (
                        <img
                          src={profileImageUrl}
                          decoding="async"
                          alt={displayName}
                          className="site-header__avatar-image"
                        />
                      ) : (
                        <span>{usernameInitial}</span>
                      )}
                    </span>

                    <div className="site-user-dropdown__identity">
                      <strong>{displayName}</strong>

                      <span>
                        @{user.username || "user"}
                      </span>
                    </div>

                    <span className="site-user-dropdown__verified">
                      <HeaderIcon
                        name="shield"
                        size={15}
                      />
                    </span>
                  </div>

                  <div className="site-user-dropdown__role">
                    <span className="site-user-dropdown__role-dot" />

                    <span>سطح دسترسی</span>

                    <strong>
                      {roleLabel(user.role)}
                    </strong>
                  </div>

                  <div className="site-user-dropdown__menu">
                    {menuItems.map(
                      (item, index) => {
                        if (
                          item.type ===
                          "divider"
                        ) {
                          return (
                            <div
                              key={`divider-${index}`}
                              className="site-user-dropdown__divider"
                              role="separator"
                            />
                          );
                        }

                        return (
                          <button
                            key={item.label}
                            type="button"
                            onClick={item.action}
                            className={`site-user-dropdown__item ${
                              item.danger
                                ? "site-user-dropdown__item--danger"
                                : ""
                            }`}
                            role="menuitem"
                          >
                            <span className="site-user-dropdown__item-icon">
                              <HeaderIcon
                                name={item.icon}
                                size={18}
                              />
                            </span>

                            <span className="site-user-dropdown__item-label">
                              {item.label}
                            </span>

                            {!item.danger && (
                              <span className="site-user-dropdown__item-arrow">
                                ‹
                              </span>
                            )}
                          </button>
                        );
                      },
                    )}
                  </div>

                  <div className="site-user-dropdown__footer">
                    <span className="site-user-dropdown__footer-status">
                      <span />
                      نشست کاربری فعال است
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="site-header__center">
          

          <h1 className="site-header__title">
            {title}
          </h1>

          {subtitle && (
            <p className="site-header__subtitle">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {children && (
        <div className="site-header__children">
          {children}
        </div>
      )}
    </header>
  );
};

export default React.memo(Header);