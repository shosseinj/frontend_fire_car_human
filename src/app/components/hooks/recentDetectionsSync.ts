import type { RecentDetectionsEvent } from "../../services/websocketManager";
import { normalizeDetectionPayloadList } from "./detectionPayload";
import {
  mergeRecentDetections,
  replaceRecentDetections,
  setRecentDetectionsLimit,
} from "./detectionStore";

/**
 * Apply the backend WebSocket contract exactly as dashboard.html does:
 * messages without a reason are complete snapshots, while messages with a
 * reason (for example log_created or log_updated) are incremental upserts.
 */
export const applyRecentDetectionsEvent = (event: RecentDetectionsEvent) => {
  setRecentDetectionsLimit(event.limit);
  const normalized = normalizeDetectionPayloadList(event.detections);
  const isIncremental = Boolean(event.reason);

  if (isIncremental) {
    mergeRecentDetections(normalized, {
      mutationRefreshLogId:
        event.reason === "log_updated" ? event.updated_log_id : null,
    });
    return;
  }

  replaceRecentDetections(normalized);
};
