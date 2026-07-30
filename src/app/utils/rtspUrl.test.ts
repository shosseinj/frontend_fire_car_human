import { describe, expect, it } from "vitest";
import {
  buildRtspUrl,
  emptyRtspConnectionFields,
  maskRtspUrl,
  parseRtspUrl,
  validateRtspConnectionFields,
} from "./rtspUrl";

describe("RTSP URL builder", () => {
  it("builds one encoded RTSP URL from separate fields", () => {
    expect(
      buildRtspUrl({
        protocol: "rtsp",
        username: "admin user",
        password: "p@ss word",
        host: "192.168.1.20",
        port: "554",
        path: "/Streaming/Channels/101",
        query: "transport=tcp&quality=main",
      }),
    ).toBe(
      "rtsp://admin%20user:p%40ss%20word@192.168.1.20:554/Streaming/Channels/101?transport=tcp&quality=main",
    );
  });

  it("supports IPv6 hosts and optional credentials", () => {
    expect(
      buildRtspUrl({
        ...emptyRtspConnectionFields(),
        host: "2001:db8::10",
        port: "8554",
        path: "live",
      }),
    ).toBe("rtsp://[2001:db8::10]:8554/live");
  });

  it("hydrates every editable field from an existing RTSP URL", () => {
    expect(
      parseRtspUrl(
        "rtsps://admin%20user:p%40ss@camera.example.com:8554/Streaming/Channels/101?transport=tcp",
      ),
    ).toEqual({
      protocol: "rtsps",
      username: "admin user",
      password: "p@ss",
      host: "camera.example.com",
      port: "8554",
      path: "Streaming/Channels/101",
      query: "transport=tcp",
    });
  });

  it("validates host, credentials, and port", () => {
    expect(
      validateRtspConnectionFields({
        ...emptyRtspConnectionFields(),
        username: "admin",
      }),
    ).toContain("میزبان");
    expect(
      validateRtspConnectionFields({
        ...emptyRtspConnectionFields(),
        password: "secret",
        host: "10.0.0.2",
      }),
    ).toContain("نام کاربری");
    expect(
      validateRtspConnectionFields({
        ...emptyRtspConnectionFields(),
        host: "10.0.0.2",
        port: "70000",
      }),
    ).toContain("پورت");
  });

  it("masks passwords in the generated preview", () => {
    expect(maskRtspUrl("rtsp://admin:secret@10.0.0.2:554/live")).toBe(
      "rtsp://admin:••••••@10.0.0.2:554/live",
    );
  });
});
