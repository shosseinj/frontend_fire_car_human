import { describe, expect, it } from "vitest";
import type { DeveloperEndpoint } from "../types";
import { URLs } from "../../config/urls";
import { backendContractSnapshot } from "./backend-contract.generated";
import { frontendContractRegistry } from "./registry";
import { auditFrontendContracts } from "./audit";

describe("contract registry", () => {
  it("registers the required initial frontend modules", () => {
    const keys = new Set(frontendContractRegistry.map((module) => module.key));
    for (const key of [
      "users",
      "personnel",
      "buildings",
      "sections",
      "rooms",
      "cameras",
      "shifts",
      "holidays",
      "personnel-requests",
      "general-settings",
      "logs",
      "authentication",
    ]) {
      expect(keys.has(key)).toBe(true);
    }
  });

  it("keeps frontend module keys unique", () => {
    const keys = frontendContractRegistry.map((module) => module.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("contains the current camera processing fields in the generated backend snapshot", () => {
    expect(backendContractSnapshot.schemas.CameraCreate.fields.process_fire).toBeDefined();
    expect(backendContractSnapshot.schemas.CameraCreate.fields.process_plate).toBeDefined();
    expect(backendContractSnapshot.schemas.CameraCreate.fields.confirmation_threshold).toBeDefined();
  });

  it("registers confirmation_threshold on every camera contract surface without legacy thresholds", () => {
    const cameras = frontendContractRegistry.find((module) => module.key === "cameras");
    expect(cameras).toBeDefined();

    for (const surface of [
      "table",
      "createForm",
      "editForm",
      "createPayload",
      "updatePayload",
      "responseMapping",
      "detailView",
    ] as const) {
      const fields = new Set(cameras?.fields[surface].map((field) => field.field));
      expect(fields.has("confirmation_threshold")).toBe(true);
      expect(fields.has("low_level")).toBe(false);
      expect(fields.has("high_level")).toBe(false);
    }
  });

  it("registers confirmation_threshold on every general settings contract surface without legacy thresholds", () => {
    const generalSettings = frontendContractRegistry.find(
      (module) => module.key === "general-settings",
    );
    expect(generalSettings).toBeDefined();

    for (const surface of [
      "editForm",
      "updatePayload",
      "responseMapping",
      "detailView",
    ] as const) {
      const fields = new Set(
        generalSettings?.fields[surface].map((field) => field.field),
      );
      expect(fields.has("confirmation_threshold")).toBe(true);
      expect(fields.has("low_level")).toBe(false);
      expect(fields.has("high_level")).toBe(false);
    }
  });

  it("produces no failed threshold mismatch for the live general settings audit", () => {
    const generalSettings = frontendContractRegistry.find(
      (module) => module.key === "general-settings",
    );
    expect(generalSettings).toBeDefined();

    const endpoint = (method: "GET" | "PATCH"): DeveloperEndpoint => ({
      app_key: "general-settings",
      app_title: "تنظیمات عمومی",
      method,
      path: "/api/v1/general-settings/",
      summary: "General settings",
      tags: ["General Settings"],
      deprecated: false,
      auth_required: true,
      parameters: { path: [], query: [], header: [], cookie: [] },
      request_body_required: method === "PATCH",
      request_schema: null,
      response_schema: null,
      test_request: {
        method,
        path: "/api/v1/general-settings/",
        query: {},
        headers: {},
        body: null,
      },
    });

    const issues = auditFrontendContracts(
      generalSettings ? [generalSettings] : [],
      backendContractSnapshot,
      [endpoint("GET"), endpoint("PATCH")],
    );
    const targetFields = new Set([
      "confirmation_threshold",
      "low_level",
      "high_level",
    ]);

    expect(
      issues.filter(
        (issue) =>
          issue.result === "failed" &&
          issue.field !== undefined &&
          targetFields.has(issue.field),
      ),
    ).toEqual([]);
  });

  it("resolves backend Literal aliases and excluded response relations", () => {
    expect(
      backendContractSnapshot.schemas.HolidayCreate.fields.holiday_type.type,
    ).toBe("string");
    expect(
      backendContractSnapshot.schemas.HolidayCreate.fields.holiday_type.enum,
    ).toEqual(["national", "religious", "company", "other"]);
    expect(
      backendContractSnapshot.schemas.SectionResponse.fields.building.excluded,
    ).toBe(true);
    expect(
      backendContractSnapshot.schemas.CameraResponse.fields.section.excluded,
    ).toBe(true);
    expect(
      backendContractSnapshot.schemas.RoomResponse.fields.camera.excluded,
    ).toBe(true);
  });

  it("includes the login request schema in the generated snapshot", () => {
    expect(
      Object.keys(backendContractSnapshot.schemas.UserLogin.fields),
    ).toEqual(["username", "password"]);
  });

  it("uses the backend log filter endpoint for list audits", () => {
    const logs = frontendContractRegistry.find((module) => module.key === "logs");

    expect(logs?.endpoints.list).toEqual({
      method: "GET",
      path: "/api/v1/logs/filter",
      schema: "DetectionLogResponse",
    });
    expect(logs?.endpoints.list?.path).not.toBe("/api/v1/logs/");
  });

  it("registers the exact CheckIn UI filter parameters", () => {
    const logs = frontendContractRegistry.find((module) => module.key === "logs");
    const filters = new Set(logs?.fields.filters.map((field) => field.field));

    for (const field of [
      "period",
      "from_date_jalali",
      "to_date_jalali",
      "personnel_id",
      "room_id",
      "camera_id",
      "section_id",
      "building_id",
      "access_granted",
      "counts_for_attendance",
      "log_type",
      "min_confidence",
      "max_confidence",
      "include_thumbnails",
      "skip",
      "limit",
    ]) {
      expect(filters.has(field)).toBe(true);
    }

    for (const unsupportedField of [
      "building_name",
      "section_name",
      "camera_name",
      "search",
      "national_code",
      "start_time",
      "end_time",
    ]) {
      expect(filters.has(unsupportedField)).toBe(false);
    }
  });

  it("registers counts_for_attendance across the log create and read surfaces", () => {
    const logs = frontendContractRegistry.find((module) => module.key === "logs");
    expect(logs).toBeDefined();
    expect(logs?.endpoints.create).toEqual({
      method: "POST",
      path: "/api/v1/logs/log",
      schema: "DetectionLogCreate",
    });

    for (const surface of [
      "table",
      "createForm",
      "createPayload",
      "responseMapping",
      "detailView",
    ] as const) {
      const fields = new Set(logs?.fields[surface].map((field) => field.field));
      expect(fields.has("counts_for_attendance")).toBe(true);
      expect(fields.has("counts_for_attendence")).toBe(false);
    }

    expect(
      backendContractSnapshot.schemas.DetectionLogCreate.fields
        .counts_for_attendance,
    ).toMatchObject({
      type: "boolean",
      nullable: false,
      required: false,
      default: true,
    });
    expect(
      backendContractSnapshot.schemas.DetectionLogResponse.fields
        .counts_for_attendance,
    ).toMatchObject({
      type: "boolean",
      nullable: false,
      required: true,
    });

    const countFieldFailures = auditFrontendContracts(
      logs ? [logs] : [],
      backendContractSnapshot,
      [],
    ).filter(
      (issue) =>
        issue.field === "counts_for_attendance" && issue.result === "failed",
    );

    expect(countFieldFailures).toEqual([]);
  });

  it("covers the complete room response and uses the backend camera_id type", () => {
    const rooms = frontendContractRegistry.find((module) => module.key === "rooms");
    const tableFields = new Set(rooms?.fields.table.map((field) => field.field));
    const cameraIdMapping = rooms?.fields.responseMapping.find(
      (field) => field.field === "camera_id",
    );

    for (const field of [
      "camera_name",
      "camera_id",
      "room_full_name",
      "description",
      "polygon_points",
      "updated_at",
    ]) {
      expect(tableFields.has(field)).toBe(true);
    }
    expect(cameraIdMapping?.type).toBe("string");
    expect(backendContractSnapshot.schemas.RoomResponse.fields.camera_id.type).toBe(
      "string",
    );
  });

  it("shows request duration and audit timestamps in the personnel request table", () => {
    const requests = frontendContractRegistry.find(
      (module) => module.key === "personnel-requests",
    );
    const tableFields = new Set(requests?.fields.table.map((field) => field.field));

    for (const field of [
      "time_type",
      "time_value",
      "start_time",
      "end_time",
      "description",
      "admin_notes",
      "rejection_reason",
      "reviewed_by",
      "reviewed_at",
      "created_at",
      "updated_at",
    ]) {
      expect(tableFields.has(field)).toBe(true);
    }
  });

  it("does not configure or call the forbidden openapi-summary URL", () => {
    expect(JSON.stringify(URLs.fastapi.developer)).not.toContain(
      "openapi-summary",
    );
    expect(
      frontendContractRegistry
        .flatMap((module) => Object.values(module.endpoints))
        .filter(Boolean)
        .some((endpoint) => endpoint?.path.includes("openapi-summary")),
    ).toBe(false);
  });
});
