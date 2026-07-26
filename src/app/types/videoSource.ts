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
  metadata: Record<string, unknown>;
  /** Credential-safe URI returned by GET /api/v1/sources, for display only. */
  display_source_uri: string;
  /** Real source URI restored from GET /api/v1/sources/preview-config. */
  source_uri: string;
  /** Runtime/WebSocket source key. Always uses the real, unredacted URI. */
  source_id: string;
}
