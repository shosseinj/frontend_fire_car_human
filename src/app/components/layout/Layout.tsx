// src/app/components/layout/Layout.tsx

"use client";

import React, { memo, type ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import Header from "./Header";
import Footer from "./Footer";
import Sidebar from "./Sidebar";
import { URLs } from "../../config/urls";
import { useAuth } from "../../providers/AuthProvider";
import { canAccessRoute } from "../../utils/routePermissions";
import PermissionDenied from "../auth/PermissionDenied";

type LayoutProps = {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  fastApiUrl?: string;
  wsUrl?: string;
  showHeader?: boolean;
  showFooter?: boolean;
  fullWidth?: boolean;
};

const Layout: React.FC<LayoutProps> = ({
  children,
  title = "⚡ سامانه تشخیص چهره - AI Live Stream",
  subtitle = "",
  fastApiUrl = URLs.fastapi.base,
  wsUrl = URLs.websocket.base,
  showHeader = true,
  showFooter = true,
}) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [companyName, setCompanyName] = useState<string>("");
  const pathname = usePathname();
  const { user, isLoading: authLoading } = useAuth();
  const routeAllowed = authLoading || !user ? true : canAccessRoute(user, pathname);

  useEffect(() => {
    const loadCompanyName = () => {
      const savedSettings = localStorage.getItem("app_settings");
      if (!savedSettings) return;
      try {
        const settings = JSON.parse(savedSettings);
        setCompanyName(settings.general?.siteName || "");
      } catch (e) {
        console.error("Error loading company name:", e);
      }
    };

    loadCompanyName();
    window.addEventListener("storage", loadCompanyName);
    return () => window.removeEventListener("storage", loadCompanyName);
  }, []);

  const finalSubtitle = useMemo(() => companyName?.trim()
    ? subtitle?.trim()
      ? `${subtitle} - ${companyName}`
      : companyName
    : subtitle, [companyName, subtitle]);

  const handleMenuClick = useCallback(() => {
    setIsSidebarOpen((value) => !value);
  }, []);
  const handleSidebarClose = useCallback(() => {
    setIsSidebarOpen(false);
  }, []);

  return (
    <div className="app-shell">
      {showHeader && (
        <Header
          title={title}
          subtitle={finalSubtitle}
          onMenuClick={handleMenuClick}
          isMenuOpen={isSidebarOpen}
          showBackButton={pathname !== "/"}
        />
      )}

      <main className="app-main">{authLoading ? null : routeAllowed ? children : <PermissionDenied />}</main>

      {showFooter && <Footer fastApiUrl={fastApiUrl} wsUrl={wsUrl} totalPersons={0} />}

      <Sidebar isOpen={isSidebarOpen} onClose={handleSidebarClose} />
    </div>
  );
};

export default memo(Layout);
