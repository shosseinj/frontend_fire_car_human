import type { SelectionMarqueeState } from "../types";

type Props = {
  marquee: SelectionMarqueeState | null;
  selectedCount: number;
  onClearSelection: () => void;
};

export default function SelectionOverlay({
  marquee,
  selectedCount,
  onClearSelection,
}: Props) {
  return (
    <>
      {marquee && (
        <div
          className="selection-marquee"
          style={{
            left: Math.min(marquee.startLocalX, marquee.currentLocalX),
            top: Math.min(marquee.startLocalY, marquee.currentLocalY),
            width: Math.abs(marquee.currentLocalX - marquee.startLocalX),
            height: Math.abs(marquee.currentLocalY - marquee.startLocalY),
          }}
        />
      )}

      {selectedCount > 1 && (
        <div className="multi-selection-hud">
          <span className="multi-selection-hud__count">
            {selectedCount.toLocaleString("fa-IR")}
          </span>
          <div>
            <strong>آیتم انتخاب شده</strong>
            <small>برای جابه‌جایی، یکی از آیتم‌های انتخاب‌شده را Drag کنید</small>
          </div>
          <button type="button" onClick={onClearSelection}>
            لغو انتخاب
          </button>
        </div>
      )}
    </>
  );
}
