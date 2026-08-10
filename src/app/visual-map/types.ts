export type Building = {
  id: number;
  name: string;
  address: string | null;
};

export type Section = {
  id: number;
  section_name: string;
  building_id: number;
};

export type Camera = {
  id: number;
  camera_name: string;
  source_id: string;
};

export type MapItemType = "section" | "camera";
export type EditorTool = "select" | "pan" | "room" | "wall" | "measure";
export type FloorShapeType = "room" | "wall" | "measure";
export type EditLayer = "all" | "floor" | "equipment";
export type ViewMode = "2d" | "3d";
export type WorkspaceMode = "overview" | "floor";

export type FloorShape = {
  id: string;
  type: FloorShapeType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  label: string;
  floorId?: string;
  wallHeight?: number;
};

export type BuildingFloor = {
  id: string;
  name: string;
  level: number;
  elevation: number;
  height: number;
};

export type SpatialEquipmentKind =
  | "door"
  | "window"
  | "desk"
  | "rack"
  | "monitor"
  | "access"
  | "extinguisher"
  | "smoke"
  | "stairs"
  | "elevator";

export type SpatialEquipment = {
  id: string;
  kind: SpatialEquipmentKind;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  label: string;
  floorId: string;
};

export type SelectionMarqueeState = {
  startLocalX: number;
  startLocalY: number;
  currentLocalX: number;
  currentLocalY: number;
  startWorldX: number;
  startWorldY: number;
  currentWorldX: number;
  currentWorldY: number;
  additive: boolean;
  baseItemIds: string[];
  baseShapeIds: string[];
};

export type DrawingDraft = {
  type: FloorShapeType;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
};

export type MapItem = {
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
  floorId?: string;
};

export const DEFAULT_FLOOR_ID = "floor-ground";
