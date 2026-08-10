"use client";

import { useRef, useState } from "react";
import type { Building, BuildingFloor, FloorShape, MapItem } from "../types";
import { DEFAULT_FLOOR_ID } from "../types";

type Props = {
  building: Building;
  floors: BuildingFloor[];
  mapItems: MapItem[];
  floorShapes: FloorShape[];
  onAddFloor: () => void;
  onOpenFloor: (floorId: string) => void;
  onDeleteFloor: (floorId: string) => void;
  onDeleteFloors: (floorIds: string[]) => void;
};

type FloorBounds = {
  minX: number;
  minY: number;
  width: number;
  height: number;
};

const getFloorData = (
  floorId: string,
  mapItems: MapItem[],
  floorShapes: FloorShape[],
) => ({
  items: mapItems.filter(
    (item) => (item.floorId ?? DEFAULT_FLOOR_ID) === floorId,
  ),
  shapes: floorShapes.filter(
    (shape) => (shape.floorId ?? DEFAULT_FLOOR_ID) === floorId,
  ),
});

const getFloorBounds = (items: MapItem[], shapes: FloorShape[]): FloorBounds => {
  const boxes = [
    ...items.map((item) => ({
      left: item.x,
      top: item.y,
      right: item.x + Math.max(30, item.width),
      bottom: item.y + Math.max(30, item.height),
    })),
    ...shapes.map((shape) => ({
      left: shape.x,
      top: shape.y,
      right: shape.x + Math.max(30, shape.width),
      bottom: shape.y + Math.max(30, shape.height),
    })),
  ];

  if (boxes.length === 0) {
    return { minX: 0, minY: 0, width: 1000, height: 650 };
  }

  const minX = Math.min(...boxes.map((box) => box.left)) - 50;
  const minY = Math.min(...boxes.map((box) => box.top)) - 50;
  const maxX = Math.max(...boxes.map((box) => box.right)) + 50;
  const maxY = Math.max(...boxes.map((box) => box.bottom)) + 50;

  return {
    minX,
    minY,
    width: Math.max(260, maxX - minX),
    height: Math.max(180, maxY - minY),
  };
};

const toPercent = (value: number, origin: number, length: number) =>
  `${((value - origin) / length) * 100}%`;

function FloorPlanPreview({
  floor,
  mapItems,
  floorShapes,
  compact = false,
  onOpen,
}: {
  floor: BuildingFloor;
  mapItems: MapItem[];
  floorShapes: FloorShape[];
  compact?: boolean;
  onOpen?: () => void;
}) {
  const { items, shapes } = getFloorData(floor.id, mapItems, floorShapes);
  const bounds = getFloorBounds(items, shapes);

  return (
    <div
      className={`overview-floor-plan ${compact ? "is-compact" : ""}`}
      onDoubleClick={onOpen}
    >
      <div className="overview-floor-plan__grid" />

      {shapes
        .filter((shape) => shape.type === "room")
        .map((room) => (
          <span
            key={room.id}
            className="overview-plan-room"
            title={room.label}
            style={{
              left: toPercent(room.x, bounds.minX, bounds.width),
              top: toPercent(room.y, bounds.minY, bounds.height),
              width: `${(room.width / bounds.width) * 100}%`,
              height: `${(room.height / bounds.height) * 100}%`,
            }}
          >
            {!compact && <small>{room.label}</small>}
          </span>
        ))}

      {shapes
        .filter((shape) => shape.type === "wall")
        .map((wall) => (
          <span
            key={wall.id}
            className="overview-plan-wall"
            style={{
              left: toPercent(wall.x, bounds.minX, bounds.width),
              top: toPercent(wall.y, bounds.minY, bounds.height),
              width: `${Math.max(2, (wall.width / bounds.width) * 100)}%`,
              transform: `rotate(${wall.rotation}deg)`,
            }}
          />
        ))}

      {items
        .filter((item) => item.type === "section")
        .map((item) => (
          <span
            key={item.id}
            className="overview-plan-section"
            title={item.entityName}
            style={{
              left: toPercent(item.x, bounds.minX, bounds.width),
              top: toPercent(item.y, bounds.minY, bounds.height),
              width: `${Math.max(5, (item.width / bounds.width) * 100)}%`,
              height: `${Math.max(5, (item.height / bounds.height) * 100)}%`,
            }}
          >
            {!compact && <small>{item.entityName}</small>}
          </span>
        ))}

      {items
        .filter((item) => item.type === "camera")
        .map((item) => (
          <span
            key={item.id}
            className="overview-plan-camera"
            title={item.entityName}
            style={{
              left: toPercent(item.x, bounds.minX, bounds.width),
              top: toPercent(item.y, bounds.minY, bounds.height),
              transform: `translate(-50%, -50%) rotate(${item.rotation}deg)`,
            }}
          >
            <i />
          </span>
        ))}

      {items.length === 0 && shapes.length === 0 && (
        <span className="overview-floor-plan__empty">پلان این طبقه هنوز طراحی نشده</span>
      )}
    </div>
  );
}

