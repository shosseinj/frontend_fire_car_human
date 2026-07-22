export type ModelExportState = "queued" | "running" | "succeeded" | "failed";
export type ModelSourceType = "detection" | "recognition" | "fire_smoke" | "plate";
export type ModelExportFormat = "onnx" | "engine";
export type ModelPrecision = "fp_16" | "fp_32";

export type ModelExportRequest = {
  name: string;
  source_type: ModelSourceType;
  model_family: "auto" | "yolo";
  task: "auto" | "detect";
  format: ModelExportFormat;
  imgsz: number | [number, number];
  batch: number;
  dynamic: boolean;
  precision: ModelPrecision;
  device: string;
  workspace: number | null;
  opset: number | null;
  simplify: boolean;
  nms: boolean;
  end2end: boolean | null;
  verbose: boolean;
  overwrite: boolean;
  write_manifest: boolean;
};

export type ModelExportArtifact = {
  format: ModelExportFormat;
  path: string;
  filename: string;
  size_bytes: number;
  sha256: string;
};

export type ModelExportResult = {
  original_upload_filename: string | null;
  output_directory: string;
  model_family: "auto" | "yolo";
  task: "auto" | "detect";
  requested_dynamic: boolean;
  effective_dynamic: boolean;
  precision: ModelPrecision;
  artifacts: ModelExportArtifact[];
  manifest_path: string | null;
  elapsed_seconds: number;
};

export type ModelExportJob = {
  id: number;
  source_type: ModelSourceType;
  state: ModelExportState;
  uploaded_filename: string;
  output_filename: string;
  request: ModelExportRequest;
  result: ModelExportResult | null;
  file_path: string | null;
  error: string | null;
  created_at: string;
  started_at: string | null;
  finished_at: string | null;
  created_by: number | null;
};

export type ModelExportListResponse = {
  total: number;
  items: ModelExportJob[];
};

export type PlateFormat = "standard" | "motorcycle" | "diplomatic" | "temporary" | "free_zone" | "historical";
export type PlateUsageType =
  | "personal"
  | "taxi"
  | "public_transport"
  | "government"
  | "police"
  | "military"
  | "diplomatic"
  | "temporary"
  | "free_zone"
  | "historical"
  | "agricultural"
  | "other";
export type VehicleType =
  | "sedan"
  | "hatchback"
  | "suv"
  | "pickup"
  | "van"
  | "minibus"
  | "bus"
  | "truck"
  | "motorcycle"
  | "agricultural"
  | "construction"
  | "other";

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
  created_at: string;
  updated_at: string;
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
  camera_id: number;
  confidence: number | null;
  direction: PlateLogDirection;
  source_type: PlateLogSourceType;
  snapshot_path: string | null;
  plate_crop_path: string | null;
  notes: string | null;
};

export type PlateLog = PlateLogPayload & {
  id: number;
  is_verified: boolean;
  created_by_user_id: number | null;
  verified_by_user_id: number | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
};

export type CameraOption = {
  id: number;
  camera_name?: string | null;
  name?: string | null;
};

export type FireLogHazardType = "fire" | "smoke" | "fire_and_smoke";
export type FireLogSeverity = "low" | "medium" | "high";

export type FireLogPayload = {
  detection_time: string;
  camera_id: number;
  hazard_type: FireLogHazardType;
  severity: FireLogSeverity;
  confidence: number | null;
  snapshot_url: string | null;
  video_url: string | null;
  thumbnail_url: string | null;
};

export type FireLog = FireLogPayload & {
  id: number;
  created_at: string;
  updated_at: string;
};

export type FireLogListFilters = {
  camera_id?: number;
  hazard_type?: FireLogHazardType;
  severity?: FireLogSeverity;
  detected_from?: string;
  detected_to?: string;
  skip?: number;
  limit?: number;
};
