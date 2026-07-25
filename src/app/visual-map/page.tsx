"use client";
import { useState, useEffect, useRef } from "react";
import Layout from "../components/layout/Layout";
import ComboBox from "../components/ui/ComboBox";
import { buildUrl, URLs } from "../config/urls";
import { authFetch } from "../providers/AuthProvider";
import { useTheme } from "../providers/ThemeProvider";
import { alertInfo, alertSuccess, confirmApp } from "../utils/alerts";
import { parseBuildingResponse, parseSectionResponse } from "../types/location";

// --- Types ---
type Building = {
  id: number;
  name: string;
  address: string | null;
};

type Section = {
  id: number;
  section_name: string;
  building_id: number;
};

type Camera = {
  id: string;
  camera_name: string;
};

type MapItemType = "section" | "camera";

type MapItem = {
  id: string;
  type: MapItemType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  fovRadius: number;
  fovAngle: number;
  entityId: number | string;
  entityName: string;
};

// --- Sub-components for Handles ---
const ResizeHandle = ({ onMouseDown }: { onMouseDown: (e: React.MouseEvent) => void }) => (
  <div
    onMouseDown={onMouseDown}
    style={{
      position: "absolute",
      bottom: "-6px",
      right: "-6px",
      width: "14px",
      height: "14px",
      backgroundColor: "var(--accent)",
      border: "2px solid #fff",
      borderRadius: "50%",
      cursor: "nwse-resize",
      zIndex: 20,
      boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
    }}
  />
);

const RotateHandle = ({ rotation, radius, width, height, onMouseDown }: { rotation: number; radius: number; width: number; height: number; onMouseDown: (e: React.MouseEvent) => void }) => {
  const rad = (rotation * Math.PI) / 180;
  const x = width / 2 + Math.cos(rad) * (radius + 20) - 7;
  const y = height / 2 + Math.sin(rad) * (radius + 20) - 7;
  return (
    <div
      onMouseDown={onMouseDown}
      style={{
        position: "absolute",
        left: `${x}px`,
        top: `${y}px`,
        width: "14px",
        height: "14px",
        backgroundColor: "#f59e0b",
        border: "2px solid #fff",
        borderRadius: "50%",
        cursor: "grab",
        zIndex: 20,
        boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
      }}
    />
  );
};

