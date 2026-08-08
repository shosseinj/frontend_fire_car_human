export type ModelExportState = "queued" | "running" | "completed" | "completed_with_fallback" | "failed";
export type ModelSourceType = "fire_smoke" | "vehicle_detector" | "plate_detector";

export type ModelExportOptions = {
  imgsz: number;
  batch: number;
  workspace: number;
  half: boolean;
  dynamic: boolean;
  device: string;
  create_onnx_fallback: boolean;
  overwrite: boolean;
  timeout_seconds: number;
  select_when_ready: boolean;
};

export type ModelExportError = {
  format: string;
  error: string;
};

export type ModelExportJob = {
  job_id: string;
  role: ModelSourceType;
  source_model: string;
  output_directory: string;
  status: ModelExportState;
  created_at_utc: string;
  updated_at_utc: string;
  options: ModelExportOptions;
  artifacts: string[];
  artifact_urls: string[];
  errors: ModelExportError[];
  status_url: string;
};

export type PlateFormat = "standard" | "motorcycle" | "diplomatic" | "temporary" | "free_zone" | "historical";
export type PlateUsageType = "personal" | "taxi" | "public_transport" | "government" | "police" | "military" | "diplomatic" | "temporary" | "free_zone" | "historical" | "agricultural" | "other";
export type VehicleType = "sedan" | "hatchback" | "suv" | "pickup" | "van" | "minibus" | "bus" | "truck" | "motorcycle" | "agricultural" | "construction" | "other";

export type CarPlatePayload = {
  left_digits: string;
  plate_alphabet: string;
  right_digits: string;
  iran_code: string;
  plate_format: PlateFormat;
  usage_type: PlateUsageType;
  vehicle_type: VehicleType;
  owner_name: string;
  owner_phone: string;
  color: string | null;
  brand: string | null;
  model: string | null;
  manufacture_year: number | null;
  description: string | null;
  is_active: boolean;
};

export type CarPlate = CarPlatePayload & {
  id: number;
  created_at_utc: string | null;
  updated_at_utc: string | null;
  deleted_at_utc: string | null;
  /** UI compatibility aliases normalized by the API service. */
  created_at: string | null;
  updated_at: string | null;
  deleted_at: string | null;
  created_by: number | null;
  updated_by: number | null;
  formatted_plate: string;
  normalized_plate: string;
};

export type PlateLogDirection = "entry" | "exit" | "unknown";
export type PlateLogSourceType = "camera" | "manual";

export type PlateLogPayload = {
  plate_id: number | null;
  plate_full_number: string;
  raw_plate_text: string | null;
  detection_time: string;
  camera_id: string;
  confidence: number | null;
  direction: PlateLogDirection;
  source_type: PlateLogSourceType;
  snapshot_path: string | null;
  video_url?: string | null;
  plate_crop_path: string | null;
  notes: string | null;
};

export type PlateLog = PlateLogPayload & {
  id: number;
  /** Canonical plate number returned by the current Plate Logs backend. */
  plate_number?: string | null;
  /** Current backend media aliases retained alongside legacy frontend fields. */
  snapshot_thumbnail?: string | null;
  snap_shot_url?: string | null;
  snapshot_url?: string | null;
  snapshot_image_url?: string | null;
  snapshot_image?: string | null;
  video_path?: string | null;
  is_verified: boolean;
  created_by_user_id: number | null;
  verified_by_user_id: number | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
};

export type CameraOption = {
  id: number;
  source_uri: string;
  source_id: string;
  camera_name?: string | null;
  name?: string | null;
};

export type FireLogHazardType = "fire" | "smoke" | "fire_smoke";
export type FireLogSeverity = "low" | "medium" | "high";

export type FireLogPayload = {
  detection_time: string;
  camera_id: string;
  hazard_type: FireLogHazardType;
  severity: FireLogSeverity;
  fire_confidence: number | null;
  smoke_confidence: number | null;
  snapshot_url: string | null;
  video_url: string | null;
};

export type FireLog = FireLogPayload & {
  id: number;
  camera?: string;
  time?: string;
  incident_id?: string | null;
  fire_count?: number;
  smoke_count?: number;
  window_seconds?: number;
  details?: Record<string, unknown>;
  confidence?: number | null;
  created_at: string;
  updated_at: string;
};

export type FireLogListFilters = {
  camera_id?: string;
  hazard_type?: FireLogHazardType;
  severity?: FireLogSeverity;
  detected_from?: string;
  detected_to?: string;
  skip?: number;
  limit?: number;
};
