import { describe, expect, it, vi } from "vitest";
import type { JsonValue } from "../types";
import {
  normalizeCollection,
  runCrudModule,
  runSafeAuditQueue,
  type ContractHttpResult,
  type ContractRequestExecutor,
} from "./crud";
import { frontendContractRegistry } from "./registry";
import type { FrontendModuleContract } from "./types";

const moduleContract: FrontendModuleContract = {
  key: "buildings",
  title: "ساختمان",
  route: "/buildings",
  endpoints: {
    list: { method: "GET", path: "/buildings/" },
    detail: { method: "GET", path: "/buildings/{building_id}" },
    create: { method: "POST", path: "/buildings/" },
    update: { method: "PATCH", path: "/buildings/{building_id}" },
    delete: { method: "DELETE", path: "/buildings/{building_id}" },
  },
  fields: {
    table: [],
    createForm: [],
    editForm: [],
    detailView: [],
    filters: [],
    createPayload: [],
    updatePayload: [],
    responseMapping: [],
  },
  ignoredBackendFields: [],
  crud: {
    mode: "full",
    idField: "id",
    createBody: () => ({ name: "__frontend_contract_test__" }),
    updateBody: () => ({ name: "updated" }),
  },
};

describe("safe CRUD runner", () => {
  it("serializes mutating CRUD tasks before concurrent smoke checks", async () => {
    const events: string[] = [];

    await runSafeAuditQueue(
      ["building-crud", "section-crud"],
      ["locations-smoke", "camera-smoke"],
      2,
      async (task) => {
        events.push(`start:${task}`);
        await Promise.resolve();
        events.push(`end:${task}`);
        return task;
      },
    );

    expect(events.indexOf("end:building-crud")).toBeLessThan(
      events.indexOf("start:section-crud"),
    );
    expect(events.indexOf("end:section-crud")).toBeLessThan(
      events.indexOf("start:locations-smoke"),
    );
    expect(events.indexOf("end:section-crud")).toBeLessThan(
      events.indexOf("start:camera-smoke"),
    );
  });

  it("normalizes common list wrappers", () => {
    expect(normalizeCollection([{ id: 1 }])).toHaveLength(1);
    expect(normalizeCollection({ items: [{ id: 1 }] })).toHaveLength(1);
    expect(normalizeCollection({ data: [{ id: 1 }] })).toHaveLength(1);
  });

  it("runs create/read/update/re-read/delete and verifies successful cleanup", async () => {
    let record: Record<string, string | number> | null = null;
    const executor: ContractRequestExecutor = vi.fn(
      async (endpoint, options): Promise<ContractHttpResult> => {
        if (endpoint.method === "POST") {
          record = { id: 7, name: "__frontend_contract_test__" };
          return { status: 201, body: record, durationMs: 1 };
        }
        if (endpoint.method === "PATCH") {
          record = {
            ...(record ?? { id: 7 }),
            ...(options.body ?? {}),
          } as Record<string, string | number>;
          return { status: 200, body: record, durationMs: 1 };
        }
        if (endpoint.method === "DELETE") {
          record = null;
          return { status: 204, body: null, durationMs: 1 };
        }
        if (endpoint.path.endsWith("/7")) {
          return record
            ? { status: 200, body: record, durationMs: 1 }
            : { status: 404, body: null, durationMs: 1 };
        }
        return { status: 200, body: record ? [record] : [], durationMs: 1 };
      },
    );
    const issues = await runCrudModule(
      moduleContract,
      executor,
      new AbortController().signal,
    );
    expect(
      issues.some(
        (issue) => issue.phase === "crud-create" && issue.result === "passed",
      ),
    ).toBe(true);
    expect(
      issues.some(
        (issue) =>
          issue.phase === "crud-update-verify" && issue.result === "passed",
      ),
    ).toBe(true);
    expect(
      issues.some(
        (issue) =>
          issue.phase === "crud-delete-verify" && issue.result === "passed",
      ),
    ).toBe(true);
    expect(issues.some((issue) => issue.category === "cleanup-failure")).toBe(
      false,
    );
  });

  it("still performs final cleanup when the audit signal is cancelled after creation", async () => {
    const controller = new AbortController();
    let deletes = 0;
    const executor: ContractRequestExecutor = async (endpoint) => {
      if (endpoint.method === "POST") {
        controller.abort();
        return { status: 201, body: { id: 11 }, durationMs: 1 };
      }
      if (endpoint.method === "DELETE") {
        deletes += 1;
        return { status: 204, body: null, durationMs: 1 };
      }
      return { status: 200, body: [{ id: 11 }], durationMs: 1 };
    };

    await expect(
      runCrudModule(moduleContract, executor, controller.signal),
    ).rejects.toMatchObject({ name: "AbortError" });
    expect(deletes).toBe(1);
  });

  it("attempts finally cleanup when update throws", async () => {
    let deletes = 0;
    const executor: ContractRequestExecutor = async (endpoint) => {
      if (endpoint.method === "POST")
        return { status: 201, body: { id: 9 }, durationMs: 1 };
      if (endpoint.method === "PATCH") throw new Error("update failed");
      if (endpoint.method === "DELETE") {
        deletes += 1;
        return { status: 204, body: null, durationMs: 1 };
      }
      if (endpoint.path.endsWith("/9"))
        return { status: 200, body: { id: 9 }, durationMs: 1 };
      return { status: 200, body: [{ id: 9 }], durationMs: 1 };
    };
    const issues = await runCrudModule(
      moduleContract,
      executor,
      new AbortController().signal,
    );
    expect(deletes).toBe(1);
    expect(
      issues.some(
        (issue) =>
          issue.phase === "cleanup-finally" && issue.result === "passed",
      ),
    ).toBe(true);
  });
  it("resolves camera_id before room creation and never sends section_id", async () => {
    const rooms = frontendContractRegistry.find(
      (module) => module.key === "rooms",
    );
    expect(rooms).toBeDefined();
    if (!rooms) return;

    let record: Record<string, JsonValue> | null = null;
    let createBody: Record<string, JsonValue> | undefined;
    const executor: ContractRequestExecutor = vi.fn(async (endpoint, options) => {
      if (endpoint.method === "GET" && endpoint.path === "/api/v1/cams") {
        return {
          status: 200,
          body: { items: [{ id: 42 }], total: 1, skip: 0, limit: 1000 },
          durationMs: 1,
        };
      }
      if (endpoint.method === "POST" && endpoint.path === "/rooms/") {
        createBody = options.body;
        record = {
          id: 5,
          ...(options.body ?? {}),
          section_id: 3,
          is_active: true,
        };
        return { status: 201, body: record, durationMs: 1 };
      }
      if (endpoint.method === "PUT" && endpoint.path === "/rooms/5") {
        record = { ...(record ?? { id: 5 }), ...(options.body ?? {}) };
        return { status: 200, body: record, durationMs: 1 };
      }
      if (endpoint.method === "DELETE" && endpoint.path === "/rooms/5") {
        record = null;
        return { status: 204, body: null, durationMs: 1 };
      }
      if (endpoint.method === "GET" && endpoint.path === "/rooms/5") {
        return record
          ? { status: 200, body: record, durationMs: 1 }
          : { status: 404, body: null, durationMs: 1 };
      }
      if (endpoint.method === "GET" && endpoint.path === "/rooms/") {
        return { status: 200, body: record ? [record] : [], durationMs: 1 };
      }
      return { status: 500, body: null, durationMs: 1 };
    });

    const issues = await runCrudModule(
      rooms,
      executor,
      new AbortController().signal,
    );

    expect(createBody).toMatchObject({ camera_id: 42 });
    expect(createBody).not.toHaveProperty("section_id");
    expect(issues.filter((issue) => issue.result === "failed")).toEqual([]);
  });
});
