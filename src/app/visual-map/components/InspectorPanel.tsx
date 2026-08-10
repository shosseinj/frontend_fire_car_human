import type { Dispatch, SetStateAction } from "react";
import type {
  Camera,
  EditLayer,
  FloorShape,
  MapItem,
} from "../types";

type Props = {
  selectedItem: MapItem | null;
  selectedShape: FloorShape | null;
  selectedCamera: Camera | null;
  editLayer: EditLayer;
  floorShapes: FloorShape[];
  selectedShapeId: string | null;
  setFloorShapes: Dispatch<SetStateAction<FloorShape[]>>;
  wallHeight3d: number;
  onSelectFloorLayer: (shapeId: string) => void;
  onRemoveShape: () => void;
  onCameraSizeChange: (size: number) => void;
  onOpenLiveCamera: (cameraId: number) => void;
  onRemoveItem: () => void;
};

export default function InspectorPanel({
  selectedItem,
  selectedShape,
  selectedCamera,
  editLayer,
  floorShapes,
  selectedShapeId,
  setFloorShapes,
  wallHeight3d,
  onSelectFloorLayer,
  onRemoveShape,
  onCameraSizeChange,
  onOpenLiveCamera,
  onRemoveItem,
}: Props) {
  return (
    <aside
      className={`inspector-panel ${
        selectedItem || selectedShape ? "has-selection" : ""
      }`}
    >
      <div className="panel-heading inspector-heading">
        <div>
          <span>Properties</span>
          <h2>خصوصیات انتخاب</h2>
        </div>
        {selectedItem && (
          <span className={`type-badge type-badge--${selectedItem.type}`}>
            {selectedItem.type === "camera" ? "دوربین" : "بخش"}
          </span>
        )}
        {selectedShape && (
          <span className={`type-badge type-badge--shape-${selectedShape.type}`}>
            {selectedShape.type === "room"
              ? "اتاق ترسیمی"
              : selectedShape.type === "wall"
                ? "دیوار"
                : "اندازه"}
          </span>
        )}
      </div>

      <div className={`active-layer-banner active-layer-banner--${editLayer}`}>
        <span>
          {editLayer === "floor"
            ? "ویرایش پلان فعال است؛ بخش‌ها و دوربین‌ها کلیک اتاق‌ها را نمی‌گیرند."
            : editLayer === "equipment"
              ? "ویرایش دوربین و بخش فعال است؛ اتاق‌ها مزاحم انتخاب آن‌ها نیستند."
              : "حالت ترکیبی فعال است."}
        </span>
      </div>

      {floorShapes.length > 0 && (
        <section className="layers-navigator" aria-label="لایه‌های پلان">
          <div className="layers-navigator__header">
            <div>
              <span>Layers</span>
              <strong>لایه‌های پلان</strong>
            </div>
            <span className="layers-count">
              {floorShapes.length.toLocaleString("fa-IR")}
            </span>
          </div>

          <div className="layers-list">
            {floorShapes.map((shape, index) => (
              <button
                type="button"
                key={shape.id}
                className={`layer-row ${
                  selectedShapeId === shape.id ? "is-active" : ""
                }`}
                onClick={() => onSelectFloorLayer(shape.id)}
                title="انتخاب و آوردن لایه برای ویرایش"
              >
                <span
                  className={`layer-row__icon layer-row__icon--${shape.type}`}
                  aria-hidden="true"
                >
                  {shape.type === "room"
                    ? "▭"
                    : shape.type === "wall"
                      ? "╱"
                      : "↔"}
                </span>
                <span className="layer-row__copy">
                  <strong>
                    {shape.label ||
                      `${
                        shape.type === "room"
                          ? "اتاق"
                          : shape.type === "wall"
                            ? "دیوار"
                            : "اندازه"
                      } ${index + 1}`}
                  </strong>
                  <small>
                    {shape.type === "room"
                      ? "اتاق ترسیمی"
                      : shape.type === "wall"
                        ? "دیوار"
                        : "اندازه‌گیری"}
                  </small>
                </span>
                <span className="layer-row__action" aria-hidden="true">
                  ›
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {!selectedItem && !selectedShape ? (
        <div className="inspector-empty">
          <div className="inspector-empty__icon">◇</div>
          <strong>آیتمی انتخاب نشده</strong>
          <p>
            یک بخش، دوربین، اتاق یا دیوار را انتخاب کنید تا مشخصات فضایی آن
            نمایش داده شود.
          </p>
        </div>
      ) : selectedShape ? (
        <div className="inspector-content">
          <section className="inspector-card inspector-summary">
            <div
              className={`summary-icon summary-icon--shape-${selectedShape.type}`}
            >
              {selectedShape.type === "room"
                ? "▭"
                : selectedShape.type === "wall"
                  ? "╱"
                  : "↔"}
            </div>
            <div>
              <span>لایه فضایی</span>
              <strong>{selectedShape.label}</strong>
            </div>
          </section>

          <section className="inspector-block">
            <div className="inspector-block__title">
              <span>موقعیت و هندسه</span>
            </div>
            <div className="metric-grid">
              <div className="metric">
                <span>X</span>
                <strong>
                  {Math.round(selectedShape.x).toLocaleString("fa-IR")}
                </strong>
              </div>
              <div className="metric">
                <span>Y</span>
                <strong>
                  {Math.round(selectedShape.y).toLocaleString("fa-IR")}
                </strong>
              </div>
              <div className="metric">
                <span>{selectedShape.type === "room" ? "عرض" : "طول"}</span>
                <strong>
                  {Math.round(selectedShape.width).toLocaleString("fa-IR")}
                </strong>
              </div>
              <div className="metric">
                <span>
                  {selectedShape.type === "room" ? "ارتفاع" : "زاویه"}
                </span>
                <strong>
                  {selectedShape.type === "room"
                    ? Math.round(selectedShape.height).toLocaleString("fa-IR")
                    : `${Math.round(selectedShape.rotation).toLocaleString("fa-IR")}°`}
                </strong>
              </div>
            </div>
          </section>

          {selectedShape.type === "room" && (
            <section className="inspector-block">
              <div className="inspector-block__title">
                <span>نام اتاق</span>
              </div>
              <input
                className="property-input"
                value={selectedShape.label}
                onChange={(event) =>
                  setFloorShapes((current) =>
                    current.map((shape) =>
                      shape.id === selectedShape.id
                        ? { ...shape, label: event.target.value }
                        : shape,
                    ),
                  )
                }
              />
            </section>
          )}

          {selectedShape.type === "wall" && (
            <section className="inspector-block">
              <div className="inspector-block__title">
                <span>ارتفاع دیوار در نمای سه‌بعدی</span>
              </div>
              <div className="wall-height-editor">
                <input
                  type="range"
                  min="30"
                  max="180"
                  step="5"
                  value={selectedShape.wallHeight ?? wallHeight3d}
                  onChange={(event) => {
                    const height = Number(event.target.value);
                    setFloorShapes((current) =>
                      current.map((shape) =>
                        shape.id === selectedShape.id
                          ? { ...shape, wallHeight: height }
                          : shape,
                      ),
                    );
                  }}
                />
                <strong>
                  {(selectedShape.wallHeight ?? wallHeight3d).toLocaleString(
                    "fa-IR",
                  )}
                </strong>
              </div>
            </section>
          )}

          <button
            type="button"
            className="inspector-delete"
            onClick={onRemoveShape}
          >
            حذف از پلان
          </button>
        </div>
      ) : selectedItem ? (
        <div className="inspector-content">
          <section className="inspector-card inspector-summary">
            <div className={`summary-icon summary-icon--${selectedItem.type}`}>
              {selectedItem.type === "camera" ? "◉" : "▦"}
            </div>
            <div>
              <span>{selectedItem.type === "camera" ? "دوربین" : "بخش"}</span>
              <strong>{selectedItem.entityName}</strong>
            </div>
          </section>

          <section className="inspector-block">
            <div className="inspector-block__title">
              <span>موقعیت و ابعاد</span>
            </div>
            <div className="metric-grid">
              <div className="metric">
                <span>X</span>
                <strong>
                  {Math.round(selectedItem.x).toLocaleString("fa-IR")}
                </strong>
              </div>
              <div className="metric">
                <span>Y</span>
                <strong>
                  {Math.round(selectedItem.y).toLocaleString("fa-IR")}
                </strong>
              </div>
              <div className="metric">
                <span>عرض</span>
                <strong>
                  {Math.round(selectedItem.width).toLocaleString("fa-IR")}
                </strong>
              </div>
              <div className="metric">
                <span>ارتفاع</span>
                <strong>
                  {Math.round(selectedItem.height).toLocaleString("fa-IR")}
                </strong>
              </div>
            </div>
          </section>

          {selectedItem.type === "camera" && (
            <section className="inspector-block">
              <div className="inspector-block__title">
                <span>میدان دید دوربین</span>
              </div>
              <div className="property-list">
                <div>
                  <span>زاویه چرخش</span>
                  <strong>
                    {Math.round(selectedItem.rotation).toLocaleString("fa-IR")}°
                  </strong>
                </div>
                <div>
                  <span>شعاع دید</span>
                  <strong>
                    {Math.round(selectedItem.fovRadius).toLocaleString("fa-IR")} px
                  </strong>
                </div>
                <div>
                  <span>زاویه دید</span>
                  <strong>
                    {Math.round(selectedItem.fovAngle).toLocaleString("fa-IR")}°
                  </strong>
                </div>
              </div>
            </section>
          )}

          {selectedItem.type === "camera" && selectedCamera && (
            <section className="inspector-block">
              <div className="inspector-block__title">
                <span>اندازه و نمایش دوربین</span>
              </div>

              <div className="camera-size-editor">
                <div className="camera-size-editor__top">
                  <span>اندازه آیکن</span>
                  <strong>
                    {Math.round(selectedItem.width).toLocaleString("fa-IR")} px
                  </strong>
                </div>

                <input
                  type="range"
                  min="18"
                  max="96"
                  step="1"
                  value={Math.round(selectedItem.width)}
                  onChange={(event) =>
                    onCameraSizeChange(Number(event.target.value))
                  }
                />

                <div className="camera-size-presets">
                  <button type="button" onClick={() => onCameraSizeChange(18)}>
                    خیلی کوچک
                  </button>
                  <button type="button" onClick={() => onCameraSizeChange(28)}>
                    کوچک
                  </button>
                  <button type="button" onClick={() => onCameraSizeChange(40)}>
                    عادی
                  </button>
                </div>
              </div>

              <button
                type="button"
                className="camera-live-button"
                onClick={() => onOpenLiveCamera(selectedCamera.id)}
              >
                <span
                  className="camera-live-button__pulse"
                  aria-hidden="true"
                />
                <span className="camera-live-button__copy">
                  <strong>نمایش زنده دوربین</strong>
                  <small>مشاهده تصویری که این دوربین در حال نمایش آن است</small>
                </span>
                <span className="camera-live-button__arrow" aria-hidden="true">
                  ›
                </span>
              </button>
            </section>
          )}

          <section className="inspector-block">
            <div className="inspector-block__title">
              <span>شناسه منبع</span>
            </div>
            <div className="entity-id">#{String(selectedItem.entityId)}</div>
          </section>

          <button
            type="button"
            className="inspector-delete"
            onClick={onRemoveItem}
          >
            حذف از نقشه
          </button>

          <p className="inspector-note">
            حذف از نقشه فقط چیدمان بصری را تغییر می‌دهد و منبع اصلی سیستم حذف
            نمی‌شود.
          </p>
        </div>
      ) : null}
    </aside>
  );
}
