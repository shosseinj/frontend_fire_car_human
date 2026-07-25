export type UiFontScale = "compact" | "normal" | "comfortable";

export const UI_SCALE_EVENT = "app-ui-scale-change";
export const UI_SCALE_BASE_FONT_PX = 16;

export const UI_FONT_SCALE_FACTORS: Record<UiFontScale, number> = {
  compact: 0.9,
  normal: 1,
  comfortable: 1.1,
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/**
 * Calculates a UI scale from the real CSS viewport only.
 * It intentionally ignores devicePixelRatio because browser zoom and OS display
 * scaling can change that value and cause double scaling.
 */
export function calculateViewportUiScale(width: number, height: number): number {
  if (!Number.isFinite(width) || !Number.isFinite(height)) return 1;

  // Mobile and tablet layouts already have their own responsive rules. Keep the
  // root size stable so touch targets and line wrapping do not become smaller.
  if (width < 1200) return 1;

  // Compact laptop viewports receive only a very small reduction.
  if (width < 1360 || height < 720) {
    const widthPenalty = clamp((1360 - width) / 800, 0, 1) * 0.025;
    const heightPenalty = clamp((720 - height) / 320, 0, 1) * 0.02;
    return Number(clamp(1 - widthPenalty - heightPenalty, 0.96, 1).toFixed(3));
  }

  const widthGain = clamp((width - 1440) / 1120, 0, 1) * 0.12;
  const heightGain = clamp((height - 900) / 540, 0, 1) * 0.06;
  const extraWidthGain = clamp((width - 2560) / 1280, 0, 1) * 0.03;
  const extraHeightGain = clamp((height - 1440) / 720, 0, 1) * 0.04;

  return Number(
    clamp(1 + widthGain + heightGain + extraWidthGain + extraHeightGain, 1, 1.25).toFixed(3),
  );
}

export function getUserUiScale(fontScale: UiFontScale): number {
  return UI_FONT_SCALE_FACTORS[fontScale] ?? 1;
}

export function calculateEffectiveUiScale(
  width: number,
  height: number,
  fontScale: UiFontScale,
) {
  const viewportScale = calculateViewportUiScale(width, height);
  const userScale = getUserUiScale(fontScale);
  const effectiveScale = Number(clamp(viewportScale * userScale, 0.9, 1.36).toFixed(3));

  return {
    viewportScale,
    userScale,
    effectiveScale,
    rootFontSizePx: Number((UI_SCALE_BASE_FONT_PX * effectiveScale).toFixed(3)),
  };
}

export function applyResponsiveUiScale(
  root: HTMLElement,
  fontScale: UiFontScale,
  width: number,
  height: number,
) {
  const scale = calculateEffectiveUiScale(width, height, fontScale);

  root.style.setProperty("--viewport-ui-scale", String(scale.viewportScale));
  root.style.setProperty("--user-text-scale", String(scale.userScale));
  root.style.setProperty("--effective-ui-scale", String(scale.effectiveScale));
  root.style.setProperty("--app-root-font-size", `${scale.rootFontSizePx}px`);
  root.dataset.viewportUiScale = String(scale.viewportScale);
  root.dataset.userTextScale = String(scale.userScale);
  root.dataset.effectiveUiScale = String(scale.effectiveScale);

  return scale;
}
