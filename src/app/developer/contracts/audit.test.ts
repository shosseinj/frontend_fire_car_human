import { describe, expect, it } from "vitest";
import type { DeveloperEndpoint } from "../types";
import {
  auditFrontendContracts,
  calculateAuditEndpointCount,
  calculateAuditSummary,
} from "./audit";
import type {
  BackendContractSnapshot,
  FrontendModuleContract,
  FrontendSurface,
} from "./types";

const surfaces = (
  partial: Partial<
    Record<FrontendSurface, FrontendModuleContract["fields"][FrontendSurface]>
  > = {},
) => ({
  table: [],
  createForm: [],
  editForm: [],
  detailView: [],
  filters: [],
  createPayload: [],
  updatePayload: [],
  responseMapping: [],
  ...partial,
});

const backend = (
  fields: BackendContractSnapshot["schemas"][string]["fields"],
): BackendContractSnapshot => ({
  generatedAt: "2026-07-12T00:00:00Z",
  source: "test",
  enums: {},
  schemas: {
    Create: { name: "Create", bases: [], fields },
    Response: { name: "Response", bases: [], fields },
  },
});

const field = (
  name: string,
  options: Partial<
    BackendContractSnapshot["schemas"][string]["fields"][string]
  > = {},
) => ({
  name,
  type: "string" as const,
  nullable: false,
  required: false,
  default: null,
  constraints: {},
  readOnly: false,
  computed: false,
  ...options,
});

const endpoint = (method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE", path: string): DeveloperEndpoint => ({
  app_key: "test",
  app_title: "Test",
  method,
  path,
  summary: "test",
  tags: ["test"],
  deprecated: false,
  auth_required: true,
  parameters: { path: [], query: [], header: [], cookie: [] },
  request_body_required: ["POST", "PUT", "PATCH"].includes(method),
  request_schema: null,
  response_schema: null,
  sample_request_body: null,
  sample_json_response: null,
  test_request: { method, path, query: {}, headers: {}, body: null },
});

const moduleContract = (
  fields: FrontendModuleContract["fields"],
  ignores: FrontendModuleContract["ignoredBackendFields"] = [],
): FrontendModuleContract => ({
  key: "test",
  title: "تست",
  route: "/test",
  endpoints: {
    list: { method: "GET", path: "/api/v1/test/", schema: "Response" },
    create: { method: "POST", path: "/api/v1/test/", schema: "Create" },
  },
  fields,
  ignoredBackendFields: ignores,
  crud: { mode: "contract-only" },
});

