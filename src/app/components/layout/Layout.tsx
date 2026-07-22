// src/app/components/layout/Layout.tsx

"use client";

import React, { ReactNode, useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import Header from "./Header";
import Footer from "./Footer";
import Sidebar from "./Sidebar";
import { URLs } from "../../config/urls";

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

  const finalSubtitle = companyName?.trim()
    ? subtitle?.trim()
      ? `${subtitle} - ${companyName}`
      : companyName
    : subtitle;

  return (
    <div className="app-shell">
      {showHeader && (
        <Header
          title={title}
          subtitle={finalSubtitle}
          onMenuClick={() => setIsSidebarOpen((value) => !value)}
          isMenuOpen={isSidebarOpen}
          showBackButton={pathname !== "/"}
        />
      )}

      <main className="app-main">{children}</main>

      {showFooter && <Footer fastApiUrl={fastApiUrl} wsUrl={wsUrl} totalPersons={0} />}

      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />
    </div>
  );
};

export default Layout;
