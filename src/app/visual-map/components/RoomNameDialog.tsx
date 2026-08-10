import type { FloorShape } from "../types";

type Props = {
  draft: FloorShape;
  name: string;
  onNameChange: (name: string) => void;
  onConfirm: () => void;
  onCancel: () => void;
};

export default function RoomNameDialog({
  draft,
  name,
  onNameChange,
  onConfirm,
  onCancel,
}: Props) {
  return (
    <div className="room-name-overlay" role="presentation" onMouseDown={onCancel}>
      <form
        className="room-name-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="room-name-dialog-title"
        onMouseDown={(event) => event.stopPropagation()}
        onSubmit={(event) => {
          event.preventDefault();
          onConfirm();
        }}
      >
        <div className="room-name-dialog__icon" aria-hidden="true">
          ▭
        </div>

        <div className="room-name-dialog__copy">
          <span>Room definition</span>
          <h3 id="room-name-dialog-title">نام این اتاق چیست؟</h3>
          <p>اتاق تا زمانی که نام نداشته باشد روی پلان ثبت نمی‌شود.</p>
        </div>

        <label className="room-name-field">
          <span>نام اتاق *</span>
          <input
            autoFocus
            value={name}
            onChange={(event) => onNameChange(event.target.value)}
            placeholder="مثلاً اتاق سرور، حراست، مدیریت..."
          />
        </label>

        <div className="room-name-size">
          <span>ابعاد</span>
          <strong>
            {Math.round(draft.width).toLocaleString("fa-IR")} ×{" "}
            {Math.round(draft.height).toLocaleString("fa-IR")}
          </strong>
        </div>

        <div className="room-name-dialog__actions">
          <button type="button" onClick={onCancel}>
            انصراف
          </button>
          <button type="submit" className="is-primary" disabled={!name.trim()}>
            ثبت اتاق
          </button>
        </div>
      </form>
    </div>
  );
}
