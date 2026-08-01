import { beforeEach, describe, expect, it } from "vitest";
import { getDetectionSnapshot, resetDetectionStoreForTests } from "./detectionStore";
import { applyRecentDetectionsEvent } from "./recentDetectionsSync";
import type { BroadcastDetectionSummary, RecentDetectionsEvent } from "../../services/websocketManager";

const detection = (id: number): BroadcastDetectionSummary => ({
  id,
  person: `person-${id}`,
  area: "Room A",
  confidence: 0.9,
  detection_time: `2026-08-01T10:${String(id % 60).padStart(2, "0")}:00Z`,
  classification: "known",
});

const event = (
  detections: BroadcastDetectionSummary[],
  overrides: Partial<RecentDetectionsEvent> = {},
): RecentDetectionsEvent => ({
  type: "recent_detections",
  detections,
  count: detections.length,
  limit: 50,
  reason: null,
  updated_log_id: null,
  ...overrides,
});

describe("recent detection event synchronization", () => {
  beforeEach(() => resetDetectionStoreForTests());

  it("keeps the initial 50-item snapshot when a one-item log_created event arrives", () => {
    applyRecentDetectionsEvent(event(Array.from({ length: 50 }, (_, index) => detection(index + 1))));

    applyRecentDetectionsEvent(
      event([detection(51)], {
        count: 1,
        reason: "log_created",
        updated_log_id: 51,
      }),
    );

    const ids = getDetectionSnapshot().map((item) => item.id);
    expect(ids).toHaveLength(50);
    expect(ids).toContain(51);
    expect(ids).not.toContain(1);
  });

  it("still replaces the list for a normal authoritative snapshot", () => {
    applyRecentDetectionsEvent(event([detection(1), detection(2)]));
    applyRecentDetectionsEvent(event([detection(3)]));

    expect(getDetectionSnapshot().map((item) => item.id)).toEqual([3]);
  });
});
