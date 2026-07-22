// src/app/components/ui/ContextMenu.tsx
"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

type ContextMenuItem = {
  icon: string;
  label: string;
  shortcut?: string;
  onClick: () => void;
  color?: string;
};

type ContextMenuProps = {
  x: number;
  y: number;
  items: ContextMenuItem[];
  onClose: () => void;
};

export default function ContextMenu({ x, y, items, onClose }: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ x, y });
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [onClose]);

  useEffect(() => {
    if (menuRef.current) {
      const menuRect = menuRef.current.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;

      let newX = x;
      let newY = y;

      if (newX + menuRect.width > viewportWidth) {
        newX = viewportWidth - menuRect.width - 10;
      }

      if (newY + menuRect.height > viewportHeight) {
        newY = viewportHeight - menuRect.height - 10;
      }

      if (newX < 10) newX = 10;
      if (newY < 10) newY = 10;

      setPosition({ x: newX, y: newY });
    }
  }, [x, y]);

  if (!mounted) return null;

  return createPortal(
    <div
      ref={menuRef}
      style={{
        position: "fixed",
        left: position.x,
        top: position.y,
        zIndex: 999999,
        minWidth: "220px",
        background: "rgba(20, 25, 35, 0.98)",
        backdropFilter: "blur(16px)",
        borderRadius: "12px",
        border: "1px solid rgba(255, 255, 255, 0.1)",
        boxShadow: "0 20px 60px rgba(0, 0, 0, 0.5)",
        padding: "8px 0",
        fontFamily: "var(--app-font-family)",
        direction: "rtl",
      }}
    >
      {items.map((item, index) => (
        <button
          key={index}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            console.log("Menu item clicked:", item.label);
            // Call the item's onClick first
            item.onClick();
            // Then close the menu (with a small delay to ensure onClick completes)
            setTimeout(() => {
              onClose();
            }, 50);
          }}
          style={{
            padding: "10px 16px",
            width: "100%",
            border: "none",
            background: "transparent",
            display: "flex",
            alignItems: "center",
            gap: "12px",
            cursor: "pointer",
            color: item.color || "#e2e8f0",
            fontSize: "0.95rem",
            transition: "all 0.2s ease",
            textAlign: "right",
            fontFamily: "var(--app-font-family)",
            borderBottom: index < items.length - 1 ? "1px solid rgba(255, 255, 255, 0.05)" : "none",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "rgba(var(--accent-rgb), 0.16)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "transparent";
          }}
        >
          <span style={{ fontSize: "1.2rem", minWidth: "24px" }}>{item.icon}</span>
          <span style={{ flex: 1 }}>{item.label}</span>
          {item.shortcut && <span style={{ color: "#64748b", fontSize: "0.8rem" }}>{item.shortcut}</span>}
        </button>
      ))}
    </div>,
    document.body,
  );
}
