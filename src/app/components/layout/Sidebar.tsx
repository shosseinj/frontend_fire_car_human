// src/app/components/layout/Sidebar.tsx
"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "../../providers/ThemeProvider";
import { clearAuthStorage, useAuth } from "../../providers/AuthProvider";
import { hasRoleAtLeast } from "../../utils/permissions";
import { warmupAGGridTable } from "../ui/ag-grid-table/warmup";

type SidebarProps = {
  isOpen: boolean;
  onClose: () => void;
};

type SubMenuItem = {
  path: string;
  label: string;
  icon: string;
  requiredRole?: RequiredRole;
};

type RequiredRole = "user" | "admin" | "superadmin";

type NavGroup = {
  label: string;
  icon: string;
  path?: string;
  badge?: string;
  requiredRole?: RequiredRole;
  subItems?: SubMenuItem[];
};

const AG_GRID_ROUTES = new Set(["/attendance-reports", "/logs-table", "/users", "/buildings", "/section", "/cameras", "/fire-logs", "/car-plates", "/plate-logs", "/model-exports", "/rooms"]);

let attendanceWarmupStarted = false;
let attendanceDataWarmupPromise: Promise<unknown> | null = null;

const canPrefetchAttendanceData = (): boolean => {
  if (typeof navigator === "undefined") return false;
  const connection = (
    navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    }
  ).connection;
  if (connection?.saveData) return false;
  return connection?.effectiveType !== "slow-2g" && connection?.effectiveType !== "2g";
};

const warmupAttendanceData = (): Promise<unknown> => {
  if (attendanceDataWarmupPromise) return attendanceDataWarmupPromise;
  attendanceDataWarmupPromise = import("../../attendance-reports/services/checkInReports")
    .then(({ prefetchDefaultCheckInReports }) => prefetchDefaultCheckInReports())
    .catch((error) => {
      attendanceDataWarmupPromise = null;
      throw error;
    });
  return attendanceDataWarmupPromise;
};

const warmupAttendanceExperience = async (includeData: boolean): Promise<void> => {
  const tasks: Promise<unknown>[] = [warmupAGGridTable()];
  if (includeData) tasks.push(warmupAttendanceData());
  await Promise.all(tasks);
};

const normalizeMenuSearch = (value: string) =>
  value
    .trim()
    .toLocaleLowerCase("fa")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/\u200c/g, " ")
    .replace(/\s+/g, " ");

