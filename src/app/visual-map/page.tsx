"use client";
import { useState, useEffect, useRef } from "react";
import type React from "react";
import Layout from "../components/layout/Layout";
import { buildUrl, URLs } from "../config/urls";
import { authFetch } from "../providers/AuthProvider";
import { useTheme } from "../providers/ThemeProvider";
import { alertInfo, alertSuccess, confirmApp } from "../utils/alerts";
import { parseBuildingResponse, parseSectionResponse } from "../types/location";
import { fetchCameraRecords } from "../services/cameraApi";
import FloorSetupView from "./components/FloorSetupView";
import BuildingOverview from "./components/BuildingOverview";
import ResourceSidebar from "./components/ResourceSidebar";
import InspectorPanel from "./components/InspectorPanel";
import LiveCameraPreview from "./components/LiveCameraPreview";
import RoomNameDialog from "./components/RoomNameDialog";
import VisualMapStyles from "./components/VisualMapStyles";
import SelectionOverlay from "./components/SelectionOverlay";
import { ResizeHandle, RotateHandle } from "./components/MapHandles";
import {
  DEFAULT_FLOOR_ID,
  type Building,
  type BuildingFloor,
  type Camera,
  type DrawingDraft,
  type EditorTool,
  type FloorShape,
  type MapItem,
  type Section,
  type SelectionMarqueeState,
  type SpatialEquipment,
  type SpatialEquipmentKind,
} from "./types";
import { dedupeMapItems } from "./utils/mapUtils";
import { boxesIntersect, getShapeSelectionBounds } from "./utils/selectionUtils";

