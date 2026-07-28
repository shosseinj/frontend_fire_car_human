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
      "static-videos",
      "shifts",
      "holidays",
      "personnel-requests",
      "general-settings",
      "plate-settings",
      "fire-smoke-settings",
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

  it("contains the current camera fields in the generated backend snapshot", () => {
    const fields = backendContractSnapshot.schemas.CamCreate.fields;
    expect(Object.keys(fields)).toEqual([
      "camera_name",
      "camera_number",
      "width",
      "high",
      "source_type",
      "section_id",
      "url",
    ]);
    expect("camera_id" in fields).toBe(false);
    expect("source_uri" in fields).toBe(false);
    expect("tasks" in fields).toBe(false);
  });
  it("registers the current camera CRUD contract without legacy source fields", () => {
    const cameras = frontendContractRegistry.find((module) => module.key === "cameras");
    expect(cameras).toBeDefined();
    expect(cameras?.endpoints.detail?.path).toBe("/api/v1/cams/{cam_id}");
    expect(cameras?.endpoints.update?.path).toBe("/api/v1/cams/{cam_id}");
    expect(cameras?.endpoints.delete?.path).toBe("/api/v1/cams/{cam_id}");

    for (const surface of ["table", "createForm", "createPayload", "responseMapping"] as const) {
      const fields = new Set(cameras?.fields[surface].map((field) => field.field));
      expect(fields.has("camera_id")).toBe(false);
      expect(fields.has("camera_name")).toBe(true);
      expect(fields.has("url")).toBe(true);
      expect(fields.has("source_uri")).toBe(false);
      expect(fields.has("confirmation_threshold")).toBe(false);
      expect(fields.has("id")).toBe(surface === "responseMapping");
    }
  });

  it("registers static videos on the camera page with the live backend routes", () => {
    const staticVideos = frontendContractRegistry.find((module) => module.key === "static-videos");
    expect(staticVideos).toBeDefined();
    expect(staticVideos?.route).toBe("/cameras");
    expect(staticVideos?.endpoints.list?.path).toBe("/api/v1/static-videos");
    expect(staticVideos?.endpoints.create?.method).toBe("POST");
    expect(staticVideos?.endpoints.update?.method).toBe("PATCH");
    expect(staticVideos?.endpoints.delete?.method).toBe("DELETE");
    const createName = staticVideos?.fields.createPayload.find((field) => field.field === "name");
    expect(createName?.source).toBe("query parameter");
    expect(URLs.fastapi.staticVideos).toContain("/api/v1/static-videos");
  });

  it("registers nested operational and display general settings payloads", () => {
    const generalSettings = frontendContractRegistry.find((module) => module.key === "general-settings");
    expect(generalSettings).toBeDefined();

    for (const surface of ["editForm", "updatePayload", "responseMapping", "detailView"] as const) {
      const fields = new Set(generalSettings?.fields[surface].map((field) => field.field));
      expect(fields.has("operational")).toBe(true);
      expect(fields.has("display")).toBe(true);
      expect(fields.has("confirmation_threshold")).toBe(false);
    }
  });
  it("registers the general plate settings endpoint and all editable fields", () => {
    const plateSettings = frontendContractRegistry.find((module) => module.key === "plate-settings");
    expect(plateSettings).toBeDefined();
    expect(plateSettings?.endpoints.list).toEqual({ method: "GET", path: "/api/v1/plate-settings/general" });
    expect(plateSettings?.endpoints.update).toEqual({
      method: "PUT",
      path: "/api/v1/plate-settings/general",
      schema: "GeneralPlateSettingsUpdate",
    });

    const fields = new Set(plateSettings?.fields.updatePayload.map((field) => field.field));
    expect(fields).toEqual(
      new Set([
        "vehicle_confidence",
        "plate_confidence",
        "ocr_confidence",
        "min_vehicle_width_pixels",
        "min_vehicle_height_pixels",
        "min_vehicle_area_ratio",
        "vehicle_crop_padding_ratio",
      ]),
    );
    expect(URLs.fastapi.plateSettingsGeneral).toContain("/api/v1/plate-settings/general");
  });
  it("registers the fire and smoke settings endpoint and ordered count fields", () => {
    const fireSettings = frontendContractRegistry.find((module) => module.key === "fire-smoke-settings");
    expect(fireSettings).toBeDefined();
    expect(fireSettings?.endpoints.list).toEqual({ method: "GET", path: "/api/v1/fire-smoke/settings" });
    expect(fireSettings?.endpoints.update).toEqual({
      method: "PUT",
      path: "/api/v1/fire-smoke/settings",
      schema: "FireSmokeSettingsUpdate",
    });

    const fields = new Set(fireSettings?.fields.updatePayload.map((field) => field.field));
    expect(fields).toEqual(new Set(["window_seconds", "low_count", "medium_count", "high_count"]));
    expect(URLs.fastapi.fireSmokeSettings).toContain("/api/v1/fire-smoke/settings");
    expect(backendContractSnapshot.schemas.FireSmokeSettingsUpdate.fields.window_seconds.type).toBe("number");
    expect(backendContractSnapshot.schemas.FireSmokeSettingsUpdate.fields.low_count.type).toBe("integer");
  });
  it("produces no failed payload mismatch for the live general settings audit", () => {
    const generalSettings = frontendContractRegistry.find((module) => module.key === "general-settings");
    expect(generalSettings).toBeDefined();

    const endpoint = (method: "GET" | "PATCH"): DeveloperEndpoint => ({
      app_key: "general-settings",
      app_title: "تنظیمات عمومی",
      method,
      path: "/api/v1/settings/general",
      summary: "General settings",
      tags: ["General Settings"],
      deprecated: false,
      auth_required: true,
      parameters: { path: [], query: [], header: [], cookie: [] },
      request_body_required: method === "PATCH",
      request_schema: method === "PATCH" ? {} : null,
      response_schema: null,
      test_request: {
        method,
        path: "/api/v1/settings/general",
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

    expect(
      issues.filter(
        (issue) =>
          issue.result === "failed" &&
          ["operational", "display"].includes(issue.field ?? ""),
      ),
    ).toEqual([]);
  });
  it("resolves backend Literal aliases and current relation field types", () => {
    expect(backendContractSnapshot.schemas.HolidayCreate.fields.holiday_type.type).toBe("string");
    expect("enum" in backendContractSnapshot.schemas.HolidayCreate.fields.holiday_type).toBe(false);
    expect(backendContractSnapshot.schemas.SectionResponse.fields.building_id.type).toBe("integer");
    expect(backendContractSnapshot.schemas.CameraResponse.fields.id.type).toBe("integer");
    expect(backendContractSnapshot.schemas.RoomResponse.fields.camera_id.type).toBe("integer");
  });
  it("includes the login request schema in the generated snapshot", () => {
    expect(Object.keys(backendContractSnapshot.schemas.LoginRequest.fields)).toEqual(["username", "password"]);
  });
  it("uses the backend log filter endpoint for list audits", () => {
    const logs = frontendContractRegistry.find((module) => module.key === "logs");

    expect(logs?.endpoints.list).toEqual({
      method: "GET",
      path: "/api/v1/logs/filter",
    });
    expect(logs?.endpoints.list?.path).not.toBe("/api/v1/logs/");
  });

  it("registers the exact frontend log filter parameters", () => {
    const logs = frontendContractRegistry.find((module) => module.key === "logs");
    const filters = new Set(logs?.fields.filters.map((field) => field.field));

    for (const field of [
      "period",
      "from_date_jalali",
      "to_date_jalali",
      "personnel_id",
      "national_code",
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
      "start_time",
      "end_time",
    ]) {
      expect(filters.has(unsupportedField)).toBe(false);
    }
  });

  it("registers counts_for_attendance and string camera IDs across log surfaces", () => {
    const logs = frontendContractRegistry.find((module) => module.key === "logs");
    expect(logs).toBeDefined();
    expect(logs?.endpoints.create).toEqual({ method: "POST", path: "/api/v1/logs/log" });

    for (const surface of ["table", "createForm", "createPayload", "responseMapping", "detailView"] as const) {
      const fields = new Map(logs?.fields[surface].map((field) => [field.field, field]));
      expect(fields.has("counts_for_attendance")).toBe(true);
      expect(fields.has("counts_for_attendence")).toBe(false);
      if (surface === "createForm" || surface === "createPayload") {
        expect(fields.get("camera_id")?.type).toBe("string");
      }
    }
  });
  it("covers the current room response and uses the backend camera_id type", () => {
    const rooms = frontendContractRegistry.find((module) => module.key === "rooms");
    const tableFields = new Set(rooms?.fields.table.map((field) => field.field));
    const cameraIdMapping = rooms?.fields.responseMapping.find((field) => field.field === "camera_id");

    for (const field of ["room_name", "description", "polygon_points", "updated_at"]) {
      expect(tableFields.has(field)).toBe(true);
    }
    expect(cameraIdMapping?.type).toBe("integer");
    expect(backendContractSnapshot.schemas.RoomResponse.fields.camera_id.type).toBe("integer");

    const createPayload = new Set(rooms?.fields.createPayload.map((field) => field.field));
    const updatePayload = new Set(rooms?.fields.updatePayload.map((field) => field.field));
    expect(createPayload.has("camera_id")).toBe(true);
    expect(createPayload.has("section_id")).toBe(false);
    expect(updatePayload.has("section_id")).toBe(false);
    expect(rooms?.endpoints.update?.schema).toBe("LegacyRoomUpdate");
    expect(
      backendContractSnapshot.schemas.LegacyRoomUpdate.fields.room_name,
    ).toBeDefined();
    expect(
      "camera_id" in backendContractSnapshot.schemas.LegacyRoomUpdate.fields,
    ).toBe(false);
    expect(rooms?.relations?.[0]?.idField).toBe("camera_id");
    expect(rooms?.crud.resolveDependencies?.[0]?.key).toBe("camera_id");
  });
  it("treats optional server audit metadata as intentional non-UI fields", () => {
    const cameras = frontendContractRegistry.find((module) => module.key === "cameras");
    const holidays = frontendContractRegistry.find((module) => module.key === "holidays");

    for (const field of [
      "created_at_jalali",
      "updated_at_jalali",
      "created_by",
      "updated_by",
    ]) {
      expect(
        cameras?.ignoredBackendFields.some(
          (item) =>
            item.field === field &&
            item.ignoreFor.includes("responseMapping") &&
            item.ignoreFor.includes("table"),
        ),
      ).toBe(true);
    }

    const holidayResponseFields = new Set(
      holidays?.fields.responseMapping.map((field) => field.field),
    );
    expect(holidayResponseFields.has("created_by_username")).toBe(false);
    expect(holidayResponseFields.has("updated_by_username")).toBe(false);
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
