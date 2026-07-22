import { describe, expect, it } from "vitest";
import type { DeveloperEndpoint, TestExecution } from "./types";
import {
  FORBIDDEN_DEVELOPER_PATH,
  buildEndpointOptionLabel,
  buildEndpointOptionValue,
  calculateDeveloperStats,
  createDeveloperGridDataVersion,
  filterDeveloperEndpoints,
  maskSensitiveHeaders,
  normalizeDeveloperGridRows,
  parseJsonObject,
  replacePathParameters,
  sanitizeTestExecution,
} from "./utils";

const endpoint = (overrides: Partial<DeveloperEndpoint> = {}): DeveloperEndpoint => ({
  app_key: "auth",
  app_title: "Auth",
  method: "POST",
  path: "/api/v1/auth/create-admin",
  operation_id: "create_admin",
  summary: "Create Admin",
  description: null,
  tags: ["Auth"],
  deprecated: false,
  auth_required: true,
  parameters: { path: [], query: [], header: [], cookie: [] },
  request_body_required: true,
  request_schema: { type: "object" },
  sample_request_body: { username: "admin" },
  response_schema: null,
  sample_json_response: null,
  test_request: {
    method: "POST",
    path: "/api/v1/auth/create-admin",
    query: {},
    headers: { Authorization: "Bearer <access-token>" },
    body: { username: "admin" },
  },
  ...overrides,
});

describe("developer utilities", () => {
  it("filters the forbidden endpoint from backend data", () => {
    const result = filterDeveloperEndpoints([
      endpoint(),
      endpoint({ path: FORBIDDEN_DEVELOPER_PATH }),
    ]);
    expect(result).toHaveLength(1);
    expect(result[0].path).toBe("/api/v1/auth/create-admin");
  });

  it("creates stable endpoint option values and readable labels", () => {
    expect(buildEndpointOptionValue(endpoint())).toBe("POST::/api/v1/auth/create-admin");
    expect(buildEndpointOptionLabel(endpoint())).toContain("POST — /api/v1/auth/create-admin — Create Admin");
  });

  it("replaces and encodes dynamic path values", () => {
    expect(replacePathParameters("/api/v1/personnel/{personnel_id}/images", { personnel_id: "4" }, ["personnel_id"]))
      .toBe("/api/v1/personnel/4/images");
    expect(() => replacePathParameters("/api/v1/personnel/{personnel_id}", {}, ["personnel_id"]))
      .toThrow("personnel_id");
  });

  it("validates JSON object editors", () => {
    expect(parseJsonObject('{"page": 1}', "Query")).toEqual({ page: 1 });
    expect(() => parseJsonObject("[]", "Query")).toThrow("شیء JSON");
    expect(() => parseJsonObject("{", "Query")).toThrow("JSON معتبر");
  });

  it("masks authorization headers case-insensitively", () => {
    expect(maskSensitiveHeaders({ Authorization: "Bearer secret", Accept: "application/json" }))
      .toEqual({ Authorization: "***", Accept: "application/json" });
    expect(maskSensitiveHeaders({ authorization: "Bearer secret" }))
      .toEqual({ authorization: "***" });
  });

  it("calculates reports from endpoint records", () => {
    const stats = calculateDeveloperStats([
      endpoint(),
      endpoint({ method: "GET", path: "/api/v1/public", auth_required: false, request_body_required: false, request_schema: null }),
      endpoint({ method: "WEBSOCKET", path: "/api/v1/ws/live", auth_required: false, request_body_required: false, request_schema: null }),
    ]);
    expect(stats.totalEndpoints).toBe(3);
    expect(stats.authenticated).toBe(1);
    expect(stats.publicEndpoints).toBe(2);
    expect(stats.websocket).toBe(1);
    expect(stats.methodCounts.GET).toBe(1);
  });

  it("normalizes all developer table rows with unique ids", () => {
    const rows = normalizeDeveloperGridRows([
      { id: "same", value: 1 },
      { id: "same", value: 2 },
      { id: "", value: 3 },
    ], "test-grid");

    expect(rows).toHaveLength(3);
    expect(new Set(rows.map((row) => row.id)).size).toBe(3);
    expect(rows[2].id).toContain("test-grid-row-2");
  });

  it("changes the grid data version when displayed content changes", () => {
    const first = createDeveloperGridDataVersion([{ id: "1", value: "old" }]);
    const second = createDeveloperGridDataVersion([{ id: "1", value: "new" }]);

    expect(first).not.toBe(second);
  });

  it("sanitizes test history before storing or exporting", () => {
    const execution: TestExecution = {
      id: "1",
      timestamp: new Date(0).toISOString(),
      durationMs: 12,
      result: {
        success: true,
        request: {
          method: "POST",
          path: "/api/v1/auth/create-admin",
          query: {},
          headers: { Authorization: "Bearer secret" },
          body: null,
        },
        response: { status_code: 200, headers: {}, body: {} },
      },
    };
    expect(sanitizeTestExecution(execution).result.request.headers.Authorization).toBe("***");
  });
});
