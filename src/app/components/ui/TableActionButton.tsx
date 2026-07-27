"use client";

import { Pencil, Trash2 } from "lucide-react";
import type { ButtonHTMLAttributes, MouseEvent, PointerEvent, ReactNode } from "react";
import styles from "./TableActionButton.module.css";

export type TableActionKind = "edit" | "delete";

type TableActionButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  action: TableActionKind;
  label?: string;
  icon?: ReactNode;
};

const defaultLabels: Record<TableActionKind, string> = {
  edit: "ویرایش",
  delete: "حذف",
};

export function TableActionButton({
  action,
  label = defaultLabels[action],
  icon,
  className = "",
  onClick,
  onPointerDown,
  title,
  type = "button",
  ...buttonProps
}: TableActionButtonProps) {
  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    // Prevent AG Grid row selection/dragging while preserving legacy delegated click handlers.
    event.stopPropagation();
    onPointerDown?.(event);
  };

  const handleClick = onClick
    ? (event: MouseEvent<HTMLButtonElement>) => {
        event.preventDefault();
        event.stopPropagation();
        onClick(event);
      }
    : undefined;

  return (
    <button
      {...buttonProps}
      type={type}
      className={`${styles.button} ${styles[action]} ${className}`.trim()}
      aria-label={buttonProps["aria-label"] ?? label}
      title={title ?? label}
      data-grid-action="true"
      onPointerDown={handlePointerDown}
      onClick={handleClick}
    >
      {icon ?? (action === "edit" ? <Pencil aria-hidden="true" /> : <Trash2 aria-hidden="true" />)}
    </button>
  );
}

export function TableActionGroup({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`${styles.group} ${className}`.trim()} data-grid-action="true">
      {children}
    </div>
  );
}
