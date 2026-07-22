// src/app/components/hooks/useThemeStyles.ts
import { useTheme } from "../../providers/ThemeProvider";

export const useThemeStyles = () => {
  const { theme, mode, palette, isDark } = useTheme();

  const getGlassStyle = () => ({
    background: "var(--card-bg)",
    backdropFilter: "blur(12px)",
    border: "1px solid var(--card-border)",
    boxShadow: isDark
      ? "0 8px 32px rgba(0, 0, 0, 0.3)"
      : "0 8px 32px rgba(0, 0, 0, 0.1)",
  });

  const getTextColors = () => ({
    primary: "var(--foreground)",
    secondary: "var(--text-secondary)",
    tertiary: "var(--text-tertiary)",
    accent: "var(--accent)",
  });

  const getGradients = () => ({
    background: "var(--background)",
    header: "var(--accent-gradient)",
    button: {
      primary: "var(--accent-gradient)",
      danger: "linear-gradient(135deg, #ef4444, #dc2626)",
      success: "linear-gradient(135deg, #10b981, #059669)",
    },
  });

  return {
    theme,
    mode,
    palette,
    isDark,
    getGlassStyle,
    getTextColors,
    getGradients,
  };
};
