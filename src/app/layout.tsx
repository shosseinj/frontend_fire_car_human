// src/app/layout.tsx (update)
import type { Metadata } from "next";
import "./globals.css";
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
      data-color-theme="cyan"
      data-theme="dark-cyan"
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
