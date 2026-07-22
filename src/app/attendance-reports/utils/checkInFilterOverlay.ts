const FILTER_OVERLAY_VALUES = new Set([
  "combobox",
  "persian-date-picker",
]);

type DatasetCarrier = {
  dataset?: {
    checkinFilterOverlay?: string;
    uiOverlay?: string;
  };
  classList?: {
    contains: (className: string) => boolean;
  };
};

const hasDataset = (entry: EventTarget): entry is EventTarget & DatasetCarrier =>
  typeof entry === "object" && entry !== null && "dataset" in entry;

export const isCheckInFilterSurfacePath = (
  path: EventTarget[],
  panel: EventTarget | null,
  trigger: EventTarget | null,
): boolean =>
  path.some((entry) => {
    if (entry === panel || entry === trigger) return true;
    if (!hasDataset(entry)) return false;
    if (entry.dataset?.checkinFilterOverlay === "true") return true;
    if (FILTER_OVERLAY_VALUES.has(entry.dataset?.uiOverlay ?? "")) return true;
    return entry.classList?.contains("pdp-popup") ?? false;
  });
