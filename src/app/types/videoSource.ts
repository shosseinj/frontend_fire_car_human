import type { CameraTask } from "./camera";

export type SourceVideoType = "rtsp" | "static_video";

export interface SourceVideoRecord {
  /** Numeric database id from GET /api/v1/sources. */
  id: number;
  name: string;
  enabled: boolean;
  tasks: CameraTask[];
  frame_width: number;
  frame_height: number;
  source_type: SourceVideoType;
  static_video_id: number | null;
  room_id: number | null;
  fps: number | null;
  loop: boolean;
  counts_for_attendance: boolean;
  draw_human: boolean;
  draw_zone: boolean;
  draw_fire: boolean;
  draw_smoke: boolean;
  draw_vehicle: boolean;
  draw_plate: boolean;
  fire_confidence: number | null;
  smoke_confidence: number | null;
  plate_confidence: number | null;
  plate_iou: number | null;
  vehicle_confidence: number | null;
  vehicle_iou: number | null;
  face_human_confidence: number | null;
  face_detection_confidence: number | null;
  face_recognition_threshold: number | null;
  metadata: Record<string, unknown>;
  /** Credential-safe URI returned by GET /api/v1/sources, for display only. */
  display_source_uri: string;
  /** Real source URI restored from GET /api/v1/sources/preview-config. */
  source_uri: string;
  /** Runtime/WebSocket source key. Always uses the real, unredacted URI. */
  source_id: string;
}
