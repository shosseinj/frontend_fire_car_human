import { describe, expect, it } from "vitest";
import { buildDeveloperCurlCommand, buildDeveloperEndpointUrl } from "./request";
import type { DeveloperTestPayload } from "./types";

describe("developer request helpers", () => {
  it("builds the final endpoint URL with scalar, repeated array, and object query values", () => {
    const url = new URL(
      buildDeveloperEndpointUrl("/api/v1/logs/filter", {
        skip: 0,
        active: true,
        camera_id: [1, 2],
        meta: { source: "camera" },
        ignored: null,
      }),
    );

    expect(url.pathname).toBe("/api/v1/logs/filter");
    expect(url.searchParams.get("skip")).toBe("0");
    expect(url.searchParams.get("active")).toBe("true");
    expect(url.searchParams.getAll("camera_id")).toEqual(["1", "2"]);
    expect(url.searchParams.get("meta")).toBe('{"source":"camera"}');
    expect(url.searchParams.has("ignored")).toBe(false);
  });

  it("builds a safe cURL command without leaking an authorization value", () => {
    const payload: DeveloperTestPayload = {
      method: "POST",
      path: "/api/v1/example",
      query: { limit: 10 },
      headers: { Authorization: "Bearer very-secret", Accept: "application/json" },
      body: { name: "test" },
    };

    const curl = buildDeveloperCurlCommand(payload, { includeAuthorizationPlaceholder: true });

    expect(curl).toContain("curl -X POST");
    expect(curl).toContain("limit=10");
    expect(curl).toContain("Bearer <access-token>");
    expect(curl).not.toContain("very-secret");
    expect(curl.toLowerCase()).toContain("content-type: application/json");
    expect(curl).toContain("--data-raw");
  });

  it("does not attach a body to GET cURL commands", () => {
    const payload: DeveloperTestPayload = {
      method: "GET",
      path: "/api/v1/example",
      query: {},
      headers: {},
      body: { ignored: true },
    };

    const curl = buildDeveloperCurlCommand(payload);
    expect(curl).not.toContain("--data-raw");
    expect(curl.toLowerCase()).not.toContain("content-type");
  });
});