describe("frontend/backend contract audit", () => {
  it("treats path-parameter names as equivalent route templates", () => {
    const contract = moduleContract(surfaces());
    contract.endpoints.detail = { method: "GET", path: "/api/v1/test/{id}", schema: "Response" };
    contract.endpoints.update = { method: "PATCH", path: "/api/v1/test/{id}", schema: "Create" };
    contract.endpoints.delete = { method: "DELETE", path: "/api/v1/test/{id}" };

    const issues = auditFrontendContracts(
      [contract],
      backend({}),
      [
        endpoint("GET", "/api/v1/test/"),
        endpoint("POST", "/api/v1/test/"),
        endpoint("GET", "/api/v1/test/{record_id}"),
        endpoint("PATCH", "/api/v1/test/{record_id}"),
        endpoint("DELETE", "/api/v1/test/{record_id}"),
      ],
    );

    expect(issues.filter((issue) => issue.category === "endpoint-mismatch")).toEqual([]);
  });

  it("audits collection item schemas instead of pagination envelope fields", () => {
    const snapshot: BackendContractSnapshot = {
      generatedAt: "2026-07-28T00:00:00Z",
      source: "test",
      enums: {},
      schemas: {
        Item: {
          name: "Item",
          bases: [],
          fields: { id: field("id", { type: "integer", required: true }) },
        },
        ItemListResponse: {
          name: "ItemListResponse",
          bases: [],
          fields: {
            items: field("items", {
              type: "array",
              required: true,
              items: { type: "object", schema: "Item", nullable: false },
            }),
            total: field("total", { type: "integer", required: true }),
            skip: field("skip", { type: "integer", required: true }),
            limit: field("limit", { type: "integer", required: true }),
          },
        },
      },
    };
    const contract = moduleContract(surfaces({
      table: [{ field: "id", type: "integer" }],
      responseMapping: [{ field: "id", type: "integer" }],
    }));
    contract.endpoints.list = { method: "GET", path: "/api/v1/test/", schema: "ItemListResponse" };
    contract.endpoints.create = undefined;

    const issues = auditFrontendContracts(
      [contract],
      snapshot,
      [endpoint("GET", "/api/v1/test/")],
    );

    expect(issues.filter((issue) =>
      issue.result === "failed" && ["items", "total", "skip", "limit"].includes(issue.field ?? ""),
    )).toEqual([]);
    expect(issues.filter((issue) => issue.field === "id" && issue.result === "failed")).toEqual([]);
  });

  it("finds an optional backend field missing from every frontend surface", () => {
    const issues = auditFrontendContracts(
      [moduleContract(surfaces())],
      backend({ new_optional_field: field("new_optional_field") }),
      [endpoint("GET", "/api/v1/test/"), endpoint("POST", "/api/v1/test/")],
    );
    expect(
      issues.some(
        (issue) =>
          issue.field === "new_optional_field" &&
          issue.category === "optional-field-coverage",
      ),
    ).toBe(true);
    expect(
      issues.some(
        (issue) =>
          issue.field === "new_optional_field" &&
          issue.category === "table-coverage",
      ),
    ).toBe(true);
  });

  it("classifies a required create field missing from form and payload as critical", () => {
    const issues = auditFrontendContracts(
      [moduleContract(surfaces())],
      backend({ title: field("title", { required: true }) }),
      [endpoint("GET", "/api/v1/test/"), endpoint("POST", "/api/v1/test/")],
    );
    expect(
      issues.filter(
        (issue) => issue.field === "title" && issue.severity === "critical",
      ),
    ).toHaveLength(2);
  });

  it("detects payload type mismatches", () => {
    const issues = auditFrontendContracts(
      [
        moduleContract(
          surfaces({
            createForm: [{ field: "count", type: "integer" }],
            createPayload: [{ field: "count", type: "string" }],
            table: [{ field: "count", type: "integer" }],
            responseMapping: [{ field: "count", type: "integer" }],
          }),
        ),
      ],
      backend({ count: field("count", { type: "integer" }) }),
      [endpoint("GET", "/api/v1/test/"), endpoint("POST", "/api/v1/test/")],
    );
    expect(
      issues.some(
        (issue) =>
          issue.category === "type-mismatch" &&
          issue.phase === "create-payload",
      ),
    ).toBe(true);
  });

  it("detects enum drift", () => {
    const issues = auditFrontendContracts(
      [
        moduleContract(
          surfaces({
            createForm: [
              { field: "status", type: "string", enumValues: ["active"] },
            ],
            createPayload: [
              { field: "status", type: "string", enumValues: ["active"] },
            ],
            table: [{ field: "status", type: "string" }],
            responseMapping: [{ field: "status", type: "string" }],
          }),
        ),
      ],
      backend({ status: field("status", { enum: ["active", "archived"] }) }),
      [endpoint("GET", "/api/v1/test/"), endpoint("POST", "/api/v1/test/")],
    );
    expect(issues.some((issue) => issue.category === "enum-mismatch")).toBe(
      true,
    );
  });

  it("reports nullable fields that cannot be cleared", () => {
    const issues = auditFrontendContracts(
      [
        moduleContract(
          surfaces({
            createForm: [
              {
                field: "description",
                type: "string",
                nullable: true,
                clearable: false,
              },
            ],
            createPayload: [
              { field: "description", type: "string", nullable: true },
            ],
            table: [{ field: "description", type: "string", nullable: true }],
            responseMapping: [
              { field: "description", type: "string", nullable: true },
            ],
          }),
        ),
      ],
      backend({ description: field("description", { nullable: true }) }),
      [endpoint("GET", "/api/v1/test/"), endpoint("POST", "/api/v1/test/")],
    );
    expect(
      issues.some(
        (issue) =>
          issue.category === "nullability-mismatch" &&
          issue.phase === "create-form",
      ),
    ).toBe(true);
  });

  it("accepts explicit ignored server fields and records them as info", () => {
    const issues = auditFrontendContracts(
      [
        moduleContract(surfaces(), [
          {
            field: "created_at",
            ignoreFor: ["createForm", "createPayload", "table", "detailView"],
            reason: "server generated",
          },
        ]),
      ],
      backend({
        created_at: field("created_at", {
          type: "datetime",
          required: true,
          readOnly: true,
        }),
      }),
      [endpoint("GET", "/api/v1/test/"), endpoint("POST", "/api/v1/test/")],
    );
    expect(
      issues.some(
        (issue) =>
          issue.category === "intentional-ignore" &&
          issue.field === "created_at",
      ),
    ).toBe(true);
  });

  it("detects likely frontend/backend field-name typos", () => {
    const issues = auditFrontendContracts(
      [
        moduleContract(
          surfaces({
            createForm: [{ field: "departmen_id", type: "integer" }],
            createPayload: [{ field: "departmen_id", type: "integer" }],
            table: [{ field: "department_id", type: "integer" }],
            responseMapping: [{ field: "department_id", type: "integer" }],
          }),
        ),
      ],
      backend({ department_id: field("department_id", { type: "integer" }) }),
      [endpoint("GET", "/api/v1/test/"), endpoint("POST", "/api/v1/test/")],
    );
    expect(
      issues.some(
        (issue) =>
          issue.category === "field-name-mismatch" &&
          issue.field === "departmen_id",
      ),
    ).toBe(true);
  });

  it("skips Pydantic fields excluded from serialized responses", () => {
    const issues = auditFrontendContracts(
      [moduleContract(surfaces())],
      backend({
        internal_relation: field("internal_relation", {
          excluded: true,
          required: true,
        }),
      }),
      [endpoint("GET", "/api/v1/test/"), endpoint("POST", "/api/v1/test/")],
    );
    expect(issues.some((issue) => issue.field === "internal_relation")).toBe(
      false,
    );
  });

  it("caps compatibility score when critical issues exist", () => {
    const summary = calculateAuditSummary(1, 2, [
      {
        id: "1",
        severity: "critical",
        category: "endpoint-mismatch",
        moduleKey: "x",
        moduleTitle: "x",
        frontendRoute: "/x",
        phase: "endpoint",
        result: "failed",
        message: "bad",
        createdAt: new Date(0).toISOString(),
      },
    ]);
    expect(summary.score).toBeLessThanOrEqual(49);
  });

  it("uses the entire live endpoint catalog for a complete audit run", () => {
    const modules = [moduleContract(surfaces())];
    const liveEndpoints = Array.from({ length: 120 }, (_, index) =>
      endpoint("GET", `/api/v1/live/${index}`),
    );

    expect(calculateAuditEndpointCount(modules, liveEndpoints, true)).toBe(120);
  });

  it("counts only registered live endpoints for a partial audit run", () => {
    const modules = [moduleContract(surfaces())];
    const liveEndpoints = [
      endpoint("GET", "/api/v1/test/"),
      endpoint("POST", "/api/v1/test/"),
      endpoint("GET", "/api/v1/other/"),
    ];

    expect(calculateAuditEndpointCount(modules, liveEndpoints, false)).toBe(2);
  });
});
