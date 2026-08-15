// src/app/components/layout/Header.tsx
"use client";

/* eslint-disable @next/next/no-img-element */

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import ThemeToggle from "../ui/ThemeToggle";
import { useAuth } from "../../providers/AuthProvider";
import { accessLevelLabel, hasAllPermissions, hasAnyPermission, hasPermission, type PermissionKey } from "../../utils/permissions";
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

type HeaderIconName = "user" | "settings" | "sliders" | "calendar" | "help" | "logout" | "chevron" | "arrow" | "shield" | "search" | "close";

type HeaderMenuItem =
  | {
      type: "item";
      label: string;
      icon: HeaderIconName;
      action: () => void;
      danger?: boolean;
      visible?: boolean;
    }
  | {
      type: "divider";
    };

type HeaderIconProps = {
  name: HeaderIconName;
  size?: number;
  className?: string;
};

type SiteSearchItem = {
  path: string;
  label: string;
  category: string;
  keywords: string[];
  requiredAny?: PermissionKey[];
  requiredAll?: PermissionKey[];
};

const SITE_SEARCH_ITEMS: SiteSearchItem[] = [
  { path: "/", label: "کنترل تردد", category: "نمای کلی", keywords: ["داشبورد", "خانه", "صفحه اصلی", "تردد"], requiredAny: ["broadcast.read", "video_wall.read"] },
  { path: "/cameras", label: "مدیریت دوربین‌ها", category: "نظارت تصویری", keywords: ["دوربین", "camera", "ویدیو", "منبع تصویری"], requiredAny: ["cameras.read", "cameras.create", "cameras.edit", "cameras.delete"] },
  { path: "/visual-map", label: "محل قرارگیری دوربین‌ها", category: "نظارت تصویری", keywords: ["نقشه", "موقعیت", "دوربین", "visual map"], requiredAll: ["buildings.read", "sections.read", "cameras.read"] },
  { path: "/task-management", label: "مدیریت منابع تصویری", category: "نظارت تصویری", keywords: ["وظایف", "تسک", "source", "منابع"], requiredAny: ["cameras.read"] },
  { path: "/logs-table", label: "تردد انسان", category: "رویدادها و تشخیص", keywords: ["تشخیص چهره", "افراد", "لاگ", "رویداد"], requiredAny: ["application.read"] },
  { path: "/plate-logs", label: "تردد خودرو", category: "رویدادها و تشخیص", keywords: ["پلاک", "خودرو", "ماشین", "لاگ پلاک"], requiredAny: ["application.read"] },
  { path: "/fire-logs", label: "تشخیص آتش و دود", category: "رویدادها و تشخیص", keywords: ["حریق", "آتش", "دود", "fire"], requiredAny: ["application.read"] },
  { path: "/attendance-reports", label: "حضور و غیاب", category: "مدیریت حضور و غیاب", keywords: ["شیفت", "تایم شیت", "گزارش حضور", "کارکرد"], requiredAny: ["application.read"] },
  { path: "/holidays", label: "تقویم کاری", category: "مدیریت حضور و غیاب", keywords: ["تعطیلات", "تعطیلی", "تقویم", "روز کاری"], requiredAny: ["application.read"] },
  { path: "/report-center", label: "گزارش‌گیری حضور و غیاب", category: "مدیریت حضور و غیاب", keywords: ["گزارش", "نمودار", "حضور", "کارکرد"], requiredAny: ["application.read"] },
  { path: "/buildings", label: "ساختمان‌ها", category: "اطلاعات پایه", keywords: ["ساختمان", "building", "مکان"], requiredAny: ["buildings.read", "buildings.create", "buildings.edit", "buildings.delete"] },
  { path: "/section", label: "بخش‌ها", category: "اطلاعات پایه", keywords: ["بخش", "واحد", "section"], requiredAny: ["sections.read", "sections.create", "sections.edit", "sections.delete"] },
  { path: "/rooms", label: "مدیریت نواحی", category: "اطلاعات پایه", keywords: ["ناحیه", "اتاق", "room", "area"], requiredAny: ["application.read"] },
  { path: "/car-plates", label: "خودروهای مجاز", category: "اطلاعات پایه", keywords: ["پلاک مجاز", "خودرو", "ماشین"], requiredAny: ["application.read"] },
  { path: "/users", label: "مدیریت کاربران", category: "مدیریت سامانه", keywords: ["کاربر", "users", "مجوز", "دسترسی"], requiredAny: ["auth.manage"] },
  { path: "/model-exports", label: "خروجی مدل‌ها", category: "مدیریت سامانه", keywords: ["مدل", "خروجی", "export"], requiredAny: ["application.system"] },
  { path: "/developer", label: "مرکز توسعه‌دهندگان", category: "مدیریت سامانه", keywords: ["developer", "api", "توسعه", "درخواست"], requiredAny: ["application.manage"] },
  { path: "/profile", label: "پروفایل", category: "حساب کاربری", keywords: ["حساب", "کاربری", "رمز", "تصویر پروفایل"] },
  { path: "/general-settings", label: "تنظیمات عمومی", category: "حساب کاربری", keywords: ["تنظیمات", "عمومی", "settings", "ظاهر"], requiredAny: ["application.read", "application.manage"] },
  { path: "/help", label: "راهنما", category: "راهنما", keywords: ["کمک", "آموزش", "help", "راهنما"] },
  { path: "/create-person", label: "مدیریت اشخاص", category: "اشخاص و تشخیص چهره", keywords: ["شخص", "افراد", "چهره", "person", "ثبت شخص"], requiredAny: ["personnel.read", "personnel.create", "personnel.edit", "personnel.delete"] },
  { path: "/personnel-requests", label: "درخواست‌های پرسنلی", category: "مدیریت حضور و غیاب", keywords: ["مرخصی", "ماموریت", "مأموریت", "اضافه کاری", "درخواست"], requiredAny: ["application.read"] },
  { path: "/?tab=video-wall&mode=normal", label: "دیوار ویدیویی عادی", category: "نظارت تصویری", keywords: ["ویدیو", "دوربین ساده", "بدون هوش مصنوعی", "video wall"], requiredAny: ["video_wall.read"] },
  { path: "/?tab=video-wall&mode=ai", label: "دیوار ویدیویی هوشمند", category: "نظارت تصویری", keywords: ["ویدیو", "هوش مصنوعی", "ai", "video wall"], requiredAny: ["broadcast.read"] },
];

