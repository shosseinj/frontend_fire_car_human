// src/app/components/ui/TableSearch.tsx
"use client";

import React, { useState, useEffect } from "react";
import { useTheme } from "../../providers/ThemeProvider";

interface TableSearchProps {
  onSearch: (value: string) => void;
  placeholder?: string;
  delay?: number;
}

const TableSearch: React.FC<TableSearchProps> = ({ onSearch, placeholder = "جستجو در تمام ستون‌ها...", delay = 300 }) => {
  const { theme } = useTheme();
  const [searchValue, setSearchValue] = useState("");
  const [isFocused, setIsFocused] = useState(false);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      onSearch(searchValue);
    }, delay);

    return () => clearTimeout(timer);
  }, [searchValue, onSearch, delay]);

  const handleClear = () => {
    setSearchValue("");
    onSearch("");
  };

  return (
    <div
      style={{
        position: "relative",
        width: "300px",
        margin: "0 0 10px auto", // Push to left in RTL
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          background: theme === "dark" ? "rgba(30, 41, 59, 0.8)" : "rgba(255, 255, 255, 0.9)",
          border: `2px solid ${isFocused ? "var(--accent)" : theme === "dark" ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)"}`,
          borderRadius: "8px",
          padding: "8px 12px",
          transition: "all 0.2s ease",
          backdropFilter: "blur(8px)",
          boxShadow: isFocused ? "0 0 0 3px rgba(var(--accent-rgb), 0.2)" : "none",
        }}
      >
        {/* Search Icon */}
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={theme === "dark" ? "#94a3b8" : "#64748b"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginLeft: "8px" }}>
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>

        {/* Input */}
        <input
          type="text"
          value={searchValue}
          onChange={(e) => setSearchValue(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder={placeholder}
          style={{
            flex: 1,
            background: "transparent",
            border: "none",
            outline: "none",
            color: theme === "dark" ? "#fff" : "#1e293b",
            fontSize: "0.9rem",
            fontFamily: "var(--app-font-family)",
            direction: "rtl",
          }}
        />

        {/* Clear button */}
        {searchValue && (
          <button
            onClick={handleClear}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              padding: "4px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: "50%",
              transition: "background 0.2s ease",
              marginRight: "4px",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = theme === "dark" ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.05)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "none";
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={theme === "dark" ? "#94a3b8" : "#64748b"} strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        )}
      </div>

      {/* Search info */}
      {searchValue && (
        <div
          style={{
            position: "absolute",
            bottom: "-22px",
            left: "0",
            fontSize: "var(--app-font-size-sm)",
            color: theme === "dark" ? "#94a3b8" : "#64748b",
          }}
        >
          🔍 جستجو در تمام فیلدها...
        </div>
      )}
    </div>
  );
};

export default TableSearch;