export default function VisualMapPage() {
  const { theme } = useTheme();
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [selectedBuildingId, setSelectedBuildingId] = useState<number>(0);
  const [sections, setSections] = useState<Section[]>([]);
  const [cameras, setCameras] = useState<Camera[]>([]);
  const [mapItems, setMapItems] = useState<MapItem[]>([]);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  // Interaction state
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [isRotating, setIsRotating] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [itemStart, setItemStart] = useState<MapItem | null>(null);

  const mapRef = useRef<HTMLDivElement>(null);

  // 1. Fetch buildings on mount
  useEffect(() => {
    const fetchBuildings = async () => {
      try {
        const response = await authFetch(buildUrl(`${URLs.fastapi.buildings}/`, { skip: 0, limit: 100 }));
        if (response.ok) {
          const data = await response.json();
          setBuildings(
            Array.isArray(data)
              ? data.flatMap((item) => {
                  const building = parseBuildingResponse(item);
                  return building
                    ? [{ id: building.id, name: building.name, address: building.address }]
                    : [];
                })
              : [],
          );
        }
      } catch (error) {
        console.error("Error fetching buildings:", error);
      }
    };
    fetchBuildings();
  }, []);

  // 2. Fetch sections, cameras, AND load cached layout when building is selected
  useEffect(() => {
    if (!selectedBuildingId) {
      setSections([]);
      setMapItems([]);
      return;
    }

    // Load from LocalStorage
    const storageKey = `visual_map_building_${selectedBuildingId}`;
    const savedLayout = localStorage.getItem(storageKey);
    if (savedLayout) {
      try {
        setMapItems(JSON.parse(savedLayout));
      } catch (e) {
        console.error("Failed to parse saved layout from localStorage", e);
        setMapItems([]);
      }
    } else {
      setMapItems([]);
    }

    const fetchData = async () => {
      try {
        const secRes = await authFetch(buildUrl(`${URLs.fastapi.sections}/`, { building_id: selectedBuildingId, skip: 0, limit: 100 }));
        if (secRes.ok) {
          const secData = await secRes.json();
          setSections(
            Array.isArray(secData)
              ? secData.flatMap((item) => {
                  const section = parseSectionResponse(item);
                  if (!section || section.building_id === null) return [];
                  return [{
                    id: section.id,
                    section_name: section.name,
                    building_id: section.building_id,
                  }];
                })
              : [],
          );
        }

        const camRes = await authFetch(URLs.fastapi.cameras);
        if (camRes.ok) {
          const camData = await camRes.json();
          setCameras(
            Array.isArray(camData)
              ? camData.flatMap((item) => {
                  if (!item || typeof item !== "object") return [];
                  const record = item as Record<string, unknown>;
                  const id = String(record.camera_id ?? "").trim();
                  if (!id) return [];
                  return [{ id, camera_name: String(record.name ?? id) }];
                })
              : [],
          );
        }
      } catch (error) {
        console.error("Error fetching data:", error);
      }
    };
    fetchData();
  }, [selectedBuildingId]);

  // 3. Mouse Interaction Handlers
  const handleMouseDown = (e: React.MouseEvent, item: MapItem, action: "drag" | "resize" | "rotate") => {
    e.stopPropagation();
    e.preventDefault();
    setSelectedItemId(item.id);
    setIsDragging(action === "drag");
    setIsResizing(action === "resize");
    setIsRotating(action === "rotate");
    setDragStart({ x: e.clientX, y: e.clientY });
    setItemStart({ ...item });
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!selectedItemId || (!isDragging && !isResizing && !isRotating)) return;

      const item = mapItems.find((i) => i.id === selectedItemId);
      if (!item || !itemStart) return;

      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;

      setMapItems((prev) =>
        prev.map((i) => {
          if (i.id !== selectedItemId) return i;

          if (isDragging) {
            return { ...i, x: itemStart.x + dx, y: itemStart.y + dy };
          }
          if (isResizing) {
            const newWidth = Math.max(40, itemStart.width + dx);
            const newHeight = Math.max(40, itemStart.height + dy);
            const updates: Partial<MapItem> = { width: newWidth, height: newHeight };
            if (i.type === "camera") {
              updates.fovRadius = Math.max(60, newWidth * 2.5);
            }
            return { ...i, ...updates };
          }
          if (isRotating) {
            const rect = mapRef.current?.getBoundingClientRect();
            if (!rect) return i;

            const centerX = itemStart.x + itemStart.width / 2;
            const centerY = itemStart.y + itemStart.height / 2;
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;

            const angleRad = Math.atan2(mouseY - centerY, mouseX - centerX);
            const angleDeg = angleRad * (180 / Math.PI);
            return { ...i, rotation: angleDeg };
          }
          return i;
        }),
      );
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setIsResizing(false);
      setIsRotating(false);
      setItemStart(null);
    };

    if (isDragging || isResizing || isRotating) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
    }

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDragging, isResizing, isRotating, selectedItemId, dragStart, itemStart, mapItems]);

  // 4. Keyboard support (Delete key)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.key === "Delete" || e.key === "Backspace") && selectedItemId) {
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
        setMapItems((prev) => prev.filter((i) => i.id !== selectedItemId));
        setSelectedItemId(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedItemId]);

  // 5. Actions
  const addItem = (type: "section" | "camera", entity: Section | Camera) => {
    const newItem: MapItem = {
      id: Math.random().toString(36).substr(2, 9),
      type,
      x: 100 + mapItems.length * 30,
      y: 100 + mapItems.length * 30,
      width: type === "section" ? 160 : 40,
      height: type === "section" ? 100 : 40,
      rotation: 0,
      fovRadius: 150,
      fovAngle: 60,
      entityId: entity.id,
      entityName: type === "section" ? (entity as Section).section_name : (entity as Camera).camera_name,
    };
    setMapItems([...mapItems, newItem]);
    setSelectedItemId(newItem.id);
  };

  const clearMap = async () => {
    const confirmed = await confirmApp("آیا از پاک کردن تمام آیتم‌های نقشه اطمینان دارید؟");
    if (confirmed) {
      setMapItems([]);
      setSelectedItemId(null);
      // Also clear from localStorage so it stays cleared on reload
      if (selectedBuildingId) {
        localStorage.removeItem(`visual_map_building_${selectedBuildingId}`);
      }
    }
  };

  const handleSave = () => {
    if (!selectedBuildingId) {
      void alertInfo("لطفاً ابتدا یک ساختمان انتخاب کنید");
      return;
    }

    const storageKey = `visual_map_building_${selectedBuildingId}`;
    localStorage.setItem(storageKey, JSON.stringify(mapItems));

    void alertSuccess(`طرح نقشه ساختمان با موفقیت در حافظه محلی (LocalStorage) ذخیره شد!

کلید ذخیره‌سازی: ${storageKey}`);
  };

  const buildingOptions = [{ value: 0, label: "انتخاب ساختمان..." }, ...buildings.map((b) => ({ value: b.id, label: `🏢 ${b.name}` }))];

  const mapContainerStyle: React.CSSProperties = {
    flex: 1,
    backgroundColor: theme === "dark" ? "#0f172a" : "#f8fafc",
    backgroundImage:
      theme === "dark"
        ? "linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)"
        : "linear-gradient(rgba(0,0,0,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.05) 1px, transparent 1px)",
    backgroundSize: "20px 20px",
    position: "relative",
    overflow: "hidden",
    borderRadius: "12px",
    border: theme === "dark" ? "1px solid rgba(255,255,255,0.1)" : "1px solid rgba(0,0,0,0.1)",
    cursor: isDragging ? "grabbing" : "default",
  };

  return (
    <Layout title="🗺️ نقشه بصری ساختمان" subtitle="طراحی چیدمان بخش‌ها و دوربین‌ها روی نقشه (ذخیره محلی)" showHeader={true} showFooter={true}>
      <div style={{ display: "flex", height: "calc(100vh - 100px)", gap: "0" }}>
        {/* --- Sidebar --- */}
        <div
          style={{
            width: "320px",
            backgroundColor: theme === "dark" ? "rgba(30, 41, 59, 0.95)" : "rgba(255, 255, 255, 0.95)",
            backdropFilter: "blur(12px)",
            borderRight: theme === "dark" ? "1px solid rgba(255,255,255,0.1)" : "1px solid rgba(0,0,0,0.1)",
            display: "flex",
            flexDirection: "column",
            padding: "20px",
            gap: "20px",
            overflowY: "auto",
            zIndex: 10,
          }}
        >
          <div>
            <h3 style={{ margin: "0 0 12px 0", fontSize: "1rem", color: "var(--accent)" }}>🏢 انتخاب ساختمان</h3>
            <ComboBox
              options={buildingOptions}
              value={selectedBuildingId}
              onChange={(val) => {
                setSelectedBuildingId(val);
              }}
              placeholder="یک ساختمان انتخاب کنید"
              width="100%"
            />
          </div>

          {selectedBuildingId > 0 && (
            <>
              <div style={{ borderTop: theme === "dark" ? "1px solid rgba(255,255,255,0.1)" : "1px solid rgba(0,0,0,0.1)", paddingTop: "20px" }}>
                <h4 style={{ margin: "0 0 12px 0", fontSize: "0.9rem", color: theme === "dark" ? "#cbd5e1" : "#475569" }}>🚪 بخش‌ها (اتاق‌ها)</h4>
                {sections.length === 0 ? (
                  <p style={{ fontSize: "0.75rem", color: "#94a3b8" }}>بخشی برای این ساختمان یافت نشد.</p>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    {sections.map((sec) => (
                      <div
                        key={sec.id}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          padding: "10px 12px",
                          backgroundColor: theme === "dark" ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.03)",
                          borderRadius: "8px",
                          border: "1px solid rgba(var(--accent-rgb), 0.2)",
                        }}
                      >
                        <span style={{ fontSize: "0.8125rem", color: theme === "dark" ? "#e2e8f0" : "#334155" }}>{sec.section_name}</span>
                        <button
                          onClick={() => addItem("section", sec)}
                          style={{
                            padding: "4px 10px",
                            backgroundColor: "var(--accent)",
                            color: "white",
                            border: "none",
                            borderRadius: "6px",
                            cursor: "pointer",
                            fontSize: "0.6875rem",
                            fontWeight: "bold",
                          }}
                        >
                          + افزودن
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ borderTop: theme === "dark" ? "1px solid rgba(255,255,255,0.1)" : "1px solid rgba(0,0,0,0.1)", paddingTop: "20px" }}>
                <h4 style={{ margin: "0 0 12px 0", fontSize: "0.9rem", color: theme === "dark" ? "#cbd5e1" : "#475569" }}>📷 دوربین‌ها</h4>
                {cameras.length === 0 ? (
                  <p style={{ fontSize: "0.75rem", color: "#94a3b8" }}>دوربین فعالی یافت نشد.</p>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    {cameras.map((cam) => (
                      <div
                        key={cam.id}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          padding: "10px 12px",
                          backgroundColor: theme === "dark" ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.03)",
                          borderRadius: "8px",
                          border: "1px solid rgba(239, 68, 68, 0.2)",
                        }}
                      >
                        <span style={{ fontSize: "0.8125rem", color: theme === "dark" ? "#e2e8f0" : "#334155" }}>{cam.camera_name}</span>
                        <button
                          onClick={() => addItem("camera", cam)}
                          style={{
                            padding: "4px 10px",
                            backgroundColor: "#ef4444",
                            color: "white",
                            border: "none",
                            borderRadius: "6px",
                            cursor: "pointer",
                            fontSize: "0.6875rem",
                            fontWeight: "bold",
                          }}
                        >
                          + افزودن
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* --- Main Map Area --- */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", padding: "20px", gap: "16px" }}>
          {/* Toolbar */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", gap: "10px" }}>
              <button
                onClick={handleSave}
                disabled={mapItems.length === 0}
                style={{
                  padding: "10px 20px",
                  background: mapItems.length === 0 ? "#94a3b8" : "linear-gradient(135deg, #10b981, #059669)",
                  color: "white",
                  border: "none",
                  borderRadius: "8px",
                  cursor: mapItems.length === 0 ? "not-allowed" : "pointer",
                  fontWeight: "600",
                  fontSize: "0.875rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                💾 ذخیره طرح نقشه (Local)
              </button>
              <button
                onClick={clearMap}
                disabled={mapItems.length === 0}
                style={{
                  padding: "10px 20px",
                  background: mapItems.length === 0 ? "rgba(239, 68, 68, 0.05)" : "rgba(239, 68, 68, 0.1)",
                  color: mapItems.length === 0 ? "#94a3b8" : "#ef4444",
                  border: `1px solid ${mapItems.length === 0 ? "rgba(148, 163, 184, 0.2)" : "rgba(239, 68, 68, 0.3)"}`,
                  borderRadius: "8px",
                  cursor: mapItems.length === 0 ? "not-allowed" : "pointer",
                  fontWeight: "600",
                  fontSize: "0.875rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                🗑️ پاک کردن نقشه
              </button>
            </div>
            <div style={{ fontSize: "0.8125rem", color: theme === "dark" ? "#94a3b8" : "#64748b" }}>
              {mapItems.length} آیتم در نقشه | <span style={{ color: "#f59e0b" }}>راهنما:</span> درگ برای جابجایی، گوشه برای تغییر سایز، دایره زرد برای چرخش دوربین
            </div>
          </div>

          {/* Canvas */}
          <div
            ref={mapRef}
            style={mapContainerStyle}
            onMouseDown={(e) => {
              if (e.target === mapRef.current) {
                setSelectedItemId(null);
              }
            }}
          >
            {mapItems.map((item) => {
              const isSelected = selectedItemId === item.id;

              if (item.type === "section") {
                return (
                  <div
                    key={item.id}
                    onMouseDown={(e) => handleMouseDown(e, item, "drag")}
                    style={{
                      position: "absolute",
                      left: item.x,
                      top: item.y,
                      width: item.width,
                      height: item.height,
                      border: isSelected ? "2px solid var(--accent)" : "2px solid rgba(var(--accent-rgb), 0.5)",
                      backgroundColor: isSelected ? "rgba(var(--accent-rgb), 0.3)" : "rgba(var(--accent-rgb), 0.1)",
                      borderRadius: "8px",
                      cursor: "move",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      color: theme === "dark" ? "#fff" : "#1e293b",
                      fontWeight: "bold",
                      userSelect: "none",
                      zIndex: isSelected ? 15 : 2,
                      boxShadow: isSelected ? "0 8px 16px rgba(var(--accent-rgb), 0.3)" : "none",
                      transition: "box-shadow 0.2s, background-color 0.2s",
                    }}
                  >
                    <span style={{ fontSize: "1rem", marginBottom: "4px" }}>🚪</span>
                    <span style={{ fontSize: "0.75rem", textAlign: "center", padding: "0 4px", wordBreak: "break-word" }}>{item.entityName}</span>
                    {isSelected && <ResizeHandle onMouseDown={(e) => handleMouseDown(e, item, "resize")} />}
                  </div>
                );
              }

              if (item.type === "camera") {
                return (
                  <div
                    key={item.id}
                    onMouseDown={(e) => handleMouseDown(e, item, "drag")}
                    style={{
                      position: "absolute",
                      left: item.x,
                      top: item.y,
                      width: item.width,
                      height: item.height,
                      cursor: "move",
                      userSelect: "none",
                      zIndex: isSelected ? 15 : 2,
                    }}
                  >
                    {/* Field of View (Sight) */}
                    <div
                      style={{
                        position: "absolute",
                        top: "50%",
                        left: "50%",
                        width: item.fovRadius * 2,
                        height: item.fovRadius * 2,
                        background: `conic-gradient(from ${item.rotation - item.fovAngle / 2 + 90}deg, rgba(239, 68, 68, 0.35) 0deg, rgba(239, 68, 68, 0.35) ${item.fovAngle}deg, transparent ${item.fovAngle}deg)`,
                        borderRadius: "50%",
                        transform: "translate(-50%, -50%)",
                        pointerEvents: "none",
                        zIndex: 1,
                      }}
                    />

                    {/* Camera Icon Body */}
                    <div
                      style={{
                        position: "absolute",
                        top: "50%",
                        left: "50%",
                        transform: "translate(-50%, -50%)",
                        width: item.width,
                        height: item.height,
                        backgroundColor: isSelected ? "#f59e0b" : "#ef4444",
                        borderRadius: "50%",
                        border: "3px solid #fff",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "1rem",
                        color: "#fff",
                        zIndex: 2,
                        boxShadow: "0 4px 8px rgba(0,0,0,0.3)",
                        transition: "background-color 0.2s",
                      }}
                    >
                      📷
                    </div>

                    {/* Handles */}
                    {isSelected && <ResizeHandle onMouseDown={(e) => handleMouseDown(e, item, "resize")} />}
                    {isSelected && <RotateHandle rotation={item.rotation} radius={item.fovRadius} width={item.width} height={item.height} onMouseDown={(e) => handleMouseDown(e, item, "rotate")} />}
                  </div>
                );
              }
              return null;
            })}
          </div>
        </div>
      </div>
    </Layout>
  );
}
