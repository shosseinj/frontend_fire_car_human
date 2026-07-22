import { describe, expect, it, vi } from "vitest";
import {
  normalizeCollection,
  runCrudModule,
  type ContractHttpResult,
  type ContractRequestExecutor,
} from "./crud";
import type { FrontendModuleContract } from "./types";

const moduleContract: FrontendModuleContract = {
  key: "buildings",
  title: "ساختمان",
  route: "/buildings",
  endpoints: {
    list: { method: "GET", path: "/api/v1/buildings/" },
    detail: { method: "GET", path: "/api/v1/buildings/{building_id}" },
    create: { method: "POST", path: "/api/v1/buildings/" },
    update: { method: "PATCH", path: "/api/v1/buildings/{building_id}" },
    delete: { method: "DELETE", path: "/api/v1/buildings/{building_id}" },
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
});
