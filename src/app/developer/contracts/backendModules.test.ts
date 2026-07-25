import { describe, expect, it } from "vitest";
import type { DeveloperEndpoint } from "../types";
import {
  buildBackendAuditModules,
  mapLegacyContractKeysToBackendModules,
  selectFrontendContractsForBackendModules,
} from "./backendModules";
import type { FrontendModuleContract, FrontendSurface } from "./types";

const fields = (): Record<FrontendSurface, []> => ({
  table: [],
  createForm: [],
  editForm: [],
  detailView: [],
  filters: [],
  createPayload: [],
  updatePayload: [],
  responseMapping: [],
});

const contract = (key: string, method: "GET" | "POST", path: string): FrontendModuleContract => ({
  key,
  title: key,
  route: `/${key}`,
  endpoints: { list: { method, path } },
  fields: fields(),
  ignoredBackendFields: [],
  crud: { mode: "contract-only" },
});

const endpoint = (
  appKey: string,
  appTitle: string,
  method: DeveloperEndpoint["method"],
  path: string,
  pathParameters: string[] = [],
): DeveloperEndpoint => ({
  app_key: appKey,
  app_title: appTitle,
  method,
  path,
  summary: `${method} ${path}`,
  tags: [appTitle],
  deprecated: false,
  auth_required: true,
  parameters: {
    path: pathParameters.map((name) => ({ name, required: true })),
    query: [],
    header: [],
    cookie: [],
  },
  request_body_required: false,
  request_schema: null,
  response_schema: null,
  sample_request_body: null,
  sample_json_response: null,
  test_request: { method, path, query: {}, headers: {}, body: null },
});

describe("live backend module catalog", () => {
  it("shows backend-only modules and maps frontend contracts by endpoint signature", () => {
    const contracts = [contract("buildings", "GET", "/buildings/"), contract("users", "GET", "/api/v1/auth/users")];
    const modules = buildBackendAuditModules([
      endpoint("buildings", "Buildings", "GET", "/buildings"),
      endpoint("authentication", "Authentication", "GET", "/api/v1/auth/users"),
      endpoint("diagnostics", "Diagnostics", "GET", "/health"),
    ], contracts);

    expect(modules.map((module) => module.key)).toEqual(["authentication", "buildings", "diagnostics"]);
    expect(modules.find((module) => module.key === "buildings")?.contractKeys).toEqual(["buildings"]);
    expect(modules.find((module) => module.key === "diagnostics")?.contractKeys).toEqual([]);
  });

  it("normalizes path-parameter names when associating contracts", () => {
    const contracts = [contract("camera-detail", "GET", "/api/v1/cameras/{id}")];
    const modules = buildBackendAuditModules([
      endpoint("cameras", "Cameras", "GET", "/api/v1/cameras/{camera_id}", ["camera_id"]),
    ], contracts);

    expect(modules[0].contractKeys).toEqual(["camera-detail"]);
  });

  it("selects only related frontend contracts for a partial backend selection", () => {
    const contracts = [
      contract("buildings", "GET", "/buildings"),
      contract("users", "GET", "/api/v1/auth/users"),
      contract("orphan", "GET", "/api/v1/missing"),
    ];
    const modules = buildBackendAuditModules([
      endpoint("buildings", "Buildings", "GET", "/buildings"),
      endpoint("authentication", "Authentication", "GET", "/api/v1/auth/users"),
    ], contracts);

    expect(selectFrontendContractsForBackendModules(modules, ["buildings"], contracts).map((item) => item.key)).toEqual(["buildings"]);
    expect(selectFrontendContractsForBackendModules(modules, modules.map((module) => module.key), contracts).map((item) => item.key)).toEqual(["buildings", "users", "orphan"]);
  });

  it("chooses a safe representative GET endpoint for module smoke tests", () => {
    const modules = buildBackendAuditModules([
      endpoint("models", "Models", "GET", "/api/v1/models/{model_id}/content", ["model_id"]),
      endpoint("models", "Models", "POST", "/api/v1/models/conversions"),
      endpoint("models", "Models", "GET", "/api/v1/models/conversions"),
    ], []);

    expect(modules[0].smokeEndpoint?.path).toBe("/api/v1/models/conversions");
  });

  it("falls back to a parameter-free WebSocket endpoint for module smoke tests", () => {
    const modules = buildBackendAuditModules([
      endpoint("live-results", "Live Results", "WEBSOCKET", "/api/v1/results/ws"),
      endpoint("live-results", "Live Results", "POST", "/api/v1/results/replay"),
    ], []);

    expect(modules[0].smokeEndpoint?.method).toBe("WEBSOCKET");
    expect(modules[0].smokeEndpoint?.path).toBe("/api/v1/results/ws");
  });

  it("restores old frontend-contract history selections to current backend modules", () => {
    const contracts = [contract("buildings", "GET", "/buildings")];
    const modules = buildBackendAuditModules([
      endpoint("buildings", "Buildings", "GET", "/buildings"),
      endpoint("diagnostics", "Diagnostics", "GET", "/health"),
    ], contracts);

    expect(mapLegacyContractKeysToBackendModules(modules, ["buildings"])).toEqual(["buildings"]);
  });
});