export default function VisualMapPage() {
  const { theme } = useTheme();
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [selectedBuildingId, setSelectedBuildingId] = useState<number>(0);
  const [sections, setSections] = useState<Section[]>([]);
  const [cameras, setCameras] = useState<Camera[]>([]);
  const [mapItems, setMapItems] = useState<MapItem[]>([]);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [selectedShapeIds, setSelectedShapeIds] = useState<string[]>([]);
  const [selectionMarquee, setSelectionMarquee] =
    useState<SelectionMarqueeState | null>(null);
  const [isGroupDragging, setIsGroupDragging] = useState(false);
  const groupDragSnapshotRef = useRef<{
    items: Map<string, { x: number; y: number }>;
    shapes: Map<string, { x: number; y: number }>;
  } | null>(null);

  // Live camera preview uses the exact same VideoPlayer/source_id contract
  // as the existing camera details page.
  const [liveCameraId, setLiveCameraId] = useState<number | null>(null);

  // Interaction state
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [isRotating, setIsRotating] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [itemStart, setItemStart] = useState<MapItem | null>(null);

  const [resourceTab, setResourceTab] = useState<"section" | "camera">("section");
  const [resourceSearch, setResourceSearch] = useState("");

  // Spatial editor state - isolated from backend entities/layout logic
  const [floorShapes, setFloorShapes] = useState<FloorShape[]>([]);
  const [selectedShapeId, setSelectedShapeId] = useState<string | null>(null);
  const [activeTool, setActiveTool] = useState<EditorTool>("select");
  const [drawingDraft, setDrawingDraft] = useState<DrawingDraft | null>(null);

  // A room is not committed to the floor plan until it receives a name.
  const [pendingRoomDraft, setPendingRoomDraft] = useState<FloorShape | null>(null);
  const [roomNameValue, setRoomNameValue] = useState("");

  // Explicit edit layer prevents equipment from stealing clicks from rooms/walls.
  const [editLayer, setEditLayer] = useState<"all" | "floor" | "equipment">("all");

  // Building/floor model. The backend used by this page does not expose floor geometry,
  // so floors are explicitly user-defined and stored locally per selected building.
  const [buildingFloors, setBuildingFloors] = useState<BuildingFloor[]>([
    { id: DEFAULT_FLOOR_ID, name: "همکف", level: 0, elevation: 0, height: 300 },
  ]);
  const [activeFloorId, setActiveFloorId] = useState(DEFAULT_FLOOR_ID);

  // Clean flow: building -> floor setup -> overview -> focused floor.
  const [floorSetupRequired, setFloorSetupRequired] = useState(false);
  const [floorCountInput, setFloorCountInput] = useState(1);
  const [workspaceMode, setWorkspaceMode] = useState<"overview" | "floor">("overview");
  const [spatialEquipment, setSpatialEquipment] = useState<SpatialEquipment[]>([]);
  const [selectedEquipmentId, setSelectedEquipmentId] = useState<string | null>(null);
  const [equipmentDragging, setEquipmentDragging] = useState(false);
  const [equipmentDragStart, setEquipmentDragStart] = useState({ x: 0, y: 0 });
  const [equipmentStart, setEquipmentStart] = useState<SpatialEquipment | null>(null);

  // 3D presentation is derived from the exact same 2D spatial data.
  const [viewMode, setViewMode] = useState<"2d" | "3d">("2d");
  const [orbitX, setOrbitX] = useState(58);
  const [orbitZ, setOrbitZ] = useState(-32);
  const [sceneScale, setSceneScale] = useState(0.72);
  const [wallHeight3d, setWallHeight3d] = useState(72);
  const [isOrbiting, setIsOrbiting] = useState(false);
  const [orbitStart, setOrbitStart] = useState({ x: 0, y: 0 });
  const [orbitOrigin, setOrbitOrigin] = useState({ x: 58, z: -32 });
  const [navigation3d, setNavigation3d] = useState<"orbit" | "walk">("orbit");
  const [walkPosition, setWalkPosition] = useState({ x: 320, y: 260, z: 70 });
  const [walkYaw, setWalkYaw] = useState(0);
  const [walkPitch, setWalkPitch] = useState(3);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [panOrigin, setPanOrigin] = useState({ x: 0, y: 0 });

  const [snapToGrid, setSnapToGrid] = useState(true);
  const [gridSize, setGridSize] = useState(20);
  const [showFov, setShowFov] = useState(true);
  const [layoutLocked, setLayoutLocked] = useState(false);

  const [isShapeDragging, setIsShapeDragging] = useState(false);
  const [shapeDragStart, setShapeDragStart] = useState({ x: 0, y: 0 });
  const [shapeStart, setShapeStart] = useState<FloorShape | null>(null);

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
      setFloorShapes([]);
      setSpatialEquipment([]);
      setBuildingFloors([
        { id: DEFAULT_FLOOR_ID, name: "همکف", level: 0, elevation: 0, height: 300 },
      ]);
      setActiveFloorId(DEFAULT_FLOOR_ID);
      setFloorSetupRequired(false);
      setFloorCountInput(1);
      setWorkspaceMode("overview");
      setSelectedItemId(null);
      setSelectedEquipmentId(null);
      setSelectedShapeId(null);
      setPendingRoomDraft(null);
      setRoomNameValue("");
      setEditLayer("all");
      setViewMode("2d");
      setPan({ x: 0, y: 0 });
      setZoom(1);
      return;
    }

    // Load entity layout from LocalStorage (legacy-compatible)
    const storageKey = `visual_map_building_${selectedBuildingId}`;
    const savedLayout = localStorage.getItem(storageKey);
    if (savedLayout) {
      try {
        const parsedLayout = JSON.parse(savedLayout) as MapItem[];
        setMapItems(
          dedupeMapItems(
            (Array.isArray(parsedLayout) ? parsedLayout : []).map((item) => ({
              ...item,
              floorId: item.floorId ?? DEFAULT_FLOOR_ID,
            })),
          ),
        );
      } catch (e) {
        console.error("Failed to parse saved layout from localStorage", e);
        setMapItems([]);
      }
    } else {
      setMapItems([]);
    }

    // Floor-plan drawings are stored separately so existing map-item data remains compatible.
    const floorStorageKey = `visual_map_floor_${selectedBuildingId}`;
    const savedFloor = localStorage.getItem(floorStorageKey);
    if (savedFloor) {
      try {
        const parsedFloor = JSON.parse(savedFloor) as FloorShape[];
        setFloorShapes(
          (Array.isArray(parsedFloor) ? parsedFloor : []).map((shape) => ({
            ...shape,
            floorId: shape.floorId ?? DEFAULT_FLOOR_ID,
            wallHeight:
              shape.type === "wall"
                ? shape.wallHeight ?? 72
                : shape.wallHeight,
          })),
        );
      } catch (error) {
        console.error("Failed to parse saved floor plan from localStorage", error);
        setFloorShapes([]);
      }
    } else {
      setFloorShapes([]);
    }

    const floorsStorageKey = `visual_map_floors_${selectedBuildingId}`;
    const savedFloors = localStorage.getItem(floorsStorageKey);
    if (savedFloors) {
      try {
        const parsedFloors = JSON.parse(savedFloors) as BuildingFloor[];
        const validFloors = Array.isArray(parsedFloors) && parsedFloors.length > 0
          ? parsedFloors
          : [{ id: DEFAULT_FLOOR_ID, name: "همکف", level: 0, elevation: 0, height: 300 }];
        setBuildingFloors(validFloors);
        setActiveFloorId(validFloors[0].id);
        setFloorCountInput(validFloors.length);
        setFloorSetupRequired(false);
        setWorkspaceMode("overview");
      } catch (error) {
        console.error("Failed to parse building floors from localStorage", error);
        setBuildingFloors([
          { id: DEFAULT_FLOOR_ID, name: "همکف", level: 0, elevation: 0, height: 300 },
        ]);
        setActiveFloorId(DEFAULT_FLOOR_ID);
        setFloorCountInput(1);
        setFloorSetupRequired(true);
        setWorkspaceMode("overview");
      }
    } else {
      setBuildingFloors([
        { id: DEFAULT_FLOOR_ID, name: "همکف", level: 0, elevation: 0, height: 300 },
      ]);
      setActiveFloorId(DEFAULT_FLOOR_ID);
      setFloorCountInput(1);
      setFloorSetupRequired(true);
      setWorkspaceMode("overview");
    }

    const equipmentStorageKey = `visual_map_spatial_equipment_${selectedBuildingId}`;
    const savedEquipment = localStorage.getItem(equipmentStorageKey);
    if (savedEquipment) {
      try {
        const parsedEquipment = JSON.parse(savedEquipment) as SpatialEquipment[];
        setSpatialEquipment(Array.isArray(parsedEquipment) ? parsedEquipment : []);
      } catch (error) {
        console.error("Failed to parse spatial equipment from localStorage", error);
        setSpatialEquipment([]);
      }
    } else {
      setSpatialEquipment([]);
    }

    setSelectedItemId(null);
    setSelectedEquipmentId(null);
    setSelectedShapeId(null);
    setDrawingDraft(null);
    setPendingRoomDraft(null);
    setRoomNameValue("");
    setEditLayer("all");
    setViewMode("2d");
    setWorkspaceMode("overview");
    setPan({ x: 0, y: 0 });
    setZoom(1);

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

        const cameraRows = await fetchCameraRecords();
        setCameras(
          cameraRows.map((camera) => ({
            id: camera.id,
            camera_name: camera.name || String(camera.id),
            source_id: camera.source_id,
          })),
        );
      } catch (error) {
        console.error("Error fetching data:", error);
      }
    };
    fetchData();
  }, [selectedBuildingId]);

  // 3. Spatial interaction helpers + entity item interactions
  const clampZoom = (value: number) => Math.min(2.5, Math.max(0.4, value));

  const snapValue = (value: number) =>
    snapToGrid ? Math.round(value / gridSize) * gridSize : value;

  const getWorldPoint = (clientX: number, clientY: number) => {
    const rect = mapRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };

    return {
      x: (clientX - rect.left - pan.x) / zoom,
      y: (clientY - rect.top - pan.y) / zoom,
    };
  };

  const setZoomAroundPoint = (nextZoomValue: number, clientX?: number, clientY?: number) => {
    const nextZoom = clampZoom(nextZoomValue);
    const rect = mapRef.current?.getBoundingClientRect();

    if (!rect || clientX === undefined || clientY === undefined) {
      setZoom(nextZoom);
      return;
    }

    const localX = clientX - rect.left;
    const localY = clientY - rect.top;
    const worldX = (localX - pan.x) / zoom;
    const worldY = (localY - pan.y) / zoom;

    setPan({
      x: localX - worldX * nextZoom,
      y: localY - worldY * nextZoom,
    });
    setZoom(nextZoom);
  };

  const zoomIn = () => setZoomAroundPoint(zoom + 0.1);
  const zoomOut = () => setZoomAroundPoint(zoom - 0.1);
  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const fitToView = () => {
    const rect = mapRef.current?.getBoundingClientRect();
    if (!rect) return;

    const bounds = [
      ...mapItems.map((item) => ({
        left: item.x,
        top: item.y,
        right: item.x + Math.max(item.width, 40),
        bottom: item.y + Math.max(item.height, 40),
      })),
      ...floorShapes.map((shape) => ({
        left: shape.x,
        top: shape.y,
        right: shape.x + Math.max(shape.width, shape.type === "wall" || shape.type === "measure" ? 20 : 40),
        bottom: shape.y + Math.max(shape.height, shape.type === "wall" || shape.type === "measure" ? 20 : 40),
      })),
    ];

    if (bounds.length === 0) {
      resetView();
      return;
    }

    const minX = Math.min(...bounds.map((item) => item.left));
    const minY = Math.min(...bounds.map((item) => item.top));
    const maxX = Math.max(...bounds.map((item) => item.right));
    const maxY = Math.max(...bounds.map((item) => item.bottom));

    const width = Math.max(120, maxX - minX);
    const height = Math.max(120, maxY - minY);
    const safeWidth = Math.max(120, rect.width - 120);
    const safeHeight = Math.max(120, rect.height - 120);
    const nextZoom = clampZoom(Math.min(safeWidth / width, safeHeight / height));

    const centerX = minX + width / 2;
    const centerY = minY + height / 2;

    setZoom(nextZoom);
    setPan({
      x: rect.width / 2 - centerX * nextZoom,
      y: rect.height / 2 - centerY * nextZoom,
    });
  };

  const clearSelection = () => {
    setSelectedItemId(null);
    setSelectedShapeId(null);
    setSelectedItemIds([]);
    setSelectedShapeIds([]);
  };

  const isItemMultiSelected = (itemId: string) => selectedItemIds.includes(itemId);
  const isShapeMultiSelected = (shapeId: string) => selectedShapeIds.includes(shapeId);

  const normalizeSelectionPrimary = (
    itemIds: string[],
    shapeIds: string[],
    preferredItemId?: string,
    preferredShapeId?: string,
  ) => {
    const nextItemId =
      preferredItemId && itemIds.includes(preferredItemId)
        ? preferredItemId
        : itemIds[0] ?? null;
    const nextShapeId =
      preferredShapeId && shapeIds.includes(preferredShapeId)
        ? preferredShapeId
        : shapeIds[0] ?? null;

    if (nextItemId) {
      setSelectedItemId(nextItemId);
      setSelectedShapeId(null);
    } else if (nextShapeId) {
      setSelectedShapeId(nextShapeId);
      setSelectedItemId(null);
    } else {
      setSelectedItemId(null);
      setSelectedShapeId(null);
    }
  };

  const toggleItemSelection = (itemId: string) => {
    const nextItemIds = selectedItemIds.includes(itemId)
      ? selectedItemIds.filter((id) => id !== itemId)
      : [...selectedItemIds, itemId];
    setSelectedItemIds(nextItemIds);
    normalizeSelectionPrimary(nextItemIds, selectedShapeIds, itemId);
  };

  const toggleShapeSelection = (shapeId: string) => {
    const nextShapeIds = selectedShapeIds.includes(shapeId)
      ? selectedShapeIds.filter((id) => id !== shapeId)
      : [...selectedShapeIds, shapeId];
    setSelectedShapeIds(nextShapeIds);
    normalizeSelectionPrimary(selectedItemIds, nextShapeIds, undefined, shapeId);
  };

  const beginGroupDrag = (clientX: number, clientY: number) => {
    const items = new Map<string, { x: number; y: number }>();
    const shapes = new Map<string, { x: number; y: number }>();

    mapItems.forEach((item) => {
      if (selectedItemIds.includes(item.id)) {
        items.set(item.id, { x: item.x, y: item.y });
      }
    });
    floorShapes.forEach((shape) => {
      if (selectedShapeIds.includes(shape.id)) {
        shapes.set(shape.id, { x: shape.x, y: shape.y });
      }
    });

    groupDragSnapshotRef.current = { items, shapes };
    setDragStart({ x: clientX, y: clientY });
    setIsGroupDragging(items.size + shapes.size > 1);
  };

  const handleMouseDown = (
    e: React.MouseEvent,
    item: MapItem,
    action: "drag" | "resize" | "rotate",
  ) => {
    if (layoutLocked) return;

    e.stopPropagation();
    e.preventDefault();
    setActiveTool("select");
    setEditLayer("equipment");

    const additive = e.shiftKey || e.ctrlKey || e.metaKey;

    if (action === "drag") {
      if (additive) {
        toggleItemSelection(item.id);
        return;
      }

      if (!isItemMultiSelected(item.id)) {
        setSelectedItemIds([item.id]);
        setSelectedShapeIds([]);
        setSelectedShapeId(null);
        setSelectedItemId(item.id);
      } else {
        setSelectedItemId(item.id);
        setSelectedShapeId(null);
      }

      const totalSelected =
        (isItemMultiSelected(item.id) ? selectedItemIds.length : 1) +
        (isItemMultiSelected(item.id) ? selectedShapeIds.length : 0);

      if (totalSelected > 1) {
        beginGroupDrag(e.clientX, e.clientY);
        return;
      }
    } else {
      setSelectedItemIds([item.id]);
      setSelectedShapeIds([]);
      setSelectedShapeId(null);
      setSelectedItemId(item.id);
    }

    setIsDragging(action === "drag");
    setIsResizing(action === "resize");
    setIsRotating(action === "rotate");
    setDragStart({ x: e.clientX, y: e.clientY });
    setItemStart({ ...item });
  };

  const handleShapeMouseDown = (e: React.MouseEvent, shape: FloorShape) => {
    e.stopPropagation();
    e.preventDefault();
    setActiveTool("select");
    setEditLayer("floor");

    const additive = e.shiftKey || e.ctrlKey || e.metaKey;
    if (additive) {
      toggleShapeSelection(shape.id);
      return;
    }

    if (!isShapeMultiSelected(shape.id)) {
      setSelectedShapeIds([shape.id]);
      setSelectedItemIds([]);
      setSelectedItemId(null);
      setSelectedShapeId(shape.id);
    } else {
      setSelectedShapeId(shape.id);
      setSelectedItemId(null);
    }

    if (layoutLocked) return;

    const totalSelected =
      (isShapeMultiSelected(shape.id) ? selectedShapeIds.length : 1) +
      (isShapeMultiSelected(shape.id) ? selectedItemIds.length : 0);

    if (totalSelected > 1) {
      beginGroupDrag(e.clientX, e.clientY);
      return;
    }

    setIsShapeDragging(true);
    setShapeDragStart({ x: e.clientX, y: e.clientY });
    setShapeStart({ ...shape });
  };

  const buildDraftShape = (draft: DrawingDraft): FloorShape => {
    const dx = draft.currentX - draft.startX;
    const dy = draft.currentY - draft.startY;

    if (draft.type === "room") {
      const x = Math.min(draft.startX, draft.currentX);
      const y = Math.min(draft.startY, draft.currentY);
      return {
        id: "draft",
        type: "room",
        x,
        y,
        width: Math.abs(dx),
        height: Math.abs(dy),
        rotation: 0,
        label: "اتاق جدید",
        floorId: activeFloorId,
      };
    }

    const length = Math.sqrt(dx * dx + dy * dy);
    return {
      id: "draft",
      type: draft.type,
      x: draft.startX,
      y: draft.startY,
      width: length,
      height: draft.type === "wall" ? 8 : 2,
      rotation: Math.atan2(dy, dx) * (180 / Math.PI),
      label: draft.type === "wall" ? "دیوار" : `${Math.round(length).toLocaleString("fa-IR")} px`,
      floorId: activeFloorId,
      wallHeight: draft.type === "wall" ? wallHeight3d : undefined,
    };
  };

  const handleCanvasMouseDown = (event: React.MouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    const clickedOverlay = target.closest(
      ".selection-dock, .canvas-ruler, .canvas-ruler-corner, .minimap, .zoom-hud",
    );
    if (clickedOverlay) return;

    if (event.button === 1 || activeTool === "pan") {
      event.preventDefault();
      setIsPanning(true);
      setPanStart({ x: event.clientX, y: event.clientY });
      setPanOrigin({ ...pan });
      return;
    }

    if (!selectedBuildingId) return;

    if (activeTool === "room" || activeTool === "wall" || activeTool === "measure") {
      setEditLayer("floor");
      if (layoutLocked) {
        void alertInfo("چیدمان قفل است. برای ترسیم ابتدا قفل را باز کنید.");
        return;
      }

      const point = getWorldPoint(event.clientX, event.clientY);
      const startX = snapValue(point.x);
      const startY = snapValue(point.y);
      setSelectedItemId(null);
      setSelectedShapeId(null);
      setDrawingDraft({
        type: activeTool,
        startX,
        startY,
        currentX: startX,
        currentY: startY,
      });
      return;
    }

    if (
      activeTool === "select" &&
      event.button === 0 &&
      (target === mapRef.current || target.classList.contains("canvas-world"))
    ) {
      event.preventDefault();
      const rect = mapRef.current?.getBoundingClientRect();
      if (!rect) return;

      const localX = event.clientX - rect.left;
      const localY = event.clientY - rect.top;
      const world = getWorldPoint(event.clientX, event.clientY);
      const additive = event.shiftKey || event.ctrlKey || event.metaKey;

      if (!additive) {
        clearSelection();
      }

      setSelectionMarquee({
        startLocalX: localX,
        startLocalY: localY,
        currentLocalX: localX,
        currentLocalY: localY,
        startWorldX: world.x,
        startWorldY: world.y,
        currentWorldX: world.x,
        currentWorldY: world.y,
        additive,
        baseItemIds: additive ? selectedItemIds : [],
        baseShapeIds: additive ? selectedShapeIds : [],
      });
    }
  };

  const handleCanvasWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    const direction = event.deltaY > 0 ? -0.1 : 0.1;
    setZoomAroundPoint(zoom + direction, event.clientX, event.clientY);
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isPanning) {
        setPan({
          x: panOrigin.x + (e.clientX - panStart.x),
          y: panOrigin.y + (e.clientY - panStart.y),
        });
        return;
      }

      if (drawingDraft) {
        const point = getWorldPoint(e.clientX, e.clientY);
        setDrawingDraft((current) =>
          current
            ? {
                ...current,
                currentX: snapValue(point.x),
                currentY: snapValue(point.y),
              }
            : null,
        );
        return;
      }

      if (equipmentDragging && selectedEquipmentId && equipmentStart) {
        const dx = (e.clientX - equipmentDragStart.x) / zoom;
        const dy = (e.clientY - equipmentDragStart.y) / zoom;

        setSpatialEquipment((current) =>
          current.map((equipment) =>
            equipment.id === selectedEquipmentId
              ? {
                  ...equipment,
                  x: snapValue(equipmentStart.x + dx),
                  y: snapValue(equipmentStart.y + dy),
                }
              : equipment,
          ),
        );
        return;
      }

      if (selectionMarquee) {
        const rect = mapRef.current?.getBoundingClientRect();
        if (!rect) return;
        const world = getWorldPoint(e.clientX, e.clientY);
        setSelectionMarquee((current) =>
          current
            ? {
                ...current,
                currentLocalX: e.clientX - rect.left,
                currentLocalY: e.clientY - rect.top,
                currentWorldX: world.x,
                currentWorldY: world.y,
              }
            : null,
        );
        return;
      }

      if (isGroupDragging && groupDragSnapshotRef.current) {
        const rawDx = (e.clientX - dragStart.x) / zoom;
        const rawDy = (e.clientY - dragStart.y) / zoom;
        const dx = snapToGrid
          ? Math.round(rawDx / gridSize) * gridSize
          : rawDx;
        const dy = snapToGrid
          ? Math.round(rawDy / gridSize) * gridSize
          : rawDy;
        const snapshot = groupDragSnapshotRef.current;

        setMapItems((current) =>
          current.map((item) => {
            const start = snapshot.items.get(item.id);
            return start
              ? {
                  ...item,
                  x: start.x + dx,
                  y: start.y + dy,
                }
              : item;
          }),
        );

        setFloorShapes((current) =>
          current.map((shape) => {
            const start = snapshot.shapes.get(shape.id);
            return start
              ? {
                  ...shape,
                  x: start.x + dx,
                  y: start.y + dy,
                }
              : shape;
          }),
        );
        return;
      }

      if (isShapeDragging && selectedShapeId && shapeStart) {
        const dx = (e.clientX - shapeDragStart.x) / zoom;
        const dy = (e.clientY - shapeDragStart.y) / zoom;

        setFloorShapes((current) =>
          current.map((shape) =>
            shape.id === selectedShapeId
              ? {
                  ...shape,
                  x: snapValue(shapeStart.x + dx),
                  y: snapValue(shapeStart.y + dy),
                }
              : shape,
          ),
        );
        return;
      }

      if (!selectedItemId || (!isDragging && !isResizing && !isRotating)) return;

      const item = mapItems.find((i) => i.id === selectedItemId);
      if (!item || !itemStart) return;

      const dx = (e.clientX - dragStart.x) / zoom;
      const dy = (e.clientY - dragStart.y) / zoom;

      setMapItems((prev) =>
        prev.map((i) => {
          if (i.id !== selectedItemId) return i;

          if (isDragging) {
            return {
              ...i,
              x: snapValue(itemStart.x + dx),
              y: snapValue(itemStart.y + dy),
            };
          }

          if (isResizing) {
            const minimumSize = i.type === "camera" ? 18 : 40;
            const newWidth = Math.max(minimumSize, snapValue(itemStart.width + dx));
            const newHeight = Math.max(minimumSize, snapValue(itemStart.height + dy));
            const updates: Partial<MapItem> = {
              width: newWidth,
              height: newHeight,
            };
            if (i.type === "camera") {
              updates.fovRadius = Math.max(42, newWidth * 2.5);
            }
            return { ...i, ...updates };
          }

          if (isRotating) {
            const point = getWorldPoint(e.clientX, e.clientY);
            const centerX = itemStart.x + itemStart.width / 2;
            const centerY = itemStart.y + itemStart.height / 2;
            const angleRad = Math.atan2(point.y - centerY, point.x - centerX);
            const angleDeg = angleRad * (180 / Math.PI);
            return { ...i, rotation: Math.round(angleDeg) };
          }

          return i;
        }),
      );
    };

    const handleMouseUp = () => {
      if (selectionMarquee) {
        const selectionBox = {
          left: Math.min(selectionMarquee.startWorldX, selectionMarquee.currentWorldX),
          top: Math.min(selectionMarquee.startWorldY, selectionMarquee.currentWorldY),
          right: Math.max(selectionMarquee.startWorldX, selectionMarquee.currentWorldX),
          bottom: Math.max(selectionMarquee.startWorldY, selectionMarquee.currentWorldY),
        };

        const movedEnough =
          Math.abs(selectionMarquee.currentLocalX - selectionMarquee.startLocalX) > 4 ||
          Math.abs(selectionMarquee.currentLocalY - selectionMarquee.startLocalY) > 4;

        if (movedEnough) {
          const hitItemIds = mapItems
            .filter(
              (item) =>
                (item.floorId ?? DEFAULT_FLOOR_ID) === activeFloorId,
            )
            .filter((item) =>
              boxesIntersect(selectionBox, {
                left: item.x,
                top: item.y,
                right: item.x + item.width,
                bottom: item.y + item.height,
              }),
            )
            .map((item) => item.id);

          const hitShapeIds = floorShapes
            .filter(
              (shape) =>
                (shape.floorId ?? DEFAULT_FLOOR_ID) === activeFloorId,
            )
            .filter((shape) => boxesIntersect(selectionBox, getShapeSelectionBounds(shape)))
            .map((shape) => shape.id);

          const nextItemIds = Array.from(
            new Set([...selectionMarquee.baseItemIds, ...hitItemIds]),
          );
          const nextShapeIds = Array.from(
            new Set([...selectionMarquee.baseShapeIds, ...hitShapeIds]),
          );

          setSelectedItemIds(nextItemIds);
          setSelectedShapeIds(nextShapeIds);
          normalizeSelectionPrimary(nextItemIds, nextShapeIds);

          if (nextItemIds.length > 0 && nextShapeIds.length > 0) {
            setEditLayer("all");
          } else if (nextShapeIds.length > 0) {
            setEditLayer("floor");
          } else if (nextItemIds.length > 0) {
            setEditLayer("equipment");
          }
        }

        setSelectionMarquee(null);
      }

      if (drawingDraft) {
        const shape = buildDraftShape(drawingDraft);
        const minimumSize =
          shape.type === "room"
            ? shape.width >= gridSize && shape.height >= gridSize
            : shape.width >= gridSize / 2;

        if (minimumSize) {
          const count = floorShapes.filter((item) => item.type === shape.type).length + 1;
          const finalShape: FloorShape = {
            ...shape,
            id: Math.random().toString(36).substr(2, 9),
            label:
              shape.type === "room"
                ? ""
                : shape.type === "wall"
                  ? `دیوار ${count.toLocaleString("fa-IR")}`
                  : shape.label,
          };

          if (shape.type === "room") {
            setPendingRoomDraft(finalShape);
            setRoomNameValue("");
            setSelectedShapeId(null);
            setSelectedItemId(null);
            setActiveTool("select");
          } else {
            setFloorShapes((current) => [...current, finalShape]);
            setSelectedShapeId(finalShape.id);
            setSelectedItemId(null);
          }
        }
      }

      setIsDragging(false);
      setIsResizing(false);
      setIsRotating(false);
      setIsPanning(false);
      setIsShapeDragging(false);
      setEquipmentDragging(false);
      setIsGroupDragging(false);
      groupDragSnapshotRef.current = null;
      setDrawingDraft(null);
      setItemStart(null);
      setShapeStart(null);
      setEquipmentStart(null);
    };

    if (
      isDragging ||
      isResizing ||
      isRotating ||
      isPanning ||
      isShapeDragging ||
      equipmentDragging ||
      isGroupDragging ||
      selectionMarquee ||
      drawingDraft
    ) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
    }

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [
    isDragging,
    isResizing,
    isRotating,
    isPanning,
    isShapeDragging,
    drawingDraft,
    selectedItemId,
    selectedShapeId,
    dragStart,
    itemStart,
    shapeDragStart,
    shapeStart,
    mapItems,
    floorShapes,
    zoom,
    pan,
    panStart,
    panOrigin,
    snapToGrid,
    gridSize,
    activeFloorId,
    wallHeight3d,
    equipmentDragging,
    equipmentDragStart,
    equipmentStart,
    spatialEquipment,
    isGroupDragging,
    selectionMarquee,
    selectedItemIds,
    selectedShapeIds,
  ]);

  // 3D orbit interaction
  useEffect(() => {
    const handleOrbitMove = (event: MouseEvent) => {
      if (!isOrbiting) return;

      const dx = event.clientX - orbitStart.x;
      const dy = event.clientY - orbitStart.y;

      if (navigation3d === "walk") {
        setWalkYaw(orbitOrigin.z + dx * 0.3);
        setWalkPitch(Math.max(-24, Math.min(24, orbitOrigin.x - dy * 0.2)));
      } else {
        setOrbitZ(orbitOrigin.z + dx * 0.35);
        setOrbitX(Math.max(28, Math.min(78, orbitOrigin.x - dy * 0.25)));
      }
    };

    const handleOrbitUp = () => {
      setIsOrbiting(false);
    };

    if (isOrbiting) {
      window.addEventListener("mousemove", handleOrbitMove);
      window.addEventListener("mouseup", handleOrbitUp);
    }

    return () => {
      window.removeEventListener("mousemove", handleOrbitMove);
      window.removeEventListener("mouseup", handleOrbitUp);
    };
  }, [isOrbiting, orbitStart, orbitOrigin, navigation3d]);

  // 4. Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isTyping =
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement;

      if ((e.key === "Delete" || e.key === "Backspace") && !isTyping) {
        if (selectedItemIds.length > 0 || selectedShapeIds.length > 0) {
          setMapItems((prev) =>
            prev.filter((item) => !selectedItemIds.includes(item.id)),
          );
          setFloorShapes((prev) =>
            prev.filter((shape) => !selectedShapeIds.includes(shape.id)),
          );
          clearSelection();
        } else if (selectedItemId) {
          setMapItems((prev) => prev.filter((i) => i.id !== selectedItemId));
          setSelectedItemId(null);
        } else if (selectedShapeId) {
          setFloorShapes((prev) => prev.filter((shape) => shape.id !== selectedShapeId));
          setSelectedShapeId(null);
        }
        return;
      }

      if (!isTyping && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a") {
        e.preventDefault();
        const itemIds = mapItems
          .filter(
            (item) =>
              (item.floorId ?? DEFAULT_FLOOR_ID) === activeFloorId,
          )
          .map((item) => item.id);
        const shapeIds = floorShapes
          .filter(
            (shape) =>
              (shape.floorId ?? DEFAULT_FLOOR_ID) === activeFloorId,
          )
          .map((shape) => shape.id);
        setSelectedItemIds(itemIds);
        setSelectedShapeIds(shapeIds);
        normalizeSelectionPrimary(itemIds, shapeIds);
        setEditLayer(itemIds.length > 0 && shapeIds.length > 0 ? "all" : shapeIds.length > 0 ? "floor" : "equipment");
        return;
      }

      if (isTyping) return;

      if (viewMode === "3d" && navigation3d === "walk") {
        const key = e.key.toLowerCase();
        const step = e.shiftKey ? 42 : 22;
        const yaw = (walkYaw * Math.PI) / 180;
        const forwardX = Math.sin(yaw) * step;
        const forwardY = -Math.cos(yaw) * step;
        const rightX = Math.cos(yaw) * step;
        const rightY = Math.sin(yaw) * step;

        if (["w", "a", "s", "d", "q", "e", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
          e.preventDefault();
          if (key === "w" || key === "arrowup") {
            setWalkPosition((position) => ({ ...position, x: position.x + forwardX, y: position.y + forwardY }));
          } else if (key === "s" || key === "arrowdown") {
            setWalkPosition((position) => ({ ...position, x: position.x - forwardX, y: position.y - forwardY }));
          } else if (key === "a" || key === "arrowleft") {
            setWalkPosition((position) => ({ ...position, x: position.x - rightX, y: position.y - rightY }));
          } else if (key === "d" || key === "arrowright") {
            setWalkPosition((position) => ({ ...position, x: position.x + rightX, y: position.y + rightY }));
          } else if (key === "q") {
            setWalkPosition((position) => ({ ...position, z: Math.max(20, position.z - step) }));
          } else if (key === "e") {
            setWalkPosition((position) => ({ ...position, z: Math.min(220, position.z + step) }));
          }
          return;
        }
      }

      if (e.key === "Escape") {
        if (pendingRoomDraft) {
          setPendingRoomDraft(null);
          setRoomNameValue("");
          return;
        }

        setDrawingDraft(null);
        setSelectionMarquee(null);
        setIsPanning(false);
        clearSelection();
        setActiveTool("select");
        return;
      }

      if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        zoomIn();
      } else if (e.key === "-") {
        e.preventDefault();
        zoomOut();
      } else if (e.key === "0") {
        resetView();
      } else if (e.key.toLowerCase() === "f") {
        fitToView();
      } else if (e.key.toLowerCase() === "v") {
        setActiveTool("select");
      } else if (e.key.toLowerCase() === "h") {
        setActiveTool("pan");
      } else if (e.key.toLowerCase() === "r") {
        setActiveTool("room");
      } else if (e.key.toLowerCase() === "w") {
        setActiveTool("wall");
      } else if (e.key.toLowerCase() === "m") {
        setActiveTool("measure");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    selectedItemId,
    selectedShapeId,
    zoom,
    pan,
    mapItems,
    floorShapes,
    pendingRoomDraft,
    viewMode,
    navigation3d,
    walkYaw,
    selectedItemIds,
    selectedShapeIds,
  ]);

  // 5. Actions
  const addItem = (type: "section" | "camera", entity: Section | Camera) => {
    const existingItem = mapItems.find(
      (item) => item.type === type && String(item.entityId) === String(entity.id),
    );

    if (existingItem) {
      setActiveFloorId(existingItem.floorId ?? DEFAULT_FLOOR_ID);
      setSelectedEquipmentId(null);
      setSelectedShapeId(null);
      setSelectedShapeIds([]);
      setSelectedItemIds([existingItem.id]);
      setSelectedItemId(existingItem.id);
      setViewMode("2d");
      void alertInfo(
        `${existingItem.entityName} از قبل روی ${
          buildingFloors.find((floor) => floor.id === (existingItem.floorId ?? DEFAULT_FLOOR_ID))?.name ?? "یکی از طبقات"
        } قرار دارد؛ همان آیتم برای شما باز شد.`,
      );
      return;
    }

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
      floorId: activeFloorId,
      entityName:
        type === "section"
          ? (entity as Section).section_name
          : (entity as Camera).camera_name,
    };

    setMapItems((current) => dedupeMapItems([...current, newItem]));
    setSelectedItemIds([newItem.id]);
    setSelectedShapeIds([]);
    setSelectedShapeId(null);
    setSelectedItemId(newItem.id);
  };

  const clearMap = async () => {
    const confirmed = await confirmApp("آیا از پاک کردن تمام آیتم‌های نقشه اطمینان دارید؟");
    if (confirmed) {
      setMapItems([]);
      setFloorShapes([]);
      setSpatialEquipment([]);
      setBuildingFloors([
        { id: DEFAULT_FLOOR_ID, name: "همکف", level: 0, elevation: 0, height: 300 },
      ]);
      setActiveFloorId(DEFAULT_FLOOR_ID);
      setSelectedItemId(null);
      setSelectedItemIds([]);
      setSelectedShapeIds([]);
      setSelectedEquipmentId(null);
      setSelectedShapeId(null);
      setDrawingDraft(null);
      setPendingRoomDraft(null);
      setRoomNameValue("");

      // Clear both entity layout and spatial drawing layer.
      if (selectedBuildingId) {
        localStorage.removeItem(`visual_map_building_${selectedBuildingId}`);
        localStorage.removeItem(`visual_map_floor_${selectedBuildingId}`);
        localStorage.removeItem(`visual_map_floors_${selectedBuildingId}`);
        localStorage.removeItem(`visual_map_spatial_equipment_${selectedBuildingId}`);
      }
    }
  };

  const handleSave = () => {
    if (!selectedBuildingId) {
      void alertInfo("لطفاً ابتدا یک ساختمان انتخاب کنید");
      return;
    }

    const storageKey = `visual_map_building_${selectedBuildingId}`;
    const floorStorageKey = `visual_map_floor_${selectedBuildingId}`;
    const floorsStorageKey = `visual_map_floors_${selectedBuildingId}`;
    const equipmentStorageKey = `visual_map_spatial_equipment_${selectedBuildingId}`;

    localStorage.setItem(storageKey, JSON.stringify(dedupeMapItems(mapItems)));
    localStorage.setItem(floorStorageKey, JSON.stringify(floorShapes));
    localStorage.setItem(floorsStorageKey, JSON.stringify(buildingFloors));
    localStorage.setItem(equipmentStorageKey, JSON.stringify(spatialEquipment));

    void alertSuccess(`مدل فضایی ساختمان با موفقیت ذخیره شد.

طبقات: ${buildingFloors.length.toLocaleString("fa-IR")}
آیتم‌های سیستمی: ${mapItems.length.toLocaleString("fa-IR")}
اشکال فضایی: ${activeFloorShapes.length.toLocaleString("fa-IR")}
تجهیزات فضایی: ${spatialEquipment.length.toLocaleString("fa-IR")}`);
  };

  const buildingOptions = [
    { value: 0, label: "انتخاب ساختمان..." },
    ...buildings.map((b) => ({ value: b.id, label: `🏢 ${b.name}` })),
  ];

  const selectedItem = selectedItemId
    ? mapItems.find((item) => item.id === selectedItemId) ?? null
    : null;

  const selectedCamera =
    selectedItem?.type === "camera"
      ? cameras.find((camera) => String(camera.id) === String(selectedItem.entityId)) ?? null
      : null;

  const liveCamera =
    liveCameraId !== null
      ? cameras.find((camera) => camera.id === liveCameraId) ?? null
      : null;

  const selectedShape = selectedShapeId
    ? floorShapes.find((shape) => shape.id === selectedShapeId) ?? null
    : null;

  const selectedEquipment = selectedEquipmentId
    ? spatialEquipment.find((equipment) => equipment.id === selectedEquipmentId) ?? null
    : null;

  const activeFloor =
    buildingFloors.find((floor) => floor.id === activeFloorId) ??
    buildingFloors[0] ??
    { id: DEFAULT_FLOOR_ID, name: "همکف", level: 0, elevation: 0, height: 300 };

  const activeFloorShapes = floorShapes.filter(
    (shape) => (shape.floorId ?? DEFAULT_FLOOR_ID) === activeFloor.id,
  );
  const activeFloorItems = mapItems.filter(
    (item) => (item.floorId ?? DEFAULT_FLOOR_ID) === activeFloor.id,
  );
  const activeFloorEquipment = spatialEquipment.filter(
    (equipment) => equipment.floorId === activeFloor.id,
  );

  const draftShape = drawingDraft ? buildDraftShape(drawingDraft) : null;

  const selectedBuilding =
    buildings.find((building) => building.id === selectedBuildingId) ?? null;

  const normalizedResourceSearch = resourceSearch.trim().toLocaleLowerCase("fa-IR");

  const visibleSections = normalizedResourceSearch
    ? sections.filter((section) =>
        section.section_name.toLocaleLowerCase("fa-IR").includes(normalizedResourceSearch),
      )
    : sections;

  const visibleCameras = normalizedResourceSearch
    ? cameras.filter((camera) =>
        camera.camera_name.toLocaleLowerCase("fa-IR").includes(normalizedResourceSearch),
      )
    : cameras;

  const sectionCountOnMap = activeFloorItems.filter((item) => item.type === "section").length;
  const cameraCountOnMap = activeFloorItems.filter((item) => item.type === "camera").length;

  const removeSelectedItem = () => {
    if (!selectedItemId) return;
    setMapItems((prev) => prev.filter((item) => item.id !== selectedItemId));
    setSelectedItemIds((current) => current.filter((id) => id !== selectedItemId));
    setSelectedItemId(null);
  };

  const removeSelectedShape = () => {
    if (!selectedShapeId) return;
    setFloorShapes((prev) => prev.filter((shape) => shape.id !== selectedShapeId));
    setSelectedShapeIds((current) => current.filter((id) => id !== selectedShapeId));
    setSelectedShapeId(null);
  };

  const confirmRoomName = () => {
    if (!pendingRoomDraft) return;

    const name = roomNameValue.trim();
    if (!name) {
      void alertInfo("برای اتاق یک نام وارد کنید");
      return;
    }

    const finalRoom: FloorShape = {
      ...pendingRoomDraft,
      label: name,
    };

    setFloorShapes((current) => [...current, finalRoom]);
    setPendingRoomDraft(null);
    setRoomNameValue("");
    setSelectedItemId(null);
    setSelectedItemIds([]);
    setSelectedShapeIds([finalRoom.id]);
    setSelectedShapeId(finalRoom.id);
    setActiveTool("select");
  };

  const cancelRoomName = () => {
    setPendingRoomDraft(null);
    setRoomNameValue("");
    setActiveTool("select");
  };

  const selectFloorLayer = (shapeId: string) => {
    setSelectedItemId(null);
    setSelectedItemIds([]);
    setSelectedShapeIds([shapeId]);
    setSelectedShapeId(shapeId);
    setActiveTool("select");
    setEditLayer("floor");
    setViewMode("2d");
  };

  const configureBuildingFloors = () => {
    if (!selectedBuildingId) return;

    const count = Math.max(1, Math.min(20, Math.round(floorCountInput)));
    const floors: BuildingFloor[] = Array.from({ length: count }, (_, index) => ({
      id: index === 0 ? DEFAULT_FLOOR_ID : `floor-${index}`,
      name: index === 0 ? "همکف" : `طبقه ${index.toLocaleString("fa-IR")}`,
      level: index,
      elevation: index * 320,
      height: 300,
    }));

    setBuildingFloors(floors);
    setActiveFloorId(floors[0].id);
    setFloorSetupRequired(false);
    setWorkspaceMode("overview");
    setViewMode("2d");
    setSelectedItemId(null);
    setSelectedItemIds([]);
    setSelectedShapeId(null);
    setSelectedShapeIds([]);
    setSelectedEquipmentId(null);

    localStorage.setItem(
      `visual_map_floors_${selectedBuildingId}`,
      JSON.stringify(floors),
    );
  };

  const focusFloor = (floorId: string) => {
    setActiveFloorId(floorId);
    setWorkspaceMode("floor");
    setViewMode("2d");
    setNavigation3d("orbit");
    setSelectedItemId(null);
    setSelectedItemIds([]);
    setSelectedShapeId(null);
    setSelectedShapeIds([]);
    setSelectedEquipmentId(null);
    setPan({ x: 0, y: 0 });
    setZoom(1);
  };

  const deleteFloor = async (floorId: string) => {
    if (buildingFloors.length <= 1) {
      void alertInfo("ساختمان باید حداقل یک طبقه داشته باشد");
      return;
    }

    const floor = buildingFloors.find((item) => item.id === floorId);
    if (!floor) return;

    const confirmed = await confirmApp(
      `آیا از حذف «${floor.name}» اطمینان دارید؟\n\nتمام اتاق‌ها، دیوارها، بخش‌ها و دوربین‌های قرارگرفته روی این طبقه نیز از نقشه حذف می‌شوند.`,
    );
    if (!confirmed) return;

    const remainingFloors = buildingFloors
      .filter((item) => item.id !== floorId)
      .sort((a, b) => a.level - b.level)
      .map((item, index) => ({
        ...item,
        level: index,
        elevation: index * 320,
      }));

    const nextMapItems = mapItems.filter(
      (item) => (item.floorId ?? DEFAULT_FLOOR_ID) !== floorId,
    );
    const nextFloorShapes = floorShapes.filter(
      (shape) => (shape.floorId ?? DEFAULT_FLOOR_ID) !== floorId,
    );
    const nextSpatialEquipment = spatialEquipment.filter(
      (equipment) => equipment.floorId !== floorId,
    );

    setBuildingFloors(remainingFloors);
    setMapItems(nextMapItems);
    setFloorShapes(nextFloorShapes);
    setSpatialEquipment(nextSpatialEquipment);
    setSelectedItemId(null);
    setSelectedItemIds([]);
    setSelectedShapeId(null);
    setSelectedShapeIds([]);
    setSelectedEquipmentId(null);
    setWorkspaceMode("overview");

    const nextActiveFloor = remainingFloors[0];
    if (nextActiveFloor) {
      setActiveFloorId(nextActiveFloor.id);
    }

    if (selectedBuildingId) {
      localStorage.setItem(
        `visual_map_floors_${selectedBuildingId}`,
        JSON.stringify(remainingFloors),
      );
      localStorage.setItem(
        `visual_map_building_${selectedBuildingId}`,
        JSON.stringify(dedupeMapItems(nextMapItems)),
      );
      localStorage.setItem(
        `visual_map_floor_${selectedBuildingId}`,
        JSON.stringify(nextFloorShapes),
      );
      localStorage.setItem(
        `visual_map_spatial_equipment_${selectedBuildingId}`,
        JSON.stringify(nextSpatialEquipment),
      );
    }
  };

  const deleteFloors = async (floorIds: string[]) => {
    const uniqueFloorIds = Array.from(new Set(floorIds)).filter((floorId) =>
      buildingFloors.some((floor) => floor.id === floorId),
    );

    if (uniqueFloorIds.length === 0) return;

    if (uniqueFloorIds.length >= buildingFloors.length) {
      void alertInfo("حداقل یک طبقه باید در ساختمان باقی بماند");
      return;
    }

    const selectedFloors = buildingFloors.filter((floor) =>
      uniqueFloorIds.includes(floor.id),
    );

    const confirmed = await confirmApp(
      `آیا از حذف ${selectedFloors.length.toLocaleString("fa-IR")} طبقه انتخاب‌شده اطمینان دارید؟\n\n${selectedFloors
        .sort((a, b) => a.level - b.level)
        .map((floor) => `• ${floor.name}`)
        .join("\n")}\n\nتمام اتاق‌ها، دیوارها، بخش‌ها و دوربین‌های قرارگرفته روی این طبقات نیز از نقشه حذف می‌شوند.`,
    );
    if (!confirmed) return;

    const deletedIds = new Set(uniqueFloorIds);
    const remainingFloors = buildingFloors
      .filter((floor) => !deletedIds.has(floor.id))
      .sort((a, b) => a.level - b.level)
      .map((floor, index) => ({
        ...floor,
        level: index,
        elevation: index * 320,
      }));

    const nextMapItems = mapItems.filter(
      (item) => !deletedIds.has(item.floorId ?? DEFAULT_FLOOR_ID),
    );
    const nextFloorShapes = floorShapes.filter(
      (shape) => !deletedIds.has(shape.floorId ?? DEFAULT_FLOOR_ID),
    );
    const nextSpatialEquipment = spatialEquipment.filter(
      (equipment) => !deletedIds.has(equipment.floorId),
    );

    setBuildingFloors(remainingFloors);
    setMapItems(nextMapItems);
    setFloorShapes(nextFloorShapes);
    setSpatialEquipment(nextSpatialEquipment);
    clearSelection();
    setSelectedEquipmentId(null);
    setWorkspaceMode("overview");

    const currentFloorStillExists = remainingFloors.some(
      (floor) => floor.id === activeFloorId,
    );
    if (!currentFloorStillExists && remainingFloors[0]) {
      setActiveFloorId(remainingFloors[0].id);
    }

    if (selectedBuildingId) {
      localStorage.setItem(
        `visual_map_floors_${selectedBuildingId}`,
        JSON.stringify(remainingFloors),
      );
      localStorage.setItem(
        `visual_map_building_${selectedBuildingId}`,
        JSON.stringify(dedupeMapItems(nextMapItems)),
      );
      localStorage.setItem(
        `visual_map_floor_${selectedBuildingId}`,
        JSON.stringify(nextFloorShapes),
      );
      localStorage.setItem(
        `visual_map_spatial_equipment_${selectedBuildingId}`,
        JSON.stringify(nextSpatialEquipment),
      );
    }
  };

  const addFloor = () => {
    const nextLevel =
      buildingFloors.length === 0
        ? 0
        : Math.max(...buildingFloors.map((floor) => floor.level)) + 1;
    const id = `floor-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const floor: BuildingFloor = {
      id,
      name: `طبقه ${nextLevel.toLocaleString("fa-IR")}`,
      level: nextLevel,
      elevation: nextLevel * 320,
      height: 300,
    };
    setBuildingFloors((current) => {
      const next = [...current, floor];
      if (selectedBuildingId) {
        localStorage.setItem(
          `visual_map_floors_${selectedBuildingId}`,
          JSON.stringify(next),
        );
      }
      return next;
    });
    setActiveFloorId(id);
    setWorkspaceMode("overview");
    setSelectedItemId(null);
    setSelectedShapeId(null);
    setSelectedEquipmentId(null);
  };

  const updateActiveFloorName = (name: string) => {
    setBuildingFloors((current) =>
      current.map((floor) =>
        floor.id === activeFloorId ? { ...floor, name } : floor,
      ),
    );
  };

  const addSpatialEquipment = (kind: SpatialEquipmentKind, label: string) => {
    if (!selectedBuildingId) {
      void alertInfo("ابتدا یک ساختمان انتخاب کنید");
      return;
    }

    const defaults: Record<SpatialEquipmentKind, { width: number; height: number }> = {
      door: { width: 48, height: 12 },
      window: { width: 56, height: 10 },
      desk: { width: 72, height: 42 },
      rack: { width: 44, height: 34 },
      monitor: { width: 40, height: 18 },
      access: { width: 28, height: 28 },
      extinguisher: { width: 24, height: 24 },
      smoke: { width: 22, height: 22 },
      stairs: { width: 90, height: 70 },
      elevator: { width: 70, height: 70 },
    };

    const sameKind = spatialEquipment.filter(
      (equipment) => equipment.kind === kind && equipment.floorId === activeFloorId,
    ).length;
    const size = defaults[kind];
    const equipment: SpatialEquipment = {
      id: `equipment-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      kind,
      x: snapValue(180 + sameKind * 26),
      y: snapValue(160 + sameKind * 22),
      width: size.width,
      height: size.height,
      rotation: 0,
      label,
      floorId: activeFloorId,
    };

    setSpatialEquipment((current) => [...current, equipment]);
    setSelectedEquipmentId(equipment.id);
    setSelectedItemId(null);
    setSelectedShapeId(null);
    setEditLayer("floor");
    setViewMode("2d");
  };

  const handleEquipmentMouseDown = (
    event: React.MouseEvent,
    equipment: SpatialEquipment,
  ) => {
    event.stopPropagation();
    event.preventDefault();
    setSelectedEquipmentId(equipment.id);
    setSelectedItemId(null);
    setSelectedShapeId(null);
    setEditLayer("floor");
    setActiveTool("select");

    if (layoutLocked) return;

    setEquipmentDragging(true);
    setEquipmentDragStart({ x: event.clientX, y: event.clientY });
    setEquipmentStart({ ...equipment });
  };

  const removeSelectedEquipment = () => {
    if (!selectedEquipmentId) return;
    setSpatialEquipment((current) =>
      current.filter((equipment) => equipment.id !== selectedEquipmentId),
    );
    setSelectedEquipmentId(null);
  };

  const openLiveCamera = (cameraId: number) => {
    const camera = cameras.find((item) => item.id === cameraId);
    if (!camera?.source_id) {
      void alertInfo("منبع پخش زنده این دوربین در دسترس نیست");
      return;
    }
    setLiveCameraId(cameraId);
  };

  const setSelectedCameraSize = (size: number) => {
    if (!selectedItem || selectedItem.type !== "camera") return;

    const safeSize = Math.max(18, Math.min(96, size));
    setMapItems((current) =>
      current.map((item) =>
        item.id === selectedItem.id
          ? {
              ...item,
              width: safeSize,
              height: safeSize,
              fovRadius: Math.max(42, safeSize * 2.5),
            }
          : item,
      ),
    );
  };

  const cycleGridSize = () => {
    setGridSize((current) => (current === 10 ? 20 : current === 20 ? 40 : 10));
  };

  const zoomPercent = Math.round(zoom * 100);

  const reset3dView = () => {
    setOrbitX(58);
    setOrbitZ(-32);
    setSceneScale(0.72);
  };

  const clampSceneScale = (value: number) =>
    Math.max(0.38, Math.min(1.45, value));

  const roomShapes = floorShapes.filter((shape) => shape.type === "room");
  const wallShapes = floorShapes.filter((shape) => shape.type === "wall");

  const spatialEquipmentPalette: Array<{
    kind: SpatialEquipmentKind;
    label: string;
    icon: string;
  }> = [
    { kind: "door", label: "در", icon: "🚪" },
    { kind: "window", label: "پنجره", icon: "▤" },
    { kind: "desk", label: "میز", icon: "▰" },
    { kind: "rack", label: "رک شبکه", icon: "▥" },
    { kind: "monitor", label: "مانیتور", icon: "▱" },
    { kind: "access", label: "کنترل تردد", icon: "⌁" },
    { kind: "extinguisher", label: "کپسول آتش", icon: "🧯" },
    { kind: "smoke", label: "سنسور دود", icon: "◌" },
    { kind: "stairs", label: "راه‌پله", icon: "▟" },
    { kind: "elevator", label: "آسانسور", icon: "⇅" },
  ];

  const activeFloorRoomBounds = activeFloorShapes.filter((shape) => shape.type === "room");
  const buildingOutline = (() => {
    const all = [
      ...activeFloorRoomBounds.map((room) => ({
        left: room.x,
        top: room.y,
        right: room.x + room.width,
        bottom: room.y + room.height,
      })),
      ...activeFloorItems.map((item) => ({
        left: item.x,
        top: item.y,
        right: item.x + Math.max(item.width, 40),
        bottom: item.y + Math.max(item.height, 40),
      })),
    ];

    if (all.length === 0) {
      return { x: 80, y: 80, width: 980, height: 640 };
    }

    const minX = Math.min(...all.map((entry) => entry.left)) - 70;
    const minY = Math.min(...all.map((entry) => entry.top)) - 70;
    const maxX = Math.max(...all.map((entry) => entry.right)) + 70;
    const maxY = Math.max(...all.map((entry) => entry.bottom)) + 70;

    return {
      x: Math.max(20, minX),
      y: Math.max(20, minY),
      width: Math.max(500, maxX - Math.max(20, minX)),
      height: Math.max(360, maxY - Math.max(20, minY)),
    };
  })();

  return (
    <Layout
      title="🗺️ نقشه بصری ساختمان"
      subtitle="طراحی چیدمان بخش‌ها و دوربین‌ها روی نقشه (ذخیره محلی)"
      showHeader={true}
      showFooter={true}
    >
      <div className="visual-map-editor" data-theme={theme === "dark" ? "dark" : "light"}>
        <div className="desktop-window">
          <div className="window-titlebar">
            <div className="window-brand">
              <div className="window-app-icon" aria-hidden="true">
                <span />
                <span />
                <span />
                <span />
              </div>
              <div className="window-title-copy">
                <strong>Visual Map Designer</strong>
                <span>ویرایشگر نقشه نظارت تصویری</span>
              </div>
            </div>

            <div className="window-title-status">
              <span className="sync-indicator">
                <i />
                ذخیره محلی
              </span>
              <span className="window-separator" />
              <span className="window-building-name">
                {selectedBuilding?.name ?? "بدون ساختمان"}
              </span>
            </div>
          </div>

        {/* Windows-style command bar */}
        <header
          className={`editor-toolbar ${
            !selectedBuilding || floorSetupRequired || workspaceMode === "overview"
              ? "is-simple"
              : ""
          }`}
        >
          <div className="toolbar-context">
            <div className="context-icon" aria-hidden="true">
              <span className="context-icon__dot" />
              <span className="context-icon__ring" />
            </div>
            <div className="context-copy">
              <span className="command-path">
                نقشه‌ها <b>/</b> {selectedBuilding?.name ?? "انتخاب ساختمان"}
              </span>
              <strong>{selectedBuilding ? "فضای طراحی فعال" : "برای شروع ساختمان را انتخاب کنید"}</strong>
            </div>
            {selectedBuilding && (
              <div className="context-meta">
                <span>{sectionCountOnMap.toLocaleString("fa-IR")} بخش</span>
                <i />
                <span>{cameraCountOnMap.toLocaleString("fa-IR")} دوربین</span>
              </div>
            )}
          </div>

          <div className="toolbar-actions">
            <div className="mode-switch" aria-label="نوع نمایش">
              <button
                type="button"
                className={viewMode === "2d" ? "is-active" : ""}
                onClick={() => setViewMode("2d")}
              >
                2D
              </button>
              <button
                type="button"
                className={viewMode === "3d" ? "is-active" : ""}
                onClick={() => {
                  setViewMode("3d");
                  setSelectedItemId(null);
                  setSelectedShapeId(null);
                }}
                disabled={!selectedBuildingId}
              >
                3D
              </button>
            </div>

            <div className="layer-mode-switch" aria-label="لایه قابل ویرایش">
              {[
                ["all", "همه"],
                ["floor", "پلان"],
                ["equipment", "دوربین/بخش"],
              ].map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  className={editLayer === mode ? "is-active" : ""}
                  onClick={() => {
                    setEditLayer(mode as "all" | "floor" | "equipment");
                    setViewMode("2d");
                  }}
                  title={
                    mode === "floor"
                      ? "در این حالت بخش‌ها و دوربین‌ها کلیک اتاق‌ها را نمی‌گیرند"
                      : mode === "equipment"
                        ? "فقط بخش‌ها و دوربین‌ها قابل ویرایش‌اند"
                        : "همه لایه‌ها قابل انتخاب‌اند"
                  }
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="tool-strip" role="toolbar" aria-label="ابزارهای نقشه">
              {[
                ["select", "↖", "انتخاب (V)"],
                ["pan", "✋", "جابجایی نقشه (H)"],
                ["room", "▭", "رسم اتاق (R)"],
                ["wall", "╱", "رسم دیوار (W)"],
                ["measure", "↔", "اندازه‌گیری (M)"],
              ].map(([tool, icon, label]) => (
                <button
                  key={tool}
                  type="button"
                  className={`tool-button ${activeTool === tool ? "is-active" : ""}`}
                  onClick={() => {
                    const nextTool = tool as EditorTool;
                    setActiveTool(nextTool);
                    setViewMode("2d");
                    if (nextTool === "room" || nextTool === "wall" || nextTool === "measure") {
                      setEditLayer("floor");
                    }
                  }}
                  disabled={!selectedBuildingId && tool !== "select" && tool !== "pan"}
                  title={label}
                  aria-label={label}
                >
                  <span aria-hidden="true">{icon}</span>
                </button>
              ))}
            </div>

            <span className="command-separator" />

            <div className="view-strip">
              <button type="button" className="view-button" onClick={zoomOut} title="کوچک‌نمایی">
                −
              </button>
              <button type="button" className="zoom-readout" onClick={resetView} title="بازگشت به ۱۰۰٪">
                {zoomPercent.toLocaleString("fa-IR")}٪
              </button>
              <button type="button" className="view-button" onClick={zoomIn} title="بزرگ‌نمایی">
                +
              </button>
              <button type="button" className="view-button view-button--wide" onClick={fitToView} title="نمایش همه">
                Fit
              </button>
            </div>

            <span className="command-separator" />

            <button
              type="button"
              className={`toolbar-btn toolbar-btn--compact ${snapToGrid ? "is-toggled" : ""}`}
              onClick={() => setSnapToGrid((current) => !current)}
              title="چسباندن آیتم‌ها به شبکه"
            >
              Snap
            </button>
            <button
              type="button"
              className="toolbar-btn toolbar-btn--compact"
              onClick={cycleGridSize}
              title="اندازه شبکه"
            >
              Grid {gridSize}
            </button>
            <button
              type="button"
              className={`toolbar-btn toolbar-btn--compact ${showFov ? "is-toggled" : ""}`}
              onClick={() => setShowFov((current) => !current)}
              title="نمایش میدان دید دوربین"
            >
              FOV
            </button>
            <button
              type="button"
              className={`toolbar-btn toolbar-btn--compact ${layoutLocked ? "is-danger-toggle" : ""}`}
              onClick={() => setLayoutLocked((current) => !current)}
              title={layoutLocked ? "باز کردن قفل چیدمان" : "قفل کردن چیدمان"}
            >
              {layoutLocked ? "🔒" : "🔓"}
            </button>

            <span className="command-separator" />

            <button
              type="button"
              className="toolbar-btn toolbar-btn--danger toolbar-btn--compact"
              onClick={clearMap}
              disabled={mapItems.length === 0 && floorShapes.length === 0}
            >
              پاک کردن
            </button>

            <button
              type="button"
              className="toolbar-btn toolbar-btn--primary"
              onClick={handleSave}
              disabled={!selectedBuildingId}
            >
              <span aria-hidden="true">✓</span>
              ذخیره
            </button>
          </div>
        </header>

        <div
          className={`editor-shell ${
            !selectedBuilding
              ? "no-building-mode"
              : floorSetupRequired
                ? "floor-setup-mode"
                : workspaceMode === "overview"
                  ? "overview-mode"
                  : "floor-mode"
          }`}
        >
          {/* Resource library */}
          <ResourceSidebar
            buildingOptions={buildingOptions}
            selectedBuildingId={selectedBuildingId}
            onBuildingChange={setSelectedBuildingId}
            selectedBuilding={selectedBuilding}
            floorSetupRequired={floorSetupRequired}
            floors={buildingFloors}
            activeFloorId={activeFloorId}
            onOpenFloor={focusFloor}
            onAddFloor={addFloor}
            onDeleteFloor={(floorId) => void deleteFloor(floorId)}
            resourceTab={resourceTab}
            setResourceTab={setResourceTab}
            resourceSearch={resourceSearch}
            setResourceSearch={setResourceSearch}
            sections={sections}
            cameras={cameras}
            visibleSections={visibleSections}
            visibleCameras={visibleCameras}
            mapItems={mapItems}
            onAddItem={addItem}
          />

          {/* Canvas workspace */}
          <main className="workspace">
            {!selectedBuilding ? (
              <div className="simple-building-empty">
                <div className="simple-building-empty__icon">⌂</div>
                <strong>یک ساختمان انتخاب کنید</strong>
                <p>
                  برای شروع طراحی نقشه، ابتدا ساختمان را از پنل سمت راست انتخاب کنید.
                </p>
              </div>
            ) : floorSetupRequired ? (
              <FloorSetupView
                buildingName={selectedBuilding.name}
                floorCount={floorCountInput}
                onFloorCountChange={setFloorCountInput}
                onSubmit={configureBuildingFloors}
              />
            ) : workspaceMode === "overview" ? (
              <BuildingOverview
                building={selectedBuilding}
                floors={buildingFloors}
                mapItems={mapItems}
                floorShapes={floorShapes}
                onAddFloor={addFloor}
                onOpenFloor={focusFloor}
                onDeleteFloor={(floorId) => void deleteFloor(floorId)}
                onDeleteFloors={(floorIds) => void deleteFloors(floorIds)}
              />
            ) : (
              <>
            <div className="workspace-modebar">
              <button
                type="button"
                className="workspace-modebar__overview"
                onClick={() => {
                  setWorkspaceMode("overview");
                  setSelectedItemId(null);
                  setSelectedItemIds([]);
                  setSelectedShapeId(null);
                  setSelectedShapeIds([]);
                  setSelectedEquipmentId(null);
                }}
              >
                <span aria-hidden="true">🏢</span>
                نمای کلی ساختمان
              </button>
              <span className="workspace-modebar__separator" />
              <div className="workspace-modebar__current">
                <small>طبقه فعال</small>
                <strong>{activeFloor.name}</strong>
              </div>
            </div>
            <div className="workspace-topline">
              <div>
                <span className="workspace-kicker">ویرایش طبقه</span>
                <strong>{selectedBuilding?.name} • {activeFloor.name}</strong>
              </div>

              <div className="workspace-badges">
                <span>{activeTool === "select" ? "Select" : activeTool === "pan" ? "Pan" : activeTool === "room" ? "Room" : activeTool === "wall" ? "Wall" : "Measure"}</span>
                <span>Grid {gridSize}px</span>
                <span>Zoom {zoomPercent}%</span>
              </div>
            </div>

            {viewMode === "2d" ? (
              <>
            <div
              ref={mapRef}
              className={`map-canvas tool-${activeTool} ${isDragging ? "is-dragging" : ""} ${isPanning ? "is-panning" : ""}`}
              onMouseDown={handleCanvasMouseDown}
              onWheel={handleCanvasWheel}
              style={{
                backgroundSize: `${gridSize * zoom}px ${gridSize * zoom}px`,
                backgroundPosition: `${pan.x}px ${pan.y}px`,
              }}
            >
              <div className="canvas-ruler canvas-ruler--top" aria-hidden="true">
                {["0", "100", "200", "300", "400", "500", "600"].map((label) => (
                  <span key={label}>{label}</span>
                ))}
              </div>
              <div className="canvas-ruler canvas-ruler--side" aria-hidden="true">
                {["0", "100", "200", "300", "400", "500"].map((label) => (
                  <span key={label}>{label}</span>
                ))}
              </div>
              <div className="canvas-ruler-corner" aria-hidden="true" />

              <div className="zoom-hud">
                <button type="button" onClick={zoomOut} aria-label="کوچک‌نمایی">−</button>
                <span>{zoomPercent.toLocaleString("fa-IR")}٪</span>
                <button type="button" onClick={zoomIn} aria-label="بزرگ‌نمایی">+</button>
              </div>

              <SelectionOverlay
                marquee={selectionMarquee}
                selectedCount={selectedItemIds.length + selectedShapeIds.length}
                onClearSelection={clearSelection}
              />

              {selectedItem && selectedItemIds.length + selectedShapeIds.length <= 1 && (
                <div className="selection-dock">
                  <div className="selection-dock__info">
                    <span className={`dock-dot dock-dot--${selectedItem.type}`} />
                    <div>
                      <small>انتخاب فعلی</small>
                      <strong>{selectedItem.entityName}</strong>
                    </div>
                  </div>
                  <span className="selection-dock__separator" />
                  {selectedCamera && (
                    <button
                      type="button"
                      className="is-live"
                      onClick={() => openLiveCamera(selectedCamera.id)}
                    >
                      نمایش زنده
                    </button>
                  )}
                  <button type="button" onClick={() => setSelectedItemId(null)}>لغو</button>
                  <button type="button" className="is-danger" onClick={removeSelectedItem}>حذف</button>
                </div>
              )}

              {selectedShape && selectedItemIds.length + selectedShapeIds.length <= 1 && (
                <div className="selection-dock selection-dock--shape">
                  <div className="selection-dock__info">
                    <span className={`shape-kind-dot shape-kind-dot--${selectedShape.type}`} />
                    <div>
                      <small>لایه فضایی</small>
                      <strong>{selectedShape.label}</strong>
                    </div>
                  </div>
                  <span className="selection-dock__separator" />
                  <button type="button" onClick={() => setSelectedShapeId(null)}>لغو</button>
                  <button type="button" className="is-danger" onClick={removeSelectedShape}>حذف</button>
                </div>
              )}

              {!selectedBuildingId && (
                <div className="canvas-empty">
                  <div className="canvas-empty__visual">
                    <span>⌂</span>
                    <i />
                    <i />
                    <i />
                  </div>
                  <strong>برای شروع یک ساختمان انتخاب کنید</strong>
                  <p>ساختمان را از پنل منابع انتخاب کنید تا فضای طراحی آن فعال شود.</p>
                </div>
              )}

              {selectedBuildingId && activeFloorItems.length === 0 && activeFloorShapes.length === 0 && (
                <div className="canvas-empty canvas-empty--ready">
                  <div className="canvas-empty__visual">
                    <span>+</span>
                  </div>
                  <strong>پلان آماده طراحی است</strong>
                  <p>با ابزار «اتاق» یا «دیوار» پلان را رسم کنید و سپس بخش‌ها و دوربین‌ها را روی آن قرار دهید.</p>
                </div>
              )}

              <div
                className={`canvas-world layer-${editLayer}`}
                style={{
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                }}
              >
                {/* Spatial drawing layer */}
                {activeFloorShapes.map((shape) => {
                  const isSelected = selectedShapeIds.includes(shape.id) || selectedShapeId === shape.id;

                  if (shape.type === "room") {
                    return (
                      <div
                        key={shape.id}
                        data-map-interactive="true"
                        className={`floor-room ${isSelected ? "is-selected" : ""}`}
                        onMouseDown={(event) => handleShapeMouseDown(event, shape)}
                        style={{
                          left: shape.x,
                          top: shape.y,
                          width: shape.width,
                          height: shape.height,
                        }}
                      >
                        <div className="floor-room__label">
                          <span aria-hidden="true">▭</span>
                          {shape.label}
                        </div>
                        <span className="floor-room__size">
                          {Math.round(shape.width).toLocaleString("fa-IR")} × {Math.round(shape.height).toLocaleString("fa-IR")}
                        </span>
                      </div>
                    );
                  }

                  const isMeasure = shape.type === "measure";
                  return (
                    <div
                      key={shape.id}
                      data-map-interactive="true"
                      className={`floor-line ${isMeasure ? "floor-line--measure" : "floor-line--wall"} ${isSelected ? "is-selected" : ""}`}
                      onMouseDown={(event) => handleShapeMouseDown(event, shape)}
                      style={{
                        left: shape.x,
                        top: shape.y,
                        width: shape.width,
                        height: Math.max(shape.height, isMeasure ? 2 : 8),
                        transform: `rotate(${shape.rotation}deg)`,
                      }}
                    >
                      {isMeasure && (
                        <span className="measure-label">
                          {Math.round(shape.width).toLocaleString("fa-IR")} px
                        </span>
                      )}
                    </div>
                  );
                })}

                {draftShape && (
                  draftShape.type === "room" ? (
                    <div
                      className="floor-room floor-room--draft"
                      style={{
                        left: draftShape.x,
                        top: draftShape.y,
                        width: draftShape.width,
                        height: draftShape.height,
                      }}
                    >
                      <div className="floor-room__label">در حال رسم اتاق</div>
                    </div>
                  ) : (
                    <div
                      className={`floor-line floor-line--draft ${draftShape.type === "measure" ? "floor-line--measure" : "floor-line--wall"}`}
                      style={{
                        left: draftShape.x,
                        top: draftShape.y,
                        width: draftShape.width,
                        height: draftShape.type === "wall" ? 8 : 2,
                        transform: `rotate(${draftShape.rotation}deg)`,
                      }}
                    >
                      {draftShape.type === "measure" && (
                        <span className="measure-label">
                          {Math.round(draftShape.width).toLocaleString("fa-IR")} px
                        </span>
                      )}
                    </div>
                  )
                )}

                {/* Existing system entities */}
                {activeFloorItems.map((item) => {
                  const isSelected = selectedItemIds.includes(item.id) || selectedItemId === item.id;

                  if (item.type === "section") {
                    return (
                      <div
                        key={item.id}
                        data-map-interactive="true"
                        className={`map-section ${isSelected ? "is-selected" : ""} ${layoutLocked ? "is-locked" : ""}`}
                        onMouseDown={(event) => handleMouseDown(event, item, "drag")}
                        style={{
                          left: item.x,
                          top: item.y,
                          width: item.width,
                          height: item.height,
                        }}
                      >
                        <div className="section-chip">
                          <span aria-hidden="true">▦</span>
                          بخش
                        </div>
                        <strong>{item.entityName}</strong>

                        {isSelected && !layoutLocked && (
                          <>
                            <div className="selection-label">انتخاب‌شده</div>
                            <ResizeHandle
                              onMouseDown={(event) => handleMouseDown(event, item, "resize")}
                            />
                          </>
                        )}
                      </div>
                    );
                  }

                  if (item.type === "camera") {
                    return (
                      <div
                        key={item.id}
                        data-map-interactive="true"
                        className={`map-camera ${isSelected ? "is-selected" : ""} ${layoutLocked ? "is-locked" : ""}`}
                        onMouseDown={(event) => handleMouseDown(event, item, "drag")}
                        style={{
                          left: item.x,
                          top: item.y,
                          width: item.width,
                          height: item.height,
                        }}
                      >
                        {showFov && (
                          <div
                            className="camera-fov"
                            style={{
                              width: item.fovRadius * 2,
                              height: item.fovRadius * 2,
                              background: `conic-gradient(from ${
                                item.rotation - item.fovAngle / 2 + 90
                              }deg, rgba(239, 68, 68, 0.28) 0deg, rgba(239, 68, 68, 0.28) ${
                                item.fovAngle
                              }deg, transparent ${item.fovAngle}deg)`,
                            }}
                          />
                        )}

                        <div className="camera-direction" style={{ transform: `translateX(-50%) rotate(${item.rotation}deg)` }}>
                          <i />
                        </div>

                        <div
                          className="camera-body"
                          style={{
                            width: item.width,
                            height: item.height,
                          }}
                        >
                          <span aria-hidden="true">◉</span>
                        </div>

                        <div className="camera-name">{item.entityName}</div>

                        {isSelected && !layoutLocked && (
                          <>
                            <ResizeHandle
                              onMouseDown={(event) => handleMouseDown(event, item, "resize")}
                            />
                            <RotateHandle
                              rotation={item.rotation}
                              radius={item.fovRadius}
                              width={item.width}
                              height={item.height}
                              onMouseDown={(event) => handleMouseDown(event, item, "rotate")}
                            />
                          </>
                        )}
                      </div>
                    );
                  }

                  return null;
                })}
              </div>

              {/* Minimap */}
              <div className="minimap" aria-label="نمای کوچک نقشه">
                <div className="minimap-title">
                  <span>Mini Map</span>
                  <strong>{zoomPercent}%</strong>
                </div>
                <div className="minimap-stage">
                  <div className="minimap-world">
                    {activeFloorShapes.filter((shape) => shape.type === "room").map((shape) => (
                      <span
                        key={shape.id}
                        className="minimap-room"
                        style={{
                          left: shape.x,
                          top: shape.y,
                          width: shape.width,
                          height: shape.height,
                        }}
                      />
                    ))}
                    {activeFloorItems.map((item) => (
                      <span
                        key={item.id}
                        className={`minimap-item minimap-item--${item.type}`}
                        style={{
                          left: item.x,
                          top: item.y,
                          width: Math.max(20, item.width),
                          height: Math.max(20, item.height),
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

              </>
            ) : (
              <div
                className={`scene3d ${isOrbiting ? "is-orbiting" : ""} ${navigation3d === "walk" ? "is-walkthrough" : ""}`}
                onMouseDown={(event) => {
                  if (event.button !== 0) return;
                  setIsOrbiting(true);
                  setOrbitStart({ x: event.clientX, y: event.clientY });
                  setOrbitOrigin(
                    navigation3d === "walk"
                      ? { x: walkPitch, z: walkYaw }
                      : { x: orbitX, z: orbitZ },
                  );
                }}
                onWheel={(event) => {
                  event.preventDefault();
                  setSceneScale((current) =>
                    clampSceneScale(current + (event.deltaY > 0 ? -0.06 : 0.06)),
                  );
                }}
              >
                <div className="scene3d-toolbar" onMouseDown={(event) => event.stopPropagation()}>
                  <div className="scene3d-navmode">
                    <button
                      type="button"
                      className={navigation3d === "orbit" ? "is-active" : ""}
                      onClick={() => setNavigation3d("orbit")}
                    >
                      Orbit
                    </button>
                    <button
                      type="button"
                      className={navigation3d === "walk" ? "is-active" : ""}
                      onClick={() => {
                        setNavigation3d("walk");
                        setWalkPosition({
                          x: buildingOutline.x + buildingOutline.width / 2,
                          y: buildingOutline.y + buildingOutline.height / 2,
                          z: 65,
                        });
                        setWalkYaw(0);
                        setWalkPitch(3);
                      }}
                    >
                      Walk
                    </button>
                  </div>
                  <span className="scene3d-toolbar__separator" />

                  <select
                    className="scene3d-floor-select"
                    value={activeFloorId}
                    onChange={(event) => setActiveFloorId(event.target.value)}
                    aria-label="طبقه فعال"
                  >
                    {buildingFloors
                      .slice()
                      .sort((a, b) => b.level - a.level)
                      .map((floor) => (
                        <option key={floor.id} value={floor.id}>
                          {floor.name}
                        </option>
                      ))}
                  </select>

                  <span className="scene3d-toolbar__separator" />
                  <div className="scene3d-toolbar__group">
                    <button
                      type="button"
                      onClick={() =>
                        navigation3d === "walk"
                          ? setWalkYaw((value) => value - 12)
                          : setOrbitZ((value) => value - 12)
                      }
                    >↶</button>
                    <button
                      type="button"
                      onClick={() =>
                        navigation3d === "walk"
                          ? setWalkYaw((value) => value + 12)
                          : setOrbitZ((value) => value + 12)
                      }
                    >↷</button>
                    <button
                      type="button"
                      onClick={() =>
                        navigation3d === "walk"
                          ? setWalkPitch((value) => Math.min(24, value + 4))
                          : setOrbitX((value) => Math.min(78, value + 5))
                      }
                    >↑</button>
                    <button
                      type="button"
                      onClick={() =>
                        navigation3d === "walk"
                          ? setWalkPitch((value) => Math.max(-24, value - 4))
                          : setOrbitX((value) => Math.max(28, value - 5))
                      }
                    >↓</button>
                  </div>
                  <span className="scene3d-toolbar__separator" />
                  <div className="scene3d-toolbar__group">
                    <button
                      type="button"
                      onClick={() => setSceneScale((value) => clampSceneScale(value - 0.08))}
                    >
                      −
                    </button>
                    <span>{Math.round(sceneScale * 100).toLocaleString("fa-IR")}٪</span>
                    <button
                      type="button"
                      onClick={() => setSceneScale((value) => clampSceneScale(value + 0.08))}
                    >
                      +
                    </button>
                  </div>
                  <span className="scene3d-toolbar__separator" />
                  <label className="height-control">
                    <span>ارتفاع پیش‌فرض</span>
                    <input
                      type="range"
                      min="35"
                      max="130"
                      step="5"
                      value={wallHeight3d}
                      onChange={(event) => setWallHeight3d(Number(event.target.value))}
                    />
                    <strong>{wallHeight3d.toLocaleString("fa-IR")}</strong>
                  </label>
                  <button type="button" className="scene3d-reset" onClick={reset3dView}>
                    نمای پیش‌فرض
                  </button>
                </div>

                <div className="scene3d-help">
                  <strong>{navigation3d === "walk" ? "Walkthrough فعال" : "نمای سه‌بعدی ساختمان"}</strong>
                  <span>
                    {navigation3d === "walk"
                      ? "WASD حرکت • Q/E ارتفاع • Shift حرکت سریع • Drag نگاه"
                      : `Drag چرخش • Wheel زوم • فقط ${activeFloor.name} نمایش داده می‌شود`}
                  </span>
                </div>
                {navigation3d === "walk" && (
                  <div
                    className="walk-controls"
                    onMouseDown={(event) => event.stopPropagation()}
                  >
                    <button
                      type="button"
                      className="walk-controls__forward"
                      onClick={() => {
                        const yaw = (walkYaw * Math.PI) / 180;
                        setWalkPosition((position) => ({
                          ...position,
                          x: position.x + Math.sin(yaw) * 28,
                          y: position.y - Math.cos(yaw) * 28,
                        }));
                      }}
                    >W</button>
                    <button
                      type="button"
                      className="walk-controls__left"
                      onClick={() => {
                        const yaw = (walkYaw * Math.PI) / 180;
                        setWalkPosition((position) => ({
                          ...position,
                          x: position.x - Math.sin(yaw) * 28,
                          y: position.y + Math.cos(yaw) * 28,
                        }));
                      }}
                    >A</button>
                    <button
                      type="button"
                      className="walk-controls__back"
                      onClick={() => {
                        const yaw = (walkYaw * Math.PI) / 180;
                        setWalkPosition((position) => ({
                          ...position,
                          x: position.x - Math.cos(yaw) * 28,
                          y: position.y - Math.sin(yaw) * 28,
                        }));
                      }}
                    >S</button>
                    <button
                      type="button"
                      className="walk-controls__right"
                      onClick={() => {
                        const yaw = (walkYaw * Math.PI) / 180;
                        setWalkPosition((position) => ({
                          ...position,
                          x: position.x + Math.cos(yaw) * 28,
                          y: position.y + Math.sin(yaw) * 28,
                        }));
                      }}
                    >D</button>
                    <button
                      type="button"
                      className="walk-controls__down"
                      onClick={() =>
                        setWalkPosition((position) => ({
                          ...position,
                          z: Math.max(20, position.z - 18),
                        }))
                      }
                    >Q</button>
                    <button
                      type="button"
                      className="walk-controls__up"
                      onClick={() =>
                        setWalkPosition((position) => ({
                          ...position,
                          z: Math.min(220, position.z + 18),
                        }))
                      }
                    >E</button>
                    <div className="walk-controls__position">
                      X {Math.round(walkPosition.x).toLocaleString("fa-IR")} • Y{" "}
                      {Math.round(walkPosition.y).toLocaleString("fa-IR")} • Z{" "}
                      {Math.round(walkPosition.z).toLocaleString("fa-IR")}
                    </div>
                  </div>
                )}

                <div className="scene3d-viewport">
                  <div
                    className="scene3d-world"
                    style={{
                      transform:
                        navigation3d === "walk"
                          ? `translate(-50%, -50%) rotateX(${walkPitch}deg) rotateZ(${-walkYaw}deg) translate3d(${-walkPosition.x}px, ${-walkPosition.y}px, ${-walkPosition.z}px) scale(${sceneScale})`
                          : `translate(-50%, -50%) rotateX(${orbitX}deg) rotateZ(${orbitZ}deg) scale(${sceneScale})`,
                    }}
                  >
                    <div className="building3d-stack">
                      {[activeFloor].map((floor) => {
                          const floorShapesFor3d = floorShapes.filter(
                            (shape) => (shape.floorId ?? DEFAULT_FLOOR_ID) === floor.id,
                          );
                          const floorItemsFor3d = mapItems.filter(
                            (item) => (item.floorId ?? DEFAULT_FLOOR_ID) === floor.id,
                          );
                          const isActiveFloor = true;

                          return (
                            <div
                              key={floor.id}
                              className={`building-floor3d ${isActiveFloor ? "is-active" : ""}`}
                              style={{
                                transform: "translateZ(0px)",
                                opacity: 1,
                              }}
                            >
                              <div
                                className="building-floor-shell"
                                style={{
                                  left: buildingOutline.x,
                                  top: buildingOutline.y,
                                  width: buildingOutline.width,
                                  height: buildingOutline.height,
                                  ["--building-floor-h" as string]: `${Math.min(
                                    floor.height * 0.34,
                                    110,
                                  )}px`,
                                }}
                              >
                                <div className="building-floor-shell__front" />
                                <div className="building-floor-shell__back" />
                                <div className="building-floor-shell__left" />
                                <div className="building-floor-shell__right" />
                              </div>

                              <div
                                className="scene3d-floor"
                                style={{
                                  left: buildingOutline.x,
                                  top: buildingOutline.y,
                                  width: buildingOutline.width,
                                  height: buildingOutline.height,
                                }}
                              >
                                <div className="scene3d-grid" />
                                <div className="floor3d-nameplate">
                                  <span>{selectedBuilding?.name ?? "ساختمان"}</span>
                                  <strong>{floor.name}</strong>
                                </div>
                              </div>

                              {floorShapesFor3d
                                .filter((shape) => shape.type === "room")
                                .map((room) => (
                                  <div
                                    key={room.id}
                                    className="room3d"
                                    style={{
                                      left: room.x,
                                      top: room.y,
                                      width: room.width,
                                      height: room.height,
                                      ["--room-h" as string]: `${Math.min(
                                        floor.height * 0.34,
                                        105,
                                      )}px`,
                                    }}
                                  >
                                    <div className="room3d-top">
                                      <span>{room.label}</span>
                                    </div>
                                    <div className="room3d-wall room3d-wall--front" />
                                    <div className="room3d-wall room3d-wall--back" />
                                    <div className="room3d-wall room3d-wall--left" />
                                    <div className="room3d-wall room3d-wall--right" />
                                  </div>
                                ))}

                              {floorShapesFor3d
                                .filter((shape) => shape.type === "wall")
                                .map((wall) => {
                                  const effectiveWallHeight = wall.wallHeight ?? wallHeight3d;
                                  return (
                                    <div
                                      key={wall.id}
                                      className="wall3d"
                                      style={{
                                        left: wall.x,
                                        top: wall.y,
                                        width: wall.width,
                                        height: 8,
                                        transform: `rotate(${wall.rotation}deg) translateZ(${effectiveWallHeight / 2}px)`,
                                        ["--wall-h" as string]: `${effectiveWallHeight}px`,
                                      }}
                                    />
                                  );
                                })}

                              {floorItemsFor3d
                                .filter((item) => item.type === "section")
                                .map((item) => (
                                  <div
                                    key={item.id}
                                    className="section3d"
                                    style={{
                                      left: item.x,
                                      top: item.y,
                                      width: Math.max(item.width, 60),
                                      height: Math.max(item.height, 44),
                                    }}
                                  >
                                    <span>▦</span>
                                    <strong>{item.entityName}</strong>
                                  </div>
                                ))}

                              {floorItemsFor3d
                                .filter((item) => item.type === "camera")
                                .map((item) => (
                                  <div
                                    key={item.id}
                                    className="camera3d"
                                    onMouseDown={(event) => {
                                      event.stopPropagation();
                                      setSelectedEquipmentId(null);
                                      setSelectedShapeId(null);
                                      setSelectedItemId(item.id);
                                      setActiveFloorId(floor.id);
                                      setEditLayer("equipment");
                                    }}
                                    style={{
                                      left: item.x,
                                      top: item.y,
                                      transform: `translate(-50%, -50%) translateZ(32px) rotateZ(${item.rotation}deg)`,
                                    }}
                                    title={`${item.entityName} — برای انتخاب کلیک کنید`}
                                  >
                                    <div className="camera3d-pole" />
                                    <div className="camera3d-head">
                                      <span>●</span>
                                      <i />
                                    </div>
                                    {showFov && (() => {
                                      const halfFovWidth = Math.max(
                                        18,
                                        item.fovRadius *
                                          Math.tan((item.fovAngle * Math.PI) / 360),
                                      );

                                      return (
                                        <div
                                          className="camera3d-fov"
                                          style={{
                                            width: item.fovRadius,
                                            height: halfFovWidth * 2,
                                          }}
                                        />
                                      );
                                    })()}
                                    <div className="camera3d-label">{item.entityName}</div>
                                  </div>
                                ))}


                            </div>
                          );
                        })}
                    </div>
                  </div>
                </div>

                <div className="scene3d-legend" onMouseDown={(event) => event.stopPropagation()}>
                  <span><i className="legend-room" /> اتاق‌ها</span>
                  <span><i className="legend-section" /> بخش‌ها</span>
                  <span><i className="legend-camera" /> دوربین‌ها</span>
                  <span>{activeFloor.name}</span>
                  <span>
                    {activeFloorShapes
                      .filter((shape) => shape.type === "room")
                      .length.toLocaleString("fa-IR")} اتاق
                  </span>
                </div>
              </div>
            )}

            <footer className="workspace-status">
              <div className="status-group">
                <span><i className="status-color status-color--section" /> {sectionCountOnMap.toLocaleString("fa-IR")} بخش</span>
                <span><i className="status-color status-color--camera" /> {cameraCountOnMap.toLocaleString("fa-IR")} دوربین</span>
                <span><i className="status-color status-color--room" /> {activeFloorShapes.filter((shape) => shape.type === "room").length.toLocaleString("fa-IR")} اتاق</span>
                <span>{activeFloor.name}</span>
                <span>{snapToGrid ? "Snap روشن" : "Snap خاموش"}</span>
              </div>

              <div className="status-hint">
                {viewMode === "3d"
                  ? "نمای سه‌بعدی از همان پلان ۲بعدی ساخته شده است؛ برای ویرایش دقیق به 2D برگردید."
                  : selectedItem
                  ? `${selectedItem.entityName} انتخاب شده است`
                  : selectedShape
                    ? `${selectedShape.label} انتخاب شده است`
                    : activeTool === "room"
                      ? "برای رسم اتاق کلیک و درگ کنید"
                      : activeTool === "wall"
                        ? "برای رسم دیوار کلیک و درگ کنید"
                        : activeTool === "measure"
                          ? "برای اندازه‌گیری فاصله کلیک و درگ کنید"
                          : activeTool === "pan"
                            ? "برای جابه‌جایی نقشه درگ کنید"
                            : "برای انتخاب، روی یکی از آیتم‌های نقشه کلیک کنید"}
              </div>
            </footer>
              </>
            )}
          </main>

          {/* Inspector */}
          <InspectorPanel
            selectedItem={selectedItem}
            selectedShape={selectedShape}
            selectedCamera={selectedCamera}
            editLayer={editLayer}
            floorShapes={activeFloorShapes}
            selectedShapeId={selectedShapeId}
            setFloorShapes={setFloorShapes}
            wallHeight3d={wallHeight3d}
            onSelectFloorLayer={selectFloorLayer}
            onRemoveShape={removeSelectedShape}
            onCameraSizeChange={setSelectedCameraSize}
            onOpenLiveCamera={openLiveCamera}
            onRemoveItem={removeSelectedItem}
          />
        </div>

        {liveCamera && (
          <LiveCameraPreview
            camera={liveCamera}
            onClose={() => setLiveCameraId(null)}
          />
        )}

        {pendingRoomDraft && (
          <RoomNameDialog
            draft={pendingRoomDraft}
            name={roomNameValue}
            onNameChange={setRoomNameValue}
            onConfirm={confirmRoomName}
            onCancel={cancelRoomName}
          />
        )}
        </div>

        <VisualMapStyles />
      </div>
    </Layout>
  );
}
