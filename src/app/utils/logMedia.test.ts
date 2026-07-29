import { describe, expect, it } from "vitest";
import {
  humanLogBodyUrl,
  humanLogEventVideo,
  humanLogFaceUrl,
  humanLogFaceVideo,
  humanLogSnapshotUrl,
  logFaceVideoUrl,
  logSnapshotUrl,
  logVideoUrl,
  resolveMediaPath,
  withMediaVersion,
} from "./logMedia";

describe("withMediaVersion", () => {
  it("adds a deterministic version to HTTP media URLs", () => {
    expect(withMediaVersion("https://example.test/image.jpg", "2026-07-14T10:00:00Z")).toBe(
      "https://example.test/image.jpg?v=2026-07-14T10%3A00%3A00Z",
    );
  });

  it("preserves existing query strings and ignores data URLs", () => {
    expect(withMediaVersion("/image.jpg?size=small", 42)).toBe("/image.jpg?size=small&v=42");
    expect(withMediaVersion("data:image/jpeg;base64,abc", 42)).toBe(
      "data:image/jpeg;base64,abc",
    );
  });
});

describe("human detection-log media", () => {
  it("treats unknown_faces_path as the face-focused video", () => {
    const log = {
      id: 15,
      unknown_faces_path: "/api/v1/logs/15/face-video",
      face_video_status: "ready",
    };

    expect(humanLogFaceVideo(log)).toMatchObject({ status: "ready" });
    expect(humanLogFaceVideo(log).src).toContain("%2Fapi%2Fv1%2Flogs%2F15%2Fface-video");
    expect(logFaceVideoUrl(log)).toContain("%2Fapi%2Fv1%2Flogs%2F15%2Fface-video");
    expect(humanLogFaceUrl(log)).toBeNull();
    expect(humanLogBodyUrl(log)).toBeNull();
    expect(humanLogSnapshotUrl(log)).toBeNull();
  });

  it("does not expose unsupported reference or legacy image fields in the human gallery", () => {
    const legacyOnly = {
      id: 15,
      reference_image_url: "/api/obsolete/reference",
      face_image_path: "/tmp/face.jpg",
      body_image_path: "/tmp/body.jpg",
      snapshot_path: "/tmp/snapshot.jpg",
    };

    expect(humanLogFaceUrl(legacyOnly)).toBeNull();
    expect(humanLogBodyUrl(legacyOnly)).toBeNull();
    expect(humanLogSnapshotUrl(legacyOnly)).toBeNull();
  });

  it("derives canonical event and face-video endpoints only when status is ready", () => {
    const event = humanLogEventVideo({ id: 22, video_status: "ready" });
    const face = humanLogFaceVideo({ id: 22, face_video_status: "ready" });

    expect(event.status).toBe("ready");
    expect(event.src).toContain("%2Fapi%2Fv1%2Flogs%2F22%2Fvideo");
    expect(face.status).toBe("ready");
    expect(face.src).toContain("%2Fapi%2Fv1%2Flogs%2F22%2Fface-video");
  });

  it("returns a processing state without creating a broken video source", () => {
    expect(humanLogEventVideo({ id: 22, video_status: "writing" })).toEqual({
      status: "writing",
      src: null,
    });
    expect(humanLogFaceVideo({ id: 22, face_video_status: "writing" })).toEqual({
      status: "writing",
      src: null,
    });
  });


  it("keeps shared fire and plate media fallbacks available", () => {
    expect(logSnapshotUrl({ id: 31, snapshot_path: "/media/fire-event.jpg" })).toContain(
      "%2Fmedia%2Ffire-event.jpg",
    );
    expect(logVideoUrl({ id: 31, video_path: "/media/event.mp4" })).toContain(
      "%2Fmedia%2Fevent.mp4",
    );
  });

  it("rejects backend-local filesystem paths", () => {
    expect(resolveMediaPath("/mnt/private/face.jpg")).toBeNull();
    expect(resolveMediaPath("C:\\private\\face.jpg")).toBeNull();
  });
});
