// src/app/layout.tsx (update)
import type { Metadata } from "next";
import "./globals.css";
import "./components/ui/ag-grid-table/agGridTable.css";
import { ThemeProvider } from "./providers/ThemeProvider";
import { AuthProvider } from "./providers/AuthProvider"; // Add this


const appearanceInitScript = `
(() => {
  try {
    const root = document.documentElement;
    const mode = localStorage.getItem("theme");
    const palette = localStorage.getItem("theme_palette");
    const fontFamily = localStorage.getItem("app_font_family");
    const fontScale = localStorage.getItem("app_font_scale");
    const textTone = localStorage.getItem("app_text_tone");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const safeMode = mode === "light" || mode === "dark" ? mode : prefersDark ? "dark" : "light";
    const safePalette = ["cyan", "blue", "emerald", "violet", "rose", "ocean", "orange", "grape", "pink", "mint", "amber", "crimson", "indigo", "teal", "gold"].includes(palette || "") ? palette : "blue";
    const safeFontFamily = ["vazir", "tahoma", "system", "inter", "roboto", "poppins", "lato", "montserrat", "vazirCode", "shabnam", "samim"].includes(fontFamily || "") ? fontFamily : "vazir";
    const safeFontScale = ["compact", "normal", "comfortable"].includes(fontScale || "") ? fontScale : "normal";
    const safeTextTone = ["default", "highContrast", "soft"].includes(textTone || "") ? textTone : "default";

    const width = Math.round(window.visualViewport?.width || window.innerWidth || 1440);
    const height = Math.round(window.visualViewport?.height || window.innerHeight || 900);
    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
    let viewportScale = 1;

    if (width >= 1200 && (width < 1360 || height < 720)) {
      const widthPenalty = clamp((1360 - width) / 800, 0, 1) * 0.025;
      const heightPenalty = clamp((720 - height) / 320, 0, 1) * 0.02;
      viewportScale = clamp(1 - widthPenalty - heightPenalty, 0.96, 1);
    } else if (width >= 1360) {
      const widthGain = clamp((width - 1440) / 1120, 0, 1) * 0.12;
      const heightGain = clamp((height - 900) / 540, 0, 1) * 0.06;
      const extraWidthGain = clamp((width - 2560) / 1280, 0, 1) * 0.03;
      const extraHeightGain = clamp((height - 1440) / 720, 0, 1) * 0.04;
      viewportScale = clamp(1 + widthGain + heightGain + extraWidthGain + extraHeightGain, 1, 1.25);
    }

    const userScale = safeFontScale === "compact" ? 0.9 : safeFontScale === "comfortable" ? 1.1 : 1;
    const effectiveScale = clamp(viewportScale * userScale, 0.9, 1.36);

    root.style.setProperty("--viewport-ui-scale", String(Number(viewportScale.toFixed(3))));
    root.style.setProperty("--user-text-scale", String(userScale));
    root.style.setProperty("--effective-ui-scale", String(Number(effectiveScale.toFixed(3))));
    root.style.setProperty("--app-root-font-size", (16 * effectiveScale).toFixed(3) + "px");
    root.dataset.viewportUiScale = String(Number(viewportScale.toFixed(3)));
    root.dataset.userTextScale = String(userScale);
    root.dataset.effectiveUiScale = String(Number(effectiveScale.toFixed(3)));

    root.classList.remove("light", "dark");
    root.classList.add(safeMode);
    root.dataset.themeMode = safeMode;
    root.dataset.colorTheme = safePalette || "blue";
    root.dataset.theme = safeMode + "-" + (safePalette || "blue");
    root.dataset.fontFamily = safeFontFamily || "vazir";
    root.dataset.fontScale = safeFontScale || "normal";
    root.dataset.textTone = safeTextTone || "default";
    root.style.colorScheme = safeMode;
  } catch (_error) {
    document.documentElement.classList.add("dark");
    document.documentElement.dataset.colorTheme = "blue";
    document.documentElement.dataset.fontFamily = "vazir";
    document.documentElement.dataset.fontScale = "normal";
    document.documentElement.dataset.textTone = "default";
    document.documentElement.style.setProperty("--viewport-ui-scale", "1");
    document.documentElement.style.setProperty("--user-text-scale", "1");
    document.documentElement.style.setProperty("--effective-ui-scale", "1");
    document.documentElement.style.setProperty("--app-root-font-size", "16px");
  }
})();
`;

export const metadata: Metadata = {
  title: "Face Recognition System",
  description: "AI Face Recognition System with Light/Dark Mode",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fa"
      dir="rtl"
      className="dark"
      data-theme-mode="dark"
      data-color-theme="blue"
      data-theme="dark-blue"
      data-font-family="vazir"
      data-font-scale="normal"
      data-text-tone="default"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: appearanceInitScript }} />
      </head>
      <body className="antialiased">
        <ThemeProvider>
          <AuthProvider>{children}</AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
