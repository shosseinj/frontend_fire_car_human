import type { PointerEvent as ReactPointerEvent } from "react";

const TIME_PICKER_TRIGGER_WIDTH_PX = 46;

type TimeInputWithPicker = HTMLInputElement & {
  showPicker?: () => void;
};

export function isTimePickerTriggerPointer(
  clientX: number,
  rect: Pick<DOMRect, "left" | "right">,
): boolean {
  return clientX >= Math.max(rect.left, rect.right - TIME_PICKER_TRIGGER_WIDTH_PX);
}

export function openNativeTimePickerFromIndicator(
  event: ReactPointerEvent<HTMLInputElement>,
): void {
  if (event.button !== 0) return;

  const input = event.currentTarget as TimeInputWithPicker;
  if (input.disabled || input.readOnly) return;
  if (!isTimePickerTriggerPointer(event.clientX, input.getBoundingClientRect())) return;
  if (typeof input.showPicker !== "function") return;

  event.preventDefault();
  input.focus({ preventScroll: true });

  try {
    input.showPicker();
  } catch {
    // Some browsers expose showPicker() but reject it for unsupported input
    // types or when transient user activation is unavailable. In those cases,
    // keep the native input fully usable instead of surfacing an error.
  }
}