const normalizeSiteSearch = (value: string) =>
  value
    .trim()
    .toLocaleLowerCase("fa")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/\u200c/g, " ")
    .replace(/\s+/g, " ");

function HeaderIcon({ name, size = 19, className }: HeaderIconProps) {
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
          <rect x="3" y="5" width="18" height="16" rx="2" />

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

    case "search":
      return (
        <svg {...commonProps}>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-4-4" />
        </svg>
      );

    case "close":
      return (
        <svg {...commonProps}>
          <path d="M6 6l12 12" />
          <path d="M18 6 6 18" />
        </svg>
      );

    default:
      return null;
  }
}

const Header: React.FC<HeaderProps> = ({ title, className = "", showThemeToggle = true, showBackButton = false, children, onMenuClick, isMenuOpen = false }) => {
  const router = useRouter();
  const { user, logout } = useAuth();

  const [showUserMenu, setShowUserMenu] = useState(false);
  const [siteSearchExpanded, setSiteSearchExpanded] = useState(false);
  const [siteSearchQuery, setSiteSearchQuery] = useState("");

  const userMenuRef = useRef<HTMLDivElement>(null);
  const siteSearchRef = useRef<HTMLDivElement>(null);
  const siteSearchInputRef = useRef<HTMLInputElement>(null);

  const profileImageUrl = safeProfileImageUrl(user?.profilePicture);

  const displayName = user?.full_name || user?.username || "کاربر";

  const usernameInitial = user?.username?.charAt(0).toUpperCase() || "U";

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;

      if (userMenuRef.current && !userMenuRef.current.contains(target)) {
        setShowUserMenu(false);
      }

      if (siteSearchRef.current && !siteSearchRef.current.contains(target)) {
        setSiteSearchExpanded(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowUserMenu(false);
        setSiteSearchExpanded(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);

      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const availableSearchItems = useMemo(
    () =>
      SITE_SEARCH_ITEMS.filter(
        (item) => (!item.requiredAny || hasAnyPermission(user, item.requiredAny))
          && (!item.requiredAll || hasAllPermissions(user, item.requiredAll)),
      ),
    [user],
  );

  const siteSearchResults = useMemo(() => {
    const query = normalizeSiteSearch(siteSearchQuery);
    if (!query) return [];

    return availableSearchItems
      .map((item) => {
        const label = normalizeSiteSearch(item.label);
        const category = normalizeSiteSearch(item.category);
        const keywords = item.keywords.map(normalizeSiteSearch);
        let score = 0;

        if (label === query) score += 100;
        else if (label.startsWith(query)) score += 60;
        else if (label.includes(query)) score += 40;

        if (category.includes(query)) score += 16;
        if (keywords.some((keyword) => keyword === query)) score += 28;
        else if (keywords.some((keyword) => keyword.includes(query))) score += 18;

        return { item, score };
      })
      .filter(({ score }) => score > 0)
      .sort((first, second) => second.score - first.score || first.item.label.localeCompare(second.item.label, "fa"))
      .slice(0, 6)
      .map(({ item }) => item);
  }, [availableSearchItems, siteSearchQuery]);

  const navigateTo = (path: string) => {
    setShowUserMenu(false);
    router.push(path);
  };

  const handleSiteSearchNavigation = (path: string) => {
    setSiteSearchQuery("");
    setSiteSearchExpanded(false);
    setShowUserMenu(false);
    router.push(path);
  };

  const handleLogout = async () => {
    setShowUserMenu(false);

    try {
      await logout();
    } finally {
      router.replace("/auth/login");
      router.refresh();
    }
  };

  const menuItems: HeaderMenuItem[] = [
    {
      type: "item",
      label: "پروفایل",
      icon: "user",
      action: () => navigateTo("/profile"),
    },
    // {
    //   type: "item",
    //   label: "تنظیمات",
    //   icon: "settings",
    //   action: () => navigateTo("/settings"),
    // },
    {
      type: "item",
      label: "تنظیمات عمومی",
      icon: "sliders",
      action: () => navigateTo("/general-settings"),
      visible: hasAnyPermission(user, ["application.read", "application.manage"]),
    },
    {
      type: "item",
      label: "تقویم کاری",
      icon: "calendar",
      action: () => navigateTo("/holidays"),
      visible: hasPermission(user, "application.read"),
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
    <header className={`app-header site-header ${className}`} dir="rtl">
      <span className="site-header__glow site-header__glow--first" aria-hidden="true" />

      <span className="site-header__glow site-header__glow--second" aria-hidden="true" />

      <span className="site-header__top-line" aria-hidden="true" />

      <div className="site-header__inner">
        <div className="site-header__left">
          {showBackButton && (
            <button type="button" onClick={() => router.push("/")} className="site-header__back-button">
              <span className="site-header__back-icon">
                <HeaderIcon name="arrow" size={17} />
              </span>

              <span className="site-header__back-content">
                <strong>صفحه اصلی</strong>
                <small>بازگشت به کنترل تردد</small>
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
              setSiteSearchExpanded(false);
              onMenuClick?.();
            }}
            className={`site-header__menu-button ${isMenuOpen ? "site-header__menu-button--open" : ""}`}
            aria-label={isMenuOpen ? "بستن منو" : "باز کردن منو"}
            aria-expanded={isMenuOpen}
            aria-controls="main-sidebar"
          >
            <span className="site-header__menu-glow" />

            {[0, 1, 2].map((line) => (
              <span key={line} className="site-header__menu-line" />
            ))}
          </button>

          {/* دکمه حساب کاربری کنار دکمه سایدبار */}
          {user && (
            <div ref={userMenuRef} className="site-header__user-wrapper">
              <button
                type="button"
                onClick={() => {
                  setSiteSearchExpanded(false);
                  setShowUserMenu((currentValue) => !currentValue);
                }}
                className={`site-header__profile-button ${showUserMenu ? "site-header__profile-button--open" : ""}`}
                aria-label="باز کردن منوی حساب کاربری"
                aria-haspopup="menu"
                aria-expanded={showUserMenu}
              >
                <span className="site-header__avatar">
                  {profileImageUrl ? <img src={profileImageUrl} decoding="async" alt={displayName} className="site-header__avatar-image" /> : <span>{usernameInitial}</span>}

                  <span className="site-header__online-status" title="آنلاین" />
                </span>

                <span className="site-header__profile-content">
                  <strong>{displayName}</strong>

                  <small>{accessLevelLabel(user)}</small>
                </span>

                <span className={`site-header__profile-chevron ${showUserMenu ? "site-header__profile-chevron--open" : ""}`}>
                  <HeaderIcon name="chevron" size={16} />
                </span>
              </button>

              {showUserMenu && (
                <div className="site-user-dropdown" role="menu" aria-label="منوی حساب کاربری">
                  <div className="site-user-dropdown__accent" />

                  <div className="site-user-dropdown__header">
                    <span className="site-user-dropdown__avatar">{profileImageUrl ? <img src={profileImageUrl} decoding="async" alt={displayName} className="site-header__avatar-image" /> : <span>{usernameInitial}</span>}</span>

                    <div className="site-user-dropdown__identity">
                      <strong>{displayName}</strong>

                      <span>@{user.username || "user"}</span>
                    </div>

                    <span className="site-user-dropdown__verified">
                      <HeaderIcon name="shield" size={15} />
                    </span>
                  </div>

                  <div className="site-user-dropdown__role">
                    <span className="site-user-dropdown__role-dot" />

                    <span>سطح دسترسی</span>

                    <strong>{accessLevelLabel(user)}</strong>
                  </div>

                  <div className="site-user-dropdown__menu">
                    {menuItems.map((item, index) => {
                      if (item.type === "divider") {
                        return <div key={`divider-${index}`} className="site-user-dropdown__divider" role="separator" />;
                      }

                      if (item.visible === false) return null;

                      return (
                        <button key={item.label} type="button" onClick={item.action} className={`site-user-dropdown__item ${item.danger ? "site-user-dropdown__item--danger" : ""}`} role="menuitem">
                          <span className="site-user-dropdown__item-icon">
                            <HeaderIcon name={item.icon} size={18} />
                          </span>

                          <span className="site-user-dropdown__item-label">{item.label}</span>

                          {!item.danger && <span className="site-user-dropdown__item-arrow">‹</span>}
                        </button>
                      );
                    })}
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

          <div
            ref={siteSearchRef}
            className={`site-header-search ${siteSearchExpanded ? "site-header-search--expanded" : ""}`}
          >
            <div className="site-header-search__control">
              <input
                ref={siteSearchInputRef}
                type="search"
                value={siteSearchQuery}
                onChange={(event) => setSiteSearchQuery(event.target.value)}
                onFocus={() => {
                  setShowUserMenu(false);
                  setSiteSearchExpanded(true);
                }}
                onClick={() => setSiteSearchExpanded(true)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && siteSearchResults[0]) {
                    event.preventDefault();
                    handleSiteSearchNavigation(siteSearchResults[0].path);
                  }
                }}
                className="site-header-search__input"
                placeholder="جستجو در سامانه..."
                aria-label="جستجوی کلی در سامانه"
                aria-expanded={siteSearchExpanded}
                aria-controls="site-header-search-results"
                autoComplete="off"
                spellCheck={false}
              />

              <button
                type="button"
                className="site-header-search__trigger"
                onClick={() => {
                  setShowUserMenu(false);
                  setSiteSearchExpanded(true);
                  requestAnimationFrame(() => siteSearchInputRef.current?.focus());
                }}
                aria-label="باز کردن جستجوی سامانه"
                tabIndex={siteSearchExpanded ? -1 : 0}
              >
                <HeaderIcon name="search" size={19} />
              </button>

              {siteSearchExpanded && siteSearchQuery && (
                <button
                  type="button"
                  className="site-header-search__clear"
                  onClick={() => {
                    setSiteSearchQuery("");
                    siteSearchInputRef.current?.focus();
                  }}
                  aria-label="پاک کردن جستجو"
                >
                  <HeaderIcon name="close" size={15} />
                </button>
              )}
            </div>

            {siteSearchExpanded && siteSearchQuery.trim() && (
              <div
                id="site-header-search-results"
                className="site-header-search__results"
                role="listbox"
                aria-label="نتایج جستجوی سامانه"
              >
                {siteSearchResults.length > 0 ? (
                  siteSearchResults.map((item) => (
                    <button
                      key={item.path}
                      type="button"
                      className="site-header-search__result"
                      onClick={() => handleSiteSearchNavigation(item.path)}
                      role="option"
                      aria-selected="false"
                    >
                      <span className="site-header-search__result-copy">
                        <strong>{item.label}</strong>
                        <small>{item.category}</small>
                      </span>
                      <span className="site-header-search__result-arrow">‹</span>
                    </button>
                  ))
                ) : (
                  <div className="site-header-search__empty">
                    <strong>نتیجه‌ای پیدا نشد</strong>
                    <span>نام صفحه یا بخش دیگری را جستجو کنید.</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="site-header__center">
          <h1 className="site-header__title">{title}</h1>

        </div>
      </div>

      {children && <div className="site-header__children">{children}</div>}
    </header>
  );
};

export default React.memo(Header);
