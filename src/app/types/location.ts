export interface PaginatedResponse<T> {
  items: T[];
  count: number;
  total: number;
}

export interface BuildingResponse {
  id: number;
  name: string;
  address: string | null;
  description: string | null;
  created_at_utc: string;
  updated_at_utc: string;
}

export interface BuildingCreateRequest {
  name: string;
  address?: string | null;
  description?: string | null;
}

export interface BuildingUpdateRequest {
  name?: string;
  address?: string | null;
  description?: string | null;
}

export interface SectionResponse {
  id: number;
  building_id: number | null;
  name: string;
  description: string | null;
  created_at_utc: string;
  updated_at_utc: string;
}

export interface SectionCreateRequest {
  name: string;
  building_id?: number | null;
  description?: string | null;
}

export interface SectionUpdateRequest {
  name?: string;
  building_id?: number | null;
  description?: string | null;
}

export interface RoomResponse {
  id: number;
  section_id: number | null;
  name: string;
  description: string | null;
  polygon_json: string | null;
  created_at_utc: string;
  updated_at_utc: string;
}

export interface RoomCreateRequest {
  name: string;
  section_id?: number | null;
  description?: string | null;
  polygon_json?: string | null;
}

export interface RoomUpdateRequest {
  name?: string;
  section_id?: number | null;
  description?: string | null;
  polygon_json?: string | null;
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

const isNullableString = (value: unknown): value is string | null =>
  value === null || typeof value === "string";

export const isBuildingResponse = (value: unknown): value is BuildingResponse =>
  isRecord(value) &&
  typeof value.id === "number" &&
  Number.isInteger(value.id) &&
  typeof value.name === "string" &&
  isNullableString(value.address) &&
  isNullableString(value.description) &&
  typeof value.created_at_utc === "string" &&
  typeof value.updated_at_utc === "string";

export const isSectionResponse = (value: unknown): value is SectionResponse =>
  isRecord(value) &&
  typeof value.id === "number" &&
  Number.isInteger(value.id) &&
  (value.building_id === null ||
    (typeof value.building_id === "number" && Number.isInteger(value.building_id))) &&
  typeof value.name === "string" &&
  isNullableString(value.description) &&
  typeof value.created_at_utc === "string" &&
  typeof value.updated_at_utc === "string";

export const isRoomResponse = (value: unknown): value is RoomResponse =>
  isRecord(value) &&
  typeof value.id === "number" &&
  Number.isInteger(value.id) &&
  (value.section_id === null ||
    (typeof value.section_id === "number" && Number.isInteger(value.section_id))) &&
  typeof value.name === "string" &&
  isNullableString(value.description) &&
  isNullableString(value.polygon_json) &&
  typeof value.created_at_utc === "string" &&
  typeof value.updated_at_utc === "string";

export const isPersonnelRoomAccessRecord = (
  value: unknown,
): value is PersonnelRoomAccessRecord =>
  isRecord(value) &&
  typeof value.personnel_id === "number" &&
  Number.isInteger(value.personnel_id) &&
  typeof value.granted_at_utc === "string" &&
  (value.granted_by === null || typeof value.granted_by === "string");
