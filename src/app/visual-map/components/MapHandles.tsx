import type { MouseEvent } from "react";

export const ResizeHandle = ({
  onMouseDown,
}: {
  onMouseDown: (event: MouseEvent) => void;
}) => (
  <div
    onMouseDown={onMouseDown}
    title="تغییر اندازه"
    style={{
      position: "absolute",
      bottom: "-8px",
      right: "-8px",
      width: "16px",
      height: "16px",
      backgroundColor: "var(--vm-surface, #ffffff)",
      border: "2px solid var(--accent)",
      borderRadius: "4px",
      cursor: "nwse-resize",
      zIndex: 30,
      boxShadow: "0 3px 10px rgba(var(--accent-rgb), 0.28)",
    }}
  />
);

export const RotateHandle = ({
  rotation,
  radius,
  width,
  height,
  onMouseDown,
}: {
  rotation: number;
  radius: number;
  width: number;
  height: number;
  onMouseDown: (event: MouseEvent) => void;
}) => {
  const rad = (rotation * Math.PI) / 180;
  const x = width / 2 + Math.cos(rad) * (radius + 20) - 7;
  const y = height / 2 + Math.sin(rad) * (radius + 20) - 7;

  return (
    <div
      onMouseDown={onMouseDown}
      title="چرخش دوربین"
      style={{
        position: "absolute",
        left: `${x}px`,
        top: `${y}px`,
        width: "18px",
        height: "18px",
        backgroundColor: "var(--vm-surface, #ffffff)",
        border: "3px solid #f59e0b",
        borderRadius: "50%",
        cursor: "grab",
        zIndex: 30,
        boxShadow: "0 4px 12px rgba(245, 158, 11, 0.28)",
      }}
    >
      <span
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: "3px",
          borderRadius: "50%",
          background: "#f59e0b",
        }}
      />
    </div>
  );
};
