import type { MapItem } from "../types";

export const dedupeMapItems = (items: MapItem[]): MapItem[] => {
  const seen = new Set<string>();

  return items.filter((item) => {
    const key = `${item.type}:${String(item.entityId)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};
