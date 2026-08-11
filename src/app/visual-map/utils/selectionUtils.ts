import type { FloorShape } from "../types";

export type SelectionBox = {
  left: number;
  top: number;
  right: number;
  bottom: number;
};

export const getShapeSelectionBounds = (shape: FloorShape): SelectionBox => {
  if (shape.type === "room") {
    return {
      left: shape.x,
      top: shape.y,
      right: shape.x + shape.width,
      bottom: shape.y + shape.height,
    };
  }

  const radians = (shape.rotation * Math.PI) / 180;
  const endX = shape.x + Math.cos(radians) * shape.width;
  const endY = shape.y + Math.sin(radians) * shape.width;
  const padding = shape.type === "wall" ? 10 : 7;

  return {
    left: Math.min(shape.x, endX) - padding,
    top: Math.min(shape.y, endY) - padding,
    right: Math.max(shape.x, endX) + padding,
    bottom: Math.max(shape.y, endY) + padding,
  };
};

export const boxesIntersect = (a: SelectionBox, b: SelectionBox) =>
  a.left <= b.right &&
  a.right >= b.left &&
  a.top <= b.bottom &&
  a.bottom >= b.top;
