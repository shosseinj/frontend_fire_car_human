import type { Dispatch, SetStateAction } from "react";
import ComboBox from "../../components/ui/ComboBox";
import type {
  Building,
  BuildingFloor,
  Camera,
  MapItem,
  Section,
} from "../types";

type ResourceTab = "section" | "camera";

type Props = {
  buildingOptions: Array<{ value: number; label: string }>;
  selectedBuildingId: number;
  onBuildingChange: (buildingId: number) => void;
  selectedBuilding: Building | null;
  floorSetupRequired: boolean;
  floors: BuildingFloor[];
  activeFloorId: string;
  onOpenFloor: (floorId: string) => void;
  onAddFloor: () => void;
  onDeleteFloor: (floorId: string) => void;

  resourceTab: ResourceTab;
  setResourceTab: Dispatch<SetStateAction<ResourceTab>>;
  resourceSearch: string;
  setResourceSearch: Dispatch<SetStateAction<string>>;
  sections: Section[];
  cameras: Camera[];
  visibleSections: Section[];
  visibleCameras: Camera[];
  mapItems: MapItem[];
  onAddItem: (type: "section" | "camera", entity: Section | Camera) => void;
};

export default function ResourceSidebar({
  buildingOptions,
  selectedBuildingId,
  onBuildingChange,
  selectedBuilding,
  floorSetupRequired,
  floors,
  activeFloorId,
  onOpenFloor,
  onAddFloor,
  onDeleteFloor,
  resourceTab,
  setResourceTab,
  resourceSearch,
  setResourceSearch,
  sections,
  cameras,
  visibleSections,
  visibleCameras,
  mapItems,
  onAddItem,
}: Props) {
  return (
    <aside className="resource-panel" aria-label="منابع نقشه">
      <div className="nav-pane-header">
        <div className="nav-pane-glyph" aria-hidden="true">
          ☰
        </div>
        <div>
          <span>Navigation pane</span>
          <strong>منابع پروژه</strong>
        </div>
      </div>

      <section className="panel-section building-section">
        <div className="panel-heading">
          <div>
            <span>محدوده کاری</span>
            <h2>ساختمان</h2>
          </div>
          <span className={`status-dot ${selectedBuildingId ? "is-active" : ""}`} />
        </div>

        <ComboBox
          options={buildingOptions}
          value={selectedBuildingId}
          onChange={onBuildingChange}
          placeholder="یک ساختمان انتخاب کنید"
          width="100%"
        />

        {selectedBuilding?.address && (
          <p className="building-address">{selectedBuilding.address}</p>
        )}

        {selectedBuildingId > 0 && !floorSetupRequired && (
          <div className="floor-manager">
            <div className="floor-manager__head">
              <div>
                <span>Floor stack</span>
                <strong>طبقات ساختمان</strong>
              </div>
              <button type="button" onClick={onAddFloor} title="افزودن طبقه">
                +
              </button>
            </div>

            <div className="floor-list">
              {floors
                .slice()
                .sort((a, b) => b.level - a.level)
                .map((floor) => (
                  <div
                    key={floor.id}
                    className={`floor-row ${
                      activeFloorId === floor.id ? "is-active" : ""
                    }`}
                  >
                    <button
                      type="button"
                      className="floor-row__main"
                      onClick={() => onOpenFloor(floor.id)}
                    >
                      <span className="floor-row__level">
                        {floor.level.toLocaleString("fa-IR")}
                      </span>
                      <span className="floor-row__copy">
                        <strong>{floor.name}</strong>
                        <small>ارتفاع {floor.height.toLocaleString("fa-IR")}</small>
                      </span>
                      <span className="floor-row__chevron">›</span>
                    </button>

                    <button
                      type="button"
                      className="floor-row__delete"
                      onClick={() => onDeleteFloor(floor.id)}
                      disabled={floors.length <= 1}
                      aria-label={`حذف ${floor.name}`}
                      title={
                        floors.length <= 1
                          ? "آخرین طبقه قابل حذف نیست"
                          : `حذف ${floor.name}`
                      }
                    >
                      ×
                    </button>
                  </div>
                ))}
            </div>
          </div>
        )}
      </section>

      <section className="panel-section resources-section">
        <div className="panel-heading">
          <div>
            <span>کتابخانه</span>
            <h2>منابع نقشه</h2>
          </div>
          <span className="resource-total">
            {(resourceTab === "section"
              ? sections.length
              : cameras.length
            ).toLocaleString("fa-IR")}
          </span>
        </div>

        <div className="resource-tabs" role="tablist" aria-label="نوع منبع">
          <button
            type="button"
            role="tab"
            aria-selected={resourceTab === "section"}
            className={resourceTab === "section" ? "is-active" : ""}
            onClick={() => setResourceTab("section")}
          >
            <span aria-hidden="true">▦</span>
            بخش‌ها
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={resourceTab === "camera"}
            className={resourceTab === "camera" ? "is-active" : ""}
            onClick={() => setResourceTab("camera")}
          >
            <span aria-hidden="true">◉</span>
            دوربین‌ها
          </button>
        </div>

        <label className="resource-search">
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            value={resourceSearch}
            onChange={(event) => setResourceSearch(event.target.value)}
            placeholder={
              resourceTab === "section"
                ? "جستجو در بخش‌ها..."
                : "جستجو در دوربین‌ها..."
            }
            disabled={!selectedBuildingId}
          />
        </label>

        <div className="resource-list">
          {!selectedBuildingId ? (
            <div className="library-empty">
              <span className="library-empty__icon">⌂</span>
              <strong>ابتدا ساختمان را انتخاب کنید</strong>
              <p>
                بعد از انتخاب ساختمان، بخش‌ها و دوربین‌ها در این قسمت نمایش داده
                می‌شوند.
              </p>
            </div>
          ) : resourceTab === "section" ? (
            visibleSections.length === 0 ? (
              <div className="library-empty library-empty--compact">
                <strong>بخشی پیدا نشد</strong>
                <p>موردی مطابق جستجوی شما وجود ندارد.</p>
              </div>
            ) : (
              visibleSections.map((section) => {
                const instances = mapItems.filter(
                  (item) =>
                    item.type === "section" && item.entityId === section.id,
                ).length;

                return (
                  <article
                    className={`resource-card ${
                      instances > 0 ? "is-on-map" : ""
                    }`}
                    key={section.id}
                  >
                    <div className="resource-card__icon resource-card__icon--section">
                      ▦
                    </div>
                    <div className="resource-card__copy">
                      <strong>{section.section_name}</strong>
                      <span>
                        {instances > 0
                          ? `${instances.toLocaleString("fa-IR")} مورد روی نقشه`
                          : "آماده افزودن به نقشه"}
                      </span>
                    </div>
                    <button
                      type="button"
                      className={`resource-add ${
                        instances > 0 ? "is-added" : ""
                      }`}
                      onClick={() => onAddItem("section", section)}
                      aria-label={
                        instances > 0
                          ? `${section.section_name} روی نقشه است`
                          : `افزودن ${section.section_name}`
                      }
                      title={
                        instances > 0
                          ? "این بخش روی نقشه قرار دارد"
                          : "افزودن به نقشه"
                      }
                    >
                      <span aria-hidden="true">{instances > 0 ? "✓" : "+"}</span>
                    </button>
                  </article>
                );
              })
            )
          ) : visibleCameras.length === 0 ? (
            <div className="library-empty library-empty--compact">
              <strong>دوربینی پیدا نشد</strong>
              <p>موردی مطابق جستجوی شما وجود ندارد.</p>
            </div>
          ) : (
            visibleCameras.map((camera) => {
              const instances = mapItems.filter(
                (item) => item.type === "camera" && item.entityId === camera.id,
              ).length;

              return (
                <article
                  className={`resource-card ${
                    instances > 0 ? "is-on-map" : ""
                  }`}
                  key={camera.id}
                >
                  <div className="resource-card__icon resource-card__icon--camera">
                    ◉
                  </div>
                  <div className="resource-card__copy">
                    <strong>{camera.camera_name}</strong>
                    <span>
                      {instances > 0
                        ? `${instances.toLocaleString("fa-IR")} مورد روی نقشه`
                        : "آماده افزودن به نقشه"}
                    </span>
                  </div>
                  <button
                    type="button"
                    className={`resource-add resource-add--camera ${
                      instances > 0 ? "is-added" : ""
                    }`}
                    onClick={() => onAddItem("camera", camera)}
                    aria-label={
                      instances > 0
                        ? `${camera.camera_name} روی نقشه است`
                        : `افزودن ${camera.camera_name}`
                    }
                    title={
                      instances > 0
                        ? "این دوربین روی نقشه قرار دارد"
                        : "افزودن به نقشه"
                    }
                  >
                    <span aria-hidden="true">{instances > 0 ? "✓" : "+"}</span>
                  </button>
                </article>
              );
            })
          )}
        </div>
      </section>

      <div className="panel-help">
        <span aria-hidden="true">?</span>
        <div>
          <strong>راهنمای سریع</strong>
          <p>
            درگ برای جابه‌جایی، گوشه برای تغییر اندازه و دستگیره زرد برای چرخش
            دوربین.
          </p>
        </div>
      </div>
    </aside>
  );
}