const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const pathname = usePathname();
  const router = useRouter();
  const { theme } = useTheme();
  const { logout, user } = useAuth();
  const isDark = theme === "dark";

  const [expandedMenus, setExpandedMenus] = useState<Record<string, boolean>>({});
  const [menuSearch, setMenuSearch] = useState("");

  const navGroups: NavGroup[] = useMemo(
    () => [
      { path: "/", label: "داشبورد", icon: "⌘" },
      {
        label: "نظارت تصویری",
        icon: "▦",
        subItems: [
          { path: "/videos", label: "دیوار ویدیویی هوشمند", icon: "▣" },
          { path: "/simple-video-wall", label: "دیوار ویدیویی ساده", icon: "▦" },
          { path: "/cameras", label: "مدیریت دوربین‌ها", icon: "▰" },
          { path: "/visual-map", label: "نقشه بصری", icon: "◎" },
        ],
      },
      {
        label: "رویدادها و تشخیص",
        icon: "▤",
        subItems: [
          { path: "/logs", label: "گزارشات و لاگ‌ها", icon: "▤" },
          { path: "/logs-table", label: "جدول رویدادها", icon: "▥" },
          { path: "/fire-logs", label: "لاگ‌های حریق و دود", icon: "♨" },
          { path: "/car-plates", label: "پلاک‌های خودرو", icon: "▭" },
          { path: "/plate-logs", label: "لاگ‌های تشخیص پلاک", icon: "≣" },
          { path: "/model-exports", label: "خروجی مدل‌ها", icon: "⇩", requiredRole: "superadmin" },
        ],
      },
      {
        label: "ساختار و دسترسی",
        icon: "⌖",
        subItems: [
          { path: "/users", label: "مدیریت کاربران", icon: "♙", requiredRole: "admin" },
          { path: "/buildings", label: "ساختمان‌ها", icon: "▥" },
          { path: "/section", label: "بخش‌ها", icon: "▱" },
          { path: "/rooms", label: "مدیریت نواحی", icon: "◇" },
        ],
      },
      {
        label: "حضور و برنامه‌ریزی",
        icon: "◷",
        subItems: [
          { path: "/attendance-reports", label: "حضور و غیاب", icon: "◷" },
          { path: "/holidays", label: "تعطیلی‌ها", icon: "☼" },
          { path: "/task-management", label: "مدیریت وظایف", icon: "☷" },
        ],
      },
      {
        label: "توسعه سامانه",
        icon: "⌘",
        subItems: [{ path: "/developer", label: "مرکز توسعه‌دهندگان", icon: "⌘", requiredRole: "admin" }],
      },
    ],
    [],
  );

  const visibleNavGroups = useMemo(
    () =>
      navGroups.flatMap((group) => {
        if (group.requiredRole && !hasRoleAtLeast(user?.role, group.requiredRole)) {
          return [];
        }

        if (!group.subItems) {
          return [group];
        }

        const subItems = group.subItems.filter((item) => !item.requiredRole || hasRoleAtLeast(user?.role, item.requiredRole));
        return subItems.length ? [{ ...group, subItems }] : [];
      }),
    [navGroups, user?.role],
  );

  const filteredNavGroups = useMemo(() => {
    const query = normalizeMenuSearch(menuSearch);
    if (!query) return visibleNavGroups;

    return visibleNavGroups.flatMap((group) => {
      const groupMatches = normalizeMenuSearch(group.label).includes(query);
      if (groupMatches) return [group];
      if (!group.subItems) return [];
      const matchingSubItems = group.subItems.filter((item) => normalizeMenuSearch(item.label).includes(query));
      return matchingSubItems.length ? [{ ...group, subItems: matchingSubItems }] : [];
    });
  }, [menuSearch, visibleNavGroups]);

  const menuKey = (label: string) => label.trim().toLowerCase();

  const isPathActive = (path?: string) => {
    if (!path) return false;
    return pathname === path || (path !== "/" && pathname?.startsWith(`${path}/`));
  };

  const isGroupActive = (group: NavGroup): boolean => {
    if (group.path) return isPathActive(group.path);
    return group.subItems?.some((item) => isPathActive(item.path)) ?? false;
  };

  const isGroupExpanded = (group: NavGroup): boolean => {
    if (menuSearch.trim()) return true;

    const key = menuKey(group.label);
    if (Object.prototype.hasOwnProperty.call(expandedMenus, key)) {
      return Boolean(expandedMenus[key]);
    }

    return isGroupActive(group);
  };

  const expandableGroups = useMemo(
    () => visibleNavGroups.filter((group) => Boolean(group.subItems?.length)),
    [visibleNavGroups],
  );

  const areAllGroupsExpanded =
    expandableGroups.length > 0 && expandableGroups.every((group) => isGroupExpanded(group));

  const toggleMenu = (group: NavGroup) => {
    const key = menuKey(group.label);
    setExpandedMenus((prev) => {
      const current = Object.prototype.hasOwnProperty.call(prev, key)
        ? Boolean(prev[key])
        : isGroupActive(group);

      return { ...prev, [key]: !current };
    });
  };

  const toggleAllMenus = () => {
    const nextExpanded = !areAllGroupsExpanded;
    setExpandedMenus(
      Object.fromEntries(
        expandableGroups.map((group) => [menuKey(group.label), nextExpanded]),
      ),
    );
  };

  useEffect(() => {
    const handleEscKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && isOpen) onClose();
    };

    document.addEventListener("keydown", handleEscKey);
    return () => document.removeEventListener("keydown", handleEscKey);
  }, [isOpen, onClose]);

  const handleNavigation = (path: string) => {
    if (path !== pathname) {
      router.push(path);
    }
    onClose();
  };

  // Eagerly prefetching every route triggered a compile storm because most
  // destinations include the large AG Grid bundle. Prefetch only when the user
  // signals intent by hovering or focusing a concrete destination.
  const prefetchPath = useCallback(
    (path: string) => {
      if (path === "/attendance-reports") {
        void warmupAttendanceExperience(true).catch((error) => {
          console.warn("[Sidebar] Attendance warmup failed:", error);
        });
      } else if (AG_GRID_ROUTES.has(path)) {
        void warmupAGGridTable().catch((error) => {
          console.warn("[Sidebar] AG Grid warmup failed:", error);
        });
      }
      if (path !== pathname) router.prefetch(path);
    },
    [pathname, router],
  );

  useEffect(() => {
    if (attendanceWarmupStarted || pathname === "/attendance-reports" || !user) {
      return;
    }

    const warmup = () => {
      if (attendanceWarmupStarted) return;
      attendanceWarmupStarted = true;
      void warmupAttendanceExperience(canPrefetchAttendanceData()).catch((error) => {
        console.warn("[Sidebar] Attendance idle warmup failed:", error);
      });
      router.prefetch("/attendance-reports");
    };

    if (typeof window.requestIdleCallback === "function") {
      const idleId = window.requestIdleCallback(warmup, { timeout: 2_500 });
      return () => window.cancelIdleCallback(idleId);
    }

    const timeoutId = window.setTimeout(warmup, 1_200);
    return () => window.clearTimeout(timeoutId);
  }, [pathname, router, user]);

  const handleLogout = async () => {
    try {
      await logout();
      clearAuthStorage();
      window.location.href = "/auth/login";
      onClose();
    } catch (error) {
      console.error("Logout error:", error);
      window.location.href = "/auth/login";
    }
  };

  return (
    <>
      <div className={`sidebar-overlay ${isOpen ? "sidebar-overlay--open" : ""}`} onClick={onClose} aria-hidden={!isOpen} />

      <aside id="main-sidebar" className={`ai-sidebar ${isOpen ? "ai-sidebar--open" : ""}`} dir="rtl" aria-label="منوی اصلی سامانه">
        <div className="ai-sidebar__frame-glow" />

        {isOpen && (
          <div className="hex-circuit" aria-hidden="true">
            <svg className="hex-circuit__svg" viewBox="0 0 160 900" preserveAspectRatio="none">
              <defs>
                <linearGradient id="circuitGlow" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="rgb(var(--accent-rgb, 99, 102, 241))" stopOpacity="0" />
                  <stop offset="18%" stopColor="rgb(var(--accent-rgb, 99, 102, 241))" stopOpacity="0.64" />
                  <stop offset="50%" stopColor="rgb(var(--accent-rgb, 99, 102, 241))" stopOpacity="0.28" />
                  <stop offset="82%" stopColor="rgb(var(--accent-rgb, 99, 102, 241))" stopOpacity="0.7" />
                  <stop offset="100%" stopColor="rgb(var(--accent-rgb, 99, 102, 241))" stopOpacity="0" />
                </linearGradient>
              </defs>

              <path className="circuit-line circuit-line--main" d="M42 12 L42 88 L74 116 L74 205 L38 238 L38 328 L84 372 L84 458 L50 494 L50 594 L94 638 L94 724 L58 762 L58 888" />
              <path className="circuit-line circuit-line--secondary" d="M88 56 L122 92 L122 148 L100 172 L100 254 L132 286 L132 358 L108 384 L108 470 L136 506 L136 572 L112 602 L112 692 L138 724 L138 802" />
              <path className="circuit-line circuit-line--thin" d="M18 170 L42 170 M74 205 L118 205 M38 328 L104 328 M50 594 L122 594 M58 762 L132 762" />

              <path className="hex-shape hex-shape--one" d="M42 88 L68 103 L68 133 L42 148 L16 133 L16 103 Z" />
              <path className="hex-shape hex-shape--two" d="M74 205 L101 221 L101 252 L74 268 L47 252 L47 221 Z" />
              <path className="hex-shape hex-shape--three" d="M84 458 L112 474 L112 506 L84 522 L56 506 L56 474 Z" />
              <path className="hex-shape hex-shape--four" d="M94 638 L120 653 L120 683 L94 698 L68 683 L68 653 Z" />

              <circle className="circuit-node circuit-node--one" cx="42" cy="88" r="4" />
              <circle className="circuit-node circuit-node--two" cx="74" cy="205" r="4" />
              <circle className="circuit-node circuit-node--three" cx="38" cy="328" r="4" />
              <circle className="circuit-node circuit-node--four" cx="84" cy="458" r="4" />
              <circle className="circuit-node circuit-node--five" cx="94" cy="638" r="4" />
              <circle className="circuit-node circuit-node--six" cx="58" cy="762" r="4" />
            </svg>
          </div>
        )}

        <header className="ai-sidebar__header">
          <div className="ai-brand">
            <div className="ai-brand__mark">AI</div>
            <div className="ai-brand__text">
              <div className="ai-brand__title">AI VISION</div>
              <div className="ai-brand__subtitle">سیستم هوشمند نظارت</div>
            </div>
          </div>

          <button className="ai-sidebar__close" onClick={onClose} aria-label="بستن منو">
            ×
          </button>
        </header>

        <div className="ai-menu-heading">
          <div className="ai-menu-title">منوی اصلی</div>
          <button
            type="button"
            className="ai-menu-toggle-all"
            onClick={toggleAllMenus}
            disabled={Boolean(menuSearch.trim()) || expandableGroups.length === 0}
            aria-label={areAllGroupsExpanded ? "بستن همه بخش‌های منو" : "بازکردن همه بخش‌های منو"}
            title={menuSearch.trim() ? "در زمان جستجو، بخش‌ها به‌صورت خودکار باز هستند" : undefined}
          >
            <span aria-hidden="true">{areAllGroupsExpanded ? "−" : "+"}</span>
            <span>{areAllGroupsExpanded ? "بستن همه" : "بازکردن همه"}</span>
          </button>
        </div>

        <div className="ai-menu-search">
          <span className="ai-menu-search__icon" aria-hidden="true">
            ⌕
          </span>
          <input value={menuSearch} onChange={(event) => setMenuSearch(event.target.value)} placeholder="جستجو در منو..." aria-label="جستجو در منوی کناری" />
          {menuSearch && (
            <button type="button" onClick={() => setMenuSearch("")} aria-label="پاک‌کردن جستجو">
              ×
            </button>
          )}
        </div>

        <nav className="ai-nav" aria-label="ناوبری اصلی">
          {filteredNavGroups.map((group) => {
            const groupActive = isGroupActive(group);

            if (group.path) {
              return (
                <button
                  key={group.path}
                  type="button"
                  className={`ai-nav-item ${groupActive ? "ai-nav-item--active" : ""}`}
                  onClick={() => handleNavigation(group.path!)}
                  onPointerDown={() => prefetchPath(group.path!)}
                  onMouseEnter={() => prefetchPath(group.path!)}
                  onFocus={() => prefetchPath(group.path!)}
                >
                  <span className="ai-nav-item__beam" />
                  <span className="ai-nav-item__label">{group.label}</span>
                  {group.badge && <span className="ai-nav-item__badge">{group.badge}</span>}
                  <span className="ai-nav-item__icon">{group.icon}</span>
                </button>
              );
            }

            if (group.subItems) {
              const expanded = isGroupExpanded(group);

              return (
                <div key={group.label} className={`ai-nav-group ${expanded ? "ai-nav-group--open" : ""}`}>
                  <button type="button" className={`ai-nav-item ai-nav-item--group ${groupActive ? "ai-nav-item--active" : ""}`} onClick={() => toggleMenu(group)} aria-expanded={expanded}>
                    <span className="ai-nav-item__beam" />
                    <span className="ai-nav-item__label">{group.label}</span>
                    <span className="ai-nav-item__chevron">⌄</span>
                    <span className="ai-nav-item__icon">{group.icon}</span>
                  </button>

                  <div className="ai-submenu" aria-hidden={!expanded}>
                    <div className="ai-submenu__inner">
                      {group.subItems.map((subItem) => {
                        const active = isPathActive(subItem.path);

                        return (
                          <button
                            key={subItem.path}
                            type="button"
                            className={`ai-subitem ${active ? "ai-subitem--active" : ""}`}
                            tabIndex={expanded ? 0 : -1}
                            onClick={() => handleNavigation(subItem.path)}
                            onPointerDown={() => prefetchPath(subItem.path)}
                            onMouseEnter={() => prefetchPath(subItem.path)}
                            onFocus={() => prefetchPath(subItem.path)}
                          >
                            <span className="ai-subitem__dot" />
                            <span className="ai-subitem__label">{subItem.label}</span>
                            <span className="ai-subitem__icon">{subItem.icon}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            }

            return null;
          })}
          {filteredNavGroups.length === 0 && <div className="ai-menu-search__empty">هیچ صفحه‌ای با این عبارت پیدا نشد.</div>}
        </nav>

        <footer className="ai-sidebar__footer">
          <button type="button" className="ai-footer-link" onClick={() => handleNavigation("/general-settings")} onMouseEnter={() => prefetchPath("/general-settings")} onFocus={() => prefetchPath("/general-settings")}>
            <span>⚙</span>
            <span>تنظیمات سیستم</span>
          </button>

          <button type="button" className="ai-logout" onClick={handleLogout}>
            <span>خروج از سیستم</span>
            <span>↩</span>
          </button>
        </footer>
      </aside>

      <style jsx>{`
        .sidebar-overlay {
          position: fixed;
          inset: 0;
          z-index: 999;
          background: radial-gradient(circle at 78% 18%, rgba(var(--accent-rgb, 99, 102, 241), 0.18), transparent 34%), rgba(8, 10, 14, 0.68);
          backdrop-filter: blur(0);
          opacity: 0;
          visibility: hidden;
          transition:
            opacity 220ms ease,
            visibility 220ms ease,
            backdrop-filter 220ms ease;
        }

        .sidebar-overlay--open {
          opacity: 1;
          visibility: visible;
          backdrop-filter: blur(7px);
        }

        .ai-sidebar {
          position: fixed;
          top: 10px;
          right: -392px;
          bottom: 10px;
          z-index: 1000;
          width: min(372px, calc(100vw - 20px));
          display: flex;
          flex-direction: column;
          overflow: hidden;
          color: var(--text-primary);
          border-radius: 26px;
          background: ${isDark ? "linear-gradient(180deg, var(--navbar-bg) 0%, var(--background-solid) 100%)" : "linear-gradient(180deg, #E4E8F0 0%, #F0F2F8 100%)"};
          border: 1px solid ${isDark ? "var(--navbar-border)" : "#C8CDE0"};
          box-shadow:
            ${isDark ? "-24px 0 72px rgba(5,7,10,0.6), 0 0 22px rgba(var(--accent-rgb, 74, 108, 247), 0.07)" : "-20px 0 58px rgba(31,36,48,0.2)"},
            inset 0 1px 0 rgba(255, 255, 255, ${isDark ? "0.06" : "0.5"});
          transition: right 320ms cubic-bezier(0.22, 1, 0.36, 1);
          isolation: isolate;
        }

        .ai-sidebar--open {
          right: 10px;
        }

        .ai-sidebar__frame-glow {
          position: absolute;
          inset: 0;
          z-index: -5;
          pointer-events: none;
          border-radius: inherit;
          background: linear-gradient(180deg, rgba(var(--accent-rgb, 99, 102, 241), 0.12), transparent 24%, transparent 76%, rgba(var(--accent-rgb, 99, 102, 241), 0.1));
        }

        .hex-circuit {
          position: absolute;
          inset: 0 auto 0 0;
          z-index: -2;
          width: 42%;
          min-width: 150px;
          pointer-events: none;
          opacity: ${isDark ? "0.9" : "0.72"};
          mask-image: linear-gradient(to right, black 0%, black 62%, transparent 100%);
        }

        .hex-circuit__svg {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          overflow: visible;
        }

        .circuit-line,
        .hex-shape {
          fill: none;
          stroke: url(#circuitGlow);
          stroke-width: 1.3;
          stroke-linecap: round;
          stroke-linejoin: round;
          filter: drop-shadow(0 0 7px rgba(var(--accent-rgb, 99, 102, 241), 0.55));
          opacity: 0.42;
          stroke-dasharray: 10 14;
          animation: circuitPulse 4.8s ease-in-out infinite;
        }

        .circuit-line--main {
          stroke-width: 1.9;
          opacity: 0.78;
          stroke-dasharray: 18 18;
          animation-duration: 4.4s;
        }

        .circuit-line--secondary {
          opacity: 0.56;
          animation-delay: -1.4s;
        }

        .circuit-line--thin {
          opacity: 0.32;
          stroke-width: 1;
          animation-delay: -2.3s;
        }

        .hex-shape {
          stroke-width: 1.1;
          opacity: 0.42;
          stroke-dasharray: 8 10;
          animation: hexBlink 5.4s ease-in-out infinite;
        }

        .hex-shape--two {
          animation-delay: -1.2s;
        }
        .hex-shape--three {
          animation-delay: -2.6s;
        }
        .hex-shape--four {
          animation-delay: -3.7s;
        }

        .circuit-node {
          fill: rgb(var(--accent-rgb, 99, 102, 241));
          filter: drop-shadow(0 0 10px rgba(var(--accent-rgb, 99, 102, 241), 0.9));
          opacity: 0.38;
          animation: nodeBlink 3.6s ease-in-out infinite;
        }

        .circuit-node--two {
          animation-delay: -0.8s;
        }
        .circuit-node--three {
          animation-delay: -1.5s;
        }
        .circuit-node--four {
          animation-delay: -2.2s;
        }
        .circuit-node--five {
          animation-delay: -2.9s;
        }
        .circuit-node--six {
          animation-delay: -3.3s;
        }

        @keyframes circuitPulse {
          0%,
          100% {
            opacity: 0.24;
            stroke-dashoffset: 0;
          }
          42% {
            opacity: 0.78;
          }
          65% {
            opacity: 0.42;
          }
          100% {
            stroke-dashoffset: -64;
          }
        }

        @keyframes hexBlink {
          0%,
          100% {
            opacity: 0.18;
          }
          44% {
            opacity: 0.78;
          }
          62% {
            opacity: 0.32;
          }
        }

        @keyframes nodeBlink {
          0%,
          100% {
            opacity: 0.22;
            r: 3;
          }
          45% {
            opacity: 1;
            r: 4.7;
          }
          68% {
            opacity: 0.45;
            r: 3.4;
          }
        }

        .ai-sidebar__header {
          position: relative;
          z-index: 2;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 28px 24px 16px;
        }

        .ai-brand {
          min-width: 0;
          display: flex;
          align-items: center;
          gap: 13px;
        }

        .ai-brand__mark {
          width: 42px;
          height: 42px;
          display: grid;
          place-items: center;
          clip-path: polygon(25% 6%, 75% 6%, 100% 50%, 75% 94%, 25% 94%, 0 50%);
          color: var(--accent);
          font-size: 0.82rem;
          font-weight: 950;
          letter-spacing: 0.05em;
          background: rgba(var(--accent-rgb, 99, 102, 241), 0.13);
          border: 1px solid rgba(var(--accent-rgb, 99, 102, 241), 0.45);
          box-shadow: 0 0 22px rgba(var(--accent-rgb, 99, 102, 241), 0.24);
        }

        .ai-brand__text {
          min-width: 0;
        }

        .ai-brand__title {
          color: var(--text-primary);
          font-size: 1.28rem;
          font-weight: 950;
          letter-spacing: 0.1em;
          line-height: 1;
        }

        .ai-brand__subtitle {
          margin-top: 8px;
          color: var(--text-secondary);
          font-size: var(--app-font-size-sm);
          font-weight: 700;
        }

        .ai-sidebar__close {
          width: 42px;
          height: 42px;
          display: grid;
          place-items: center;
          border: 0;
          border-radius: 14px;
          cursor: pointer;
          color: ${isDark ? "rgba(255,255,255,0.9)" : "rgba(15,23,42,0.78)"};
          background: transparent;
          font-size: 2.1rem;
          line-height: 1;
          transition:
            transform 160ms ease,
            color 160ms ease,
            background 160ms ease;
        }

        .ai-sidebar__close:hover {
          color: var(--accent);
          background: rgba(var(--accent-rgb, 99, 102, 241), 0.1);
          transform: rotate(90deg);
        }

        .ai-menu-heading {
          position: relative;
          z-index: 2;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin: 20px 20px 14px;
          padding-inline: 6px;
        }

        .ai-menu-title {
          min-width: 0;
          color: var(--text-secondary);
          font-size: 0.86rem;
          font-weight: 850;
        }

        .ai-menu-toggle-all {
          min-height: 34px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          padding: 6px 11px;
          border: 1px solid rgba(var(--accent-rgb, 99, 102, 241), 0.2);
          border-radius: 11px;
          cursor: pointer;
          color: var(--accent);
          background: rgba(var(--accent-rgb, 99, 102, 241), 0.09);
          font-family: inherit;
          font-size: 0.76rem;
          font-weight: 850;
          white-space: nowrap;
          transition:
            color 180ms ease,
            background 180ms ease,
            border-color 180ms ease,
            transform 180ms ease,
            box-shadow 180ms ease;
        }

        .ai-menu-toggle-all:hover:not(:disabled) {
          color: ${isDark ? "#ffffff" : "var(--accent)"};
          border-color: rgba(var(--accent-rgb, 99, 102, 241), 0.42);
          background: rgba(var(--accent-rgb, 99, 102, 241), 0.16);
          transform: translateY(-1px);
        }

        .ai-menu-toggle-all:focus-visible {
          outline: none;
          box-shadow: 0 0 0 3px rgba(var(--accent-rgb, 99, 102, 241), 0.17);
        }

        .ai-menu-toggle-all:disabled {
          cursor: not-allowed;
          opacity: 0.45;
          transform: none;
        }

        .ai-menu-toggle-all > span:first-child {
          width: 17px;
          height: 17px;
          display: grid;
          place-items: center;
          border-radius: 6px;
          background: rgba(var(--accent-rgb, 99, 102, 241), 0.13);
          font-size: 1rem;
          line-height: 1;
        }

        .ai-menu-search {
          position: relative;
          z-index: 3;
          display: grid;
          grid-template-columns: auto minmax(0, 1fr) auto;
          align-items: center;
          gap: 8px;
          margin: 0 18px 12px;
          padding: 0 12px;
          min-height: 44px;
          border: 1px solid ${isDark ? "rgba(255,255,255,.13)" : "rgba(15,23,42,.12)"};
          border-radius: 14px;
          background: ${isDark ? "rgba(255,255,255,.055)" : "rgba(255,255,255,.58)"};
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.05);
        }

        .ai-menu-search:focus-within {
          border-color: rgba(var(--accent-rgb, 99, 102, 241), 0.62);
          box-shadow: 0 0 0 3px rgba(var(--accent-rgb, 99, 102, 241), 0.12);
        }

        .ai-menu-search input {
          min-width: 0;
          width: 100%;
          border: 0;
          outline: 0;
          background: transparent;
          color: var(--text-primary);
          font: inherit;
          font-size: 0.86rem;
        }

        .ai-menu-search input::placeholder {
          color: var(--text-secondary);
        }
        .ai-menu-search__icon {
          color: var(--accent);
          font-size: 1.25rem;
        }
        .ai-menu-search button {
          width: 26px;
          height: 26px;
          border: 0;
          border-radius: 8px;
          background: rgba(var(--accent-rgb, 99, 102, 241), 0.1);
          color: var(--text-secondary);
          cursor: pointer;
          font-size: 1.05rem;
        }
        .ai-menu-search__empty {
          margin: 18px 8px;
          padding: 18px 12px;
          border: 1px dashed rgba(var(--accent-rgb, 99, 102, 241), 0.28);
          border-radius: 14px;
          color: var(--text-secondary);
          text-align: center;
          font-size: 0.82rem;
          line-height: 1.8;
        }

        .ai-nav {
          position: relative;
          z-index: 2;
          flex: 1;
          min-height: 0;
          overflow-y: auto;
          overflow-x: hidden;
          padding: 0 18px 14px;
          scrollbar-width: thin;
          scrollbar-color: rgba(var(--accent-rgb, 99, 102, 241), 0.28) transparent;
        }

        .ai-nav::-webkit-scrollbar {
          width: 7px;
        }

        .ai-nav::-webkit-scrollbar-thumb {
          border-radius: 999px;
          background: rgba(var(--accent-rgb, 99, 102, 241), 0.26);
        }

        .ai-nav-group {
          margin: 0;
        }

        .ai-nav-item,
        .ai-subitem,
        .ai-logout {
          font-family: inherit;
        }

        .ai-nav-item {
          position: relative;
          width: 100%;
          min-height: 54px;
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto auto auto;
          align-items: center;
          gap: 10px;
          margin: 5px 0;
          padding: 10px 12px 10px 10px;
          overflow: hidden;
          border: 0;
          border-radius: 16px;
          cursor: pointer;
          color: var(--text-secondary);
          background: ${isDark ? "color-mix(in srgb, var(--card-bg) 84%, transparent)" : "rgba(255, 255, 255, 0.46)"};
          text-align: right;
          transition:
            color 160ms ease,
            background 160ms ease,
            transform 160ms ease,
            box-shadow 160ms ease;
        }

        .ai-nav-item:hover {
          color: var(--text-primary);
          background: var(--primary-surface);
          transform: translateX(-2px);
        }

        .ai-nav-item--active {
          color: ${isDark ? "#ffffff" : "var(--accent)"};
          background: linear-gradient(90deg, rgba(var(--accent-rgb, 99, 102, 241), 0.02), rgba(var(--accent-rgb, 99, 102, 241), 0.2));
          box-shadow:
            inset -4px 0 0 var(--accent),
            0 14px 30px rgba(var(--accent-rgb, 99, 102, 241), 0.12);
        }

        .ai-nav-item__beam {
          position: absolute;
          inset: 0;
          pointer-events: none;
          opacity: 0;
          background: linear-gradient(90deg, transparent, rgba(var(--accent-rgb, 99, 102, 241), 0.17), transparent);
          transition: opacity 160ms ease;
        }

        .ai-nav-item:hover .ai-nav-item__beam,
        .ai-nav-item--active .ai-nav-item__beam {
          opacity: 1;
        }

        .ai-nav-item__label {
          position: relative;
          z-index: 1;
          min-width: 0;
          overflow: hidden;
          white-space: nowrap;
          text-overflow: ellipsis;
          font-size: 0.98rem;
          font-weight: 800;
        }

        .ai-nav-item__badge {
          position: relative;
          z-index: 1;
          padding: 4px 8px;
          border-radius: 999px;
          color: var(--accent);
          background: rgba(var(--accent-rgb, 99, 102, 241), 0.12);
          font-size: var(--app-font-size-xs);
          font-weight: 950;
        }

        .ai-nav-item__icon {
          position: relative;
          z-index: 1;
          width: 38px;
          height: 38px;
          display: grid;
          place-items: center;
          border-radius: 14px;
          color: currentColor;
          background: rgba(var(--accent-rgb, 99, 102, 241), 0.08);
          border: 1px solid rgba(var(--accent-rgb, 99, 102, 241), 0.08);
          font-size: 1.1rem;
          font-weight: 900;
        }

        .ai-nav-item--active .ai-nav-item__icon {
          background: rgba(var(--accent-rgb, 99, 102, 241), 0.16);
          border-color: rgba(var(--accent-rgb, 99, 102, 241), 0.22);
        }

        .ai-nav-item__chevron {
          position: relative;
          z-index: 1;
          width: 24px;
          height: 24px;
          display: grid;
          place-items: center;
          border-radius: 9px;
          color: currentColor;
          transform-origin: center;
          transition:
            transform 320ms cubic-bezier(0.22, 1, 0.36, 1),
            background 220ms ease;
        }

        .ai-nav-group--open .ai-nav-item__chevron {
          transform: rotate(180deg);
          background: rgba(var(--accent-rgb, 99, 102, 241), 0.1);
        }

        .ai-submenu {
          display: grid;
          grid-template-rows: 0fr;
          opacity: 0;
          transform: translateY(-8px) scaleY(0.985);
          transform-origin: top center;
          visibility: hidden;
          will-change: grid-template-rows, opacity, transform;
          transition:
            grid-template-rows 420ms cubic-bezier(0.22, 1, 0.36, 1),
            opacity 240ms ease,
            transform 420ms cubic-bezier(0.22, 1, 0.36, 1),
            visibility 0s linear 420ms;
        }

        .ai-nav-group--open .ai-submenu {
          grid-template-rows: 1fr;
          opacity: 1;
          transform: translateY(0) scaleY(1);
          visibility: visible;
          transition:
            grid-template-rows 420ms cubic-bezier(0.22, 1, 0.36, 1),
            opacity 260ms ease 40ms,
            transform 420ms cubic-bezier(0.22, 1, 0.36, 1),
            visibility 0s linear 0s;
        }

        .ai-submenu__inner {
          min-height: 0;
          overflow: hidden;
          margin-right: 28px;
          padding: 0 14px 0 0;
          border-right: 1px solid rgba(var(--accent-rgb, 99, 102, 241), 0.2);
          transition:
            padding-top 360ms cubic-bezier(0.22, 1, 0.36, 1),
            padding-bottom 360ms cubic-bezier(0.22, 1, 0.36, 1);
        }

        .ai-nav-group--open .ai-submenu__inner {
          padding-top: 4px;
          padding-bottom: 6px;
        }

        .ai-subitem {
          position: relative;
          width: 100%;
          min-height: 40px;
          display: grid;
          grid-template-columns: 10px minmax(0, 1fr) 30px;
          align-items: center;
          gap: 8px;
          margin: 3px 0;
          padding: 7px 8px;
          border: 0;
          border-radius: 13px;
          cursor: pointer;
          color: var(--text-secondary);
          background: transparent;
          text-align: right;
          transition:
            color 150ms ease,
            background 150ms ease,
            transform 150ms ease;
        }

        .ai-subitem:hover {
          color: var(--text-primary);
          background: var(--primary-surface);
          transform: translateX(-2px);
        }

        .ai-subitem--active {
          color: var(--accent);
          background: rgba(var(--accent-rgb, 99, 102, 241), 0.11);
        }

        .ai-subitem__dot {
          width: 7px;
          height: 7px;
          border-radius: 999px;
          background: currentColor;
          box-shadow: 0 0 10px rgba(var(--accent-rgb, 99, 102, 241), 0.38);
        }

        .ai-subitem__label {
          min-width: 0;
          overflow: hidden;
          white-space: nowrap;
          text-overflow: ellipsis;
          font-size: 0.86rem;
          font-weight: 760;
        }

        .ai-subitem__icon {
          width: 30px;
          height: 30px;
          display: grid;
          place-items: center;
          border-radius: 10px;
          background: var(--primary-surface);
          font-weight: 900;
        }

        .ai-sidebar__footer {
          position: relative;
          z-index: 2;
          padding: 14px 20px 22px;
          border-top: 1px solid rgba(var(--accent-rgb, 99, 102, 241), 0.1);
          background: linear-gradient(180deg, transparent, rgba(2, 6, 23, ${isDark ? "0.16" : "0.04"}));
        }

        .ai-footer-link,
        .ai-logout {
          width: 100%;
          min-height: 46px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          border-radius: 15px;
          padding: 0 12px;
          font-size: 0.94rem;
          font-weight: 850;
        }

        .ai-footer-link {
          border: 0;
          cursor: pointer;
          text-align: right;
          background: transparent;
          color: var(--text-secondary);
          border-bottom: 1px solid rgba(var(--accent-rgb, 99, 102, 241), 0.08);
          margin-bottom: 8px;
        }

        .ai-logout {
          border: 0;
          cursor: pointer;
          text-align: right;
          color: #fb7185;
          background: transparent;
          transition:
            background 150ms ease,
            transform 150ms ease;
        }

        .ai-logout:hover {
          background: rgba(244, 63, 94, 0.1);
          transform: translateX(-2px);
        }

        @media (max-width: 520px) {
          .ai-sidebar {
            top: 8px;
            right: -340px;
            bottom: 8px;
            width: min(340px, calc(100vw - 16px));
          }

          .ai-sidebar--open {
            right: 8px;
          }

          .ai-sidebar__header {
            padding: 22px 18px 12px;
          }

          .hex-circuit {
            width: 34%;
            opacity: ${isDark ? "0.58" : "0.34"};
          }

          .ai-nav {
            padding-inline: 14px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .sidebar-overlay,
          .ai-sidebar,
          .ai-sidebar__close,
          .ai-menu-toggle-all,
          .ai-nav-item,
          .ai-nav-item__beam,
          .ai-nav-item__chevron,
          .ai-submenu,
          .ai-subitem,
          .ai-logout,
          .circuit-line,
          .hex-shape,
          .circuit-node {
            animation: none !important;
            transition-duration: 1ms !important;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .ai-sidebar,
          .sidebar-overlay,
          .circuit-line,
          .hex-shape,
          .circuit-node,
          .ai-nav-item,
          .ai-subitem,
          .ai-sidebar__close,
          .ai-menu-toggle-all {
            animation: none !important;
            transition-duration: 1ms !important;
          }
        }
      `}</style>
    </>
  );
};

export default React.memo(Sidebar);
