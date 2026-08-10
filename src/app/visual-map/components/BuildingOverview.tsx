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
};

export default function BuildingOverview({
  building,
  floors,
  mapItems,
  floorShapes,
  onAddFloor,
  onOpenFloor,
  onDeleteFloor,
}: Props) {
  return (
    <div className="building-overview">
      <header className="building-overview__header">
        <div>
          <span>نمای کلی ساختمان</span>
          <h2>{building.name}</h2>
          <p>
            {floors.length.toLocaleString("fa-IR")} طبقه تعریف شده است. برای
            طراحی، یک طبقه را انتخاب کنید.
          </p>
        </div>
        <button type="button" onClick={onAddFloor}>
          + افزودن طبقه
        </button>
      </header>

      <div className="building-overview__body">
        <section className="building-stack-card">
          <div className="building-stack-card__title">
            <span>Building overview</span>
            <strong>ساختار کلی ساختمان</strong>
          </div>

          <div className="clean-building-stack">
            {floors
              .slice()
              .sort((a, b) => b.level - a.level)
              .map((floor, index) => (
                <button
                  type="button"
                  key={floor.id}
                  className="clean-building-floor"
                  style={{
                    transform: `translateY(${index * 3}px) translateX(${index * -2}px)`,
                    zIndex: floors.length - index,
                  }}
                  onClick={() => onOpenFloor(floor.id)}
                >
                  <span>{floor.level.toLocaleString("fa-IR")}</span>
                  <strong>{floor.name}</strong>
                </button>
              ))}
          </div>

          <div className="building-stack-card__hint">
            روی هر طبقه کلیک کنید تا فقط همان طبقه باز شود.
          </div>
        </section>

        <section className="floor-overview-list">
          {floors
            .slice()
            .sort((a, b) => a.level - b.level)
            .map((floor) => {
              const floorItems = mapItems.filter(
                (item) => (item.floorId ?? DEFAULT_FLOOR_ID) === floor.id,
              );
              const floorSpatial = floorShapes.filter(
                (shape) => (shape.floorId ?? DEFAULT_FLOOR_ID) === floor.id,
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
                <article className="floor-overview-card" key={floor.id}>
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
