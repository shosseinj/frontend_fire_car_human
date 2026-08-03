export interface PaginatedResponse<T> {
  items: T[];
  count: number;
  total: number;
  /** True only when the backend supplied count/total in the body or header. */
  totalKnown?: boolean;
}

/**
 * Frontend-normalized building shape. The current backend returns
 * created_at/updated_at; adapters keep the existing UI field names stable.
 */
export interface BuildingResponse {
  id: number;
  name: string;
  address: string | null;
  description: string | null;
  is_active: boolean;
  created_at_utc: string;
  updated_at_utc: string | null;
}

export interface BuildingCreateRequest {
  name: string;
  address?: string | null;
  description?: string | null;
  is_active?: boolean;
}

export interface BuildingUpdateRequest {
  name?: string;
  address?: string | null;
  description?: string | null;
  is_active?: boolean;
}

/** Frontend-normalized section shape (backend field section_name). */
export interface SectionResponse {
  id: number;
  building_id: number | null;
  name: string;
  floor: string | null;
  description: string | null;
  is_active: boolean;
  created_at_utc: string;
  updated_at_utc: string | null;
}

export interface SectionCreateRequest {
  section_name: string;
  building_id: number;
  floor?: string | null;
  description?: string | null;
  is_active?: boolean;
}

export interface SectionUpdateRequest {
  section_name?: string;
  building_id?: number | null;
  floor?: string | null;
  description?: string | null;
  is_active?: boolean;
}

/**
 * Frontend-normalized room shape. The backend currently omits section_id from
 * RoomResponse, so the adapter preserves null when that relation is unavailable.
 */
export interface RoomResponse {
  id: number;
  camera_id: number | null;
  section_id: number | null;
  name: string;
  room_number: string | null;
  room_type: string | null;
  description: string | null;
  polygon_json: string | null;
  is_active: boolean;
  created_at_utc: string;
  updated_at_utc: string | null;
}

export interface RoomCreateRequest {
  room_name: string;
  camera_id: number;
  room_number?: string | null;
  room_type?: string | null;
  description?: string | null;
  is_active?: boolean;
  polygon_points?: number[][] | null;
}

/** Strict PATCH /rooms/{id} contract. Camera and room name are immutable here. */
export interface RoomUpdateRequest {
  room_number?: string | null;
  room_type?: string | null;
  description?: string | null;
  is_active?: boolean;
  polygon_points?: number[][] | null;
}

/** Legacy PUT contract kept by the backend for editing the room name. */
export interface RoomPutRequest extends RoomUpdateRequest {
  room_name?: string;
}

export interface PersonnelRoomAccessRecord {
  personnel_id: number;
  granted_at_utc: string;
  granted_by: string | null;
}

export interface Point {
  x: number;
  y: number;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const stringOrNull = (value: unknown): string | null =>
  typeof value === "string" ? value : null;

const integerOrNull = (value: unknown): number | null =>
  typeof value === "number" && Number.isInteger(value) ? value : null;

const booleanOrDefault = (value: unknown, fallback = true): boolean =>
  typeof value === "boolean" ? value : fallback;

export const parseBuildingResponse = (value: unknown): BuildingResponse | null => {
  if (!isRecord(value) || !Number.isInteger(value.id) || typeof value.name !== "string") return null;
  const createdAt = typeof value.created_at === "string"
    ? value.created_at
    : typeof value.created_at_utc === "string"
      ? value.created_at_utc
      : null;
  if (!createdAt) return null;
  return {
    id: value.id as number,
    name: value.name,
    address: stringOrNull(value.address),
    description: stringOrNull(value.description),
    is_active: booleanOrDefault(value.is_active),
    created_at_utc: createdAt,
    updated_at_utc: stringOrNull(value.updated_at) ?? stringOrNull(value.updated_at_utc),
  };
};

export const parseSectionResponse = (value: unknown): SectionResponse | null => {
  if (!isRecord(value) || !Number.isInteger(value.id)) return null;
  const name = typeof value.section_name === "string"
    ? value.section_name
    : typeof value.name === "string"
      ? value.name
      : null;
  const createdAt = typeof value.created_at === "string"
    ? value.created_at
    : typeof value.created_at_utc === "string"
      ? value.created_at_utc
      : null;
  if (!name || !createdAt) return null;
  return {
    id: value.id as number,
    building_id: integerOrNull(value.building_id),
    name,
    floor: stringOrNull(value.floor),
    description: stringOrNull(value.description),
    is_active: booleanOrDefault(value.is_active),
    created_at_utc: createdAt,
    updated_at_utc: stringOrNull(value.updated_at) ?? stringOrNull(value.updated_at_utc),
  };
};

export const parseRoomResponse = (value: unknown): RoomResponse | null => {
  if (!isRecord(value) || !Number.isInteger(value.id)) return null;
  const name = typeof value.room_name === "string"
    ? value.room_name
    : typeof value.name === "string"
      ? value.name
      : null;
  const createdAt = typeof value.created_at === "string"
    ? value.created_at
    : typeof value.created_at_utc === "string"
      ? value.created_at_utc
      : null;
  if (!name || !createdAt) return null;
  const polygon = Array.isArray(value.polygon_points)
    ? JSON.stringify(value.polygon_points)
    : stringOrNull(value.polygon_json);
  return {
    id: value.id as number,
    camera_id: integerOrNull(value.camera_id),
    section_id: integerOrNull(value.section_id),
    name,
    room_number: stringOrNull(value.room_number),
    room_type: stringOrNull(value.room_type),
    description: stringOrNull(value.description),
    polygon_json: polygon,
    is_active: booleanOrDefault(value.is_active),
    created_at_utc: createdAt,
    updated_at_utc: stringOrNull(value.updated_at) ?? stringOrNull(value.updated_at_utc),
  };
};

export const isBuildingResponse = (value: unknown): value is BuildingResponse =>
  parseBuildingResponse(value) !== null;

export const isSectionResponse = (value: unknown): value is SectionResponse =>
  parseSectionResponse(value) !== null;

export const isRoomResponse = (value: unknown): value is RoomResponse =>
  parseRoomResponse(value) !== null;

export const isPersonnelRoomAccessRecord = (
  value: unknown,
): value is PersonnelRoomAccessRecord =>
  isRecord(value) &&
  typeof value.personnel_id === "number" &&
  Number.isInteger(value.personnel_id) &&
  typeof value.granted_at_utc === "string" &&
  (value.granted_by === null || typeof value.granted_by === "string");