export default function BuildingOverview({
  building,
  floors,
  mapItems,
  floorShapes,
  onAddFloor,
  onOpenFloor,
  onDeleteFloor,
  onDeleteFloors,
}: Props) {
  const [overviewView, setOverviewView] = useState<"2d" | "3d">("2d");
  const [selectedFloorIds, setSelectedFloorIds] = useState<string[]>([]);
  const [overviewOrbitX, setOverviewOrbitX] = useState(61);
  const [overviewOrbitZ, setOverviewOrbitZ] = useState(-34);
  const [overviewScale, setOverviewScale] = useState(0.9);
  const [isOverviewOrbiting, setIsOverviewOrbiting] = useState(false);
  const orbitStartRef = useRef({ x: 0, y: 0, orbitX: 61, orbitZ: -34 });
  const orbitMovedRef = useRef(false);

  const sortedFloors = floors.slice().sort((a, b) => a.level - b.level);
  const overviewFloorGap = Math.max(18, Math.min(58, 300 / Math.max(1, floors.length - 1)));

  const toggleFloorSelection = (floorId: string) => {
    setSelectedFloorIds((current) =>
      current.includes(floorId)
        ? current.filter((id) => id !== floorId)
        : [...current, floorId],
    );
  };

  const toggleSelectAll = () => {
    setSelectedFloorIds((current) =>
      current.length === floors.length ? [] : floors.map((floor) => floor.id),
    );
  };

  const resetOverview3d = () => {
    setOverviewOrbitX(61);
    setOverviewOrbitZ(-34);
    setOverviewScale(0.9);
  };

  return (
    <div className="building-overview">
      <header className="building-overview__header">
        <div>
          <span>نمای کلی ساختمان</span>
          <h2>{building.name}</h2>
          <p>
            {floors.length.toLocaleString("fa-IR")} طبقه تعریف شده است. نمای
            کلی را به‌صورت دو‌بعدی یا سه‌بعدی بررسی کنید و برای طراحی روی طبقه
            موردنظر وارد شوید.
          </p>
        </div>

        <div className="building-overview__header-actions">
          <div className="overview-view-switch" role="tablist" aria-label="نوع نمای کلی">
            <button
              type="button"
              className={overviewView === "2d" ? "is-active" : ""}
              onClick={() => setOverviewView("2d")}
            >
              2D
            </button>
            <button
              type="button"
              className={overviewView === "3d" ? "is-active" : ""}
              onClick={() => setOverviewView("3d")}
            >
              3D
            </button>
          </div>
          <button type="button" className="overview-add-floor" onClick={onAddFloor}>
            + افزودن طبقه
          </button>
        </div>
      </header>

      <div className="building-overview__body">
        <section className="building-stack-card">
          <div className="building-stack-card__title">
            <span>{overviewView === "2d" ? "2D overview" : "3D overview"}</span>
            <strong>
              {overviewView === "2d"
                ? "پلان کلی تمام طبقات"
                : "مدل سه‌بعدی کل ساختمان"}
            </strong>
          </div>

          {overviewView === "2d" ? (
            <div className="building-overview-2d-grid">
              {sortedFloors.map((floor) => (
                <button
                  type="button"
                  className="overview-floor-2d-card"
                  key={floor.id}
                  onClick={() => onOpenFloor(floor.id)}
                >
                  <div className="overview-floor-2d-card__head">
                    <span>{floor.level.toLocaleString("fa-IR")}</span>
                    <strong>{floor.name}</strong>
                  </div>
                  <FloorPlanPreview
                    floor={floor}
                    mapItems={mapItems}
                    floorShapes={floorShapes}
                    compact
                  />
                </button>
              ))}
            </div>
          ) : (
            <div
              className={`building-overview-3d-scene ${isOverviewOrbiting ? "is-orbiting" : ""}`}
              onPointerDown={(event) => {
                const target = event.target as HTMLElement;
                if (
                  target.closest(".overview-3d-controls") ||
                  target.closest(".overview-building-3d-floor")
                ) {
                  return;
                }
                setIsOverviewOrbiting(true);
                orbitMovedRef.current = false;
                orbitStartRef.current = {
                  x: event.clientX,
                  y: event.clientY,
                  orbitX: overviewOrbitX,
                  orbitZ: overviewOrbitZ,
                };
                event.currentTarget.setPointerCapture(event.pointerId);
              }}
              onPointerMove={(event) => {
                if (!isOverviewOrbiting) return;
                const dx = event.clientX - orbitStartRef.current.x;
                const dy = event.clientY - orbitStartRef.current.y;
                if (Math.abs(dx) > 3 || Math.abs(dy) > 3) orbitMovedRef.current = true;
                setOverviewOrbitZ(orbitStartRef.current.orbitZ + dx * 0.3);
                setOverviewOrbitX(
                  Math.max(24, Math.min(82, orbitStartRef.current.orbitX - dy * 0.22)),
                );
              }}
              onPointerUp={(event) => {
                setIsOverviewOrbiting(false);
                if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                  event.currentTarget.releasePointerCapture(event.pointerId);
                }
              }}
              onPointerCancel={() => setIsOverviewOrbiting(false)}
              onWheel={(event) => {
                event.preventDefault();
                setOverviewScale((value) =>
                  Math.max(0.45, Math.min(1.45, value + (event.deltaY > 0 ? -0.06 : 0.06))),
                );
              }}
            >
              <div
                className="overview-building-3d-world"
                style={{
                  transform: `translate(-50%, -50%) rotateX(${overviewOrbitX}deg) rotateZ(${overviewOrbitZ}deg) scale(${overviewScale})`,
                }}
              >
                {sortedFloors.map((floor, index) => (
                  <button
                    type="button"
                    key={floor.id}
                    className="overview-building-3d-floor"
                    style={{
                      transform: `translateZ(${index * overviewFloorGap}px)`,
                      zIndex: index + 1,
                    }}
                    onPointerDown={(event) => {
                      event.stopPropagation();
                    }}
                    onClick={(event) => {
                      event.stopPropagation();
                      onOpenFloor(floor.id);
                    }}
                    aria-label={`ورود به ${floor.name}`}
                    title={`ورود به ${floor.name} و مشاهده جزئیات`}
                  >
                    <FloorPlanPreview
                      floor={floor}
                      mapItems={mapItems}
                      floorShapes={floorShapes}
                      compact
                    />
                    <span className="overview-building-3d-floor__label">
                      {floor.name}
                    </span>
                    <span className="overview-building-3d-floor__enter" aria-hidden="true">
                      ورود به طبقه
                      <b>↗</b>
                    </span>
                  </button>
                ))}
              </div>

              <div
                className="overview-3d-controls"
                onPointerDown={(event) => event.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => setOverviewScale((value) => Math.max(0.45, value - 0.1))}
                  title="کوچک‌نمایی"
                >
                  −
                </button>
                <span>{Math.round(overviewScale * 100).toLocaleString("fa-IR")}٪</span>
                <button
                  type="button"
                  onClick={() => setOverviewScale((value) => Math.min(1.45, value + 0.1))}
                  title="بزرگ‌نمایی"
                >
                  +
                </button>
                <button type="button" className="is-reset" onClick={resetOverview3d}>
                  بازنشانی نما
                </button>
              </div>

              <div className="overview-building-3d-caption">
                <strong>{building.name}</strong>
                <span>Drag برای چرخش • Wheel برای زوم • کلیک روی طبقه برای ورود</span>
              </div>
            </div>
          )}

          <div className="building-stack-card__hint">
            نمای کلی فقط برای مشاهده است؛ ویرایش دقیق داخل هر طبقه انجام می‌شود.
          </div>
        </section>

        <section className="floor-overview-list">
          <div className="floor-bulk-actions">
            <label className="floor-bulk-select-all">
              <input
                type="checkbox"
                checked={floors.length > 0 && selectedFloorIds.length === floors.length}
                onChange={toggleSelectAll}
              />
              <span>انتخاب همه</span>
            </label>

            <span className="floor-bulk-count">
              {selectedFloorIds.length.toLocaleString("fa-IR")} طبقه انتخاب شده
            </span>

            <button
              type="button"
              className="floor-bulk-delete"
              disabled={
                selectedFloorIds.length === 0 ||
                selectedFloorIds.length >= floors.length
              }
              onClick={() => {
                onDeleteFloors(selectedFloorIds);
                setSelectedFloorIds([]);
              }}
              title={
                selectedFloorIds.length >= floors.length
                  ? "حداقل یک طبقه باید باقی بماند"
                  : "حذف طبقات انتخاب‌شده"
              }
            >
              حذف طبقات انتخاب‌شده
            </button>
          </div>

          {sortedFloors.map((floor) => {
            const { items: floorItems, shapes: floorSpatial } = getFloorData(
              floor.id,
              mapItems,
              floorShapes,
            );
            const cameras = floorItems.filter(
              (item) => item.type === "camera",
            ).length;
            const sections = floorItems.filter(
              (item) => item.type === "section",
            ).length;
            const rooms = floorSpatial.filter(
              (shape) => shape.type === "room",
            ).length;

            return (
              <article
                className={`floor-overview-card ${selectedFloorIds.includes(floor.id) ? "is-selected" : ""}`}
                key={floor.id}
              >
                <label
                  className="floor-overview-card__select"
                  title={`انتخاب ${floor.name}`}
                >
                  <input
                    type="checkbox"
                    checked={selectedFloorIds.includes(floor.id)}
                    onChange={() => toggleFloorSelection(floor.id)}
                  />
                </label>
                <div className="floor-overview-card__level">
                  {floor.level.toLocaleString("fa-IR")}
                </div>
                <div className="floor-overview-card__copy">
                  <span>طبقه</span>
                  <strong>{floor.name}</strong>
                  <small>
                    {rooms.toLocaleString("fa-IR")} اتاق •{" "}
                    {sections.toLocaleString("fa-IR")} بخش •{" "}
                    {cameras.toLocaleString("fa-IR")} دوربین
                  </small>
                </div>
                <div className="floor-overview-card__actions">
                  <button type="button" onClick={() => onOpenFloor(floor.id)}>
                    باز کردن طبقه
                  </button>
                  <button
                    type="button"
                    className="is-delete"
                    onClick={() => onDeleteFloor(floor.id)}
                    disabled={floors.length <= 1}
                    title={
                      floors.length <= 1
                        ? "آخرین طبقه قابل حذف نیست"
                        : `حذف ${floor.name}`
                    }
                  >
                    حذف
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      </div>
    </div>
  );
}
