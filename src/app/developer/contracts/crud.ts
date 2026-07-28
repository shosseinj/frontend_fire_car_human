import type { JsonValue } from "../types";
import { maskSensitiveValue } from "./sensitive";
import type {
  AuditIssue,
  AuditPhase,
  EndpointReference,
  FrontendModuleContract,
} from "./types";

export type ContractHttpResult = {
  status: number;
  body: JsonValue;
  durationMs: number;
};

export type ContractRequestExecutor = (
  endpoint: EndpointReference,
  options: { body?: Record<string, JsonValue>; signal: AbortSignal },
) => Promise<ContractHttpResult>;

export type CrudRunCallbacks = {
  onPhase?: (phase: AuditPhase, module: FrontendModuleContract) => void;
  onIssue?: (issue: AuditIssue) => void;
};

const runtimeIssue = (
  module: FrontendModuleContract,
  values: Omit<
    AuditIssue,
    "id" | "moduleKey" | "moduleTitle" | "frontendRoute" | "createdAt"
  >,
): AuditIssue => ({
  ...values,
  id: `${module.key}-crud-${values.phase}-${Math.random().toString(36).slice(2, 8)}`,
  moduleKey: module.key,
  moduleTitle: module.title,
  frontendRoute: module.route,
  createdAt: new Date().toISOString(),
});

const withId = (
  endpoint: EndpointReference,
  id: string | number,
): EndpointReference => ({
  ...endpoint,
  path: endpoint.path.replace(/\{[^}]+\}/g, encodeURIComponent(String(id))),
});

const isSuccess = (status: number) => status >= 200 && status < 300;

export const normalizeCollection = (body: JsonValue): JsonValue[] => {
  if (Array.isArray(body)) return body;
  if (!body || typeof body !== "object") return [];
  const record = body as Record<string, JsonValue>;
  for (const key of ["items", "data", "results", "records"]) {
    if (Array.isArray(record[key])) return record[key] as JsonValue[];
  }
  return [];
};

const objectRecord = (body: JsonValue): Record<string, JsonValue> | null =>
  body && typeof body === "object" && !Array.isArray(body)
    ? (body as Record<string, JsonValue>)
    : null;

const sameIdentifier = (left: JsonValue | undefined, right: string | number) =>
  left !== undefined && left !== null && String(left) === String(right);

const recordMatches = (
  record: Record<string, JsonValue> | null,
  expected: Record<string, JsonValue>,
) =>
  Boolean(record) &&
  Object.entries(expected).every(([key, value]) => record?.[key] === value);

const abortIfNeeded = (signal: AbortSignal) => {
  if (signal.aborted) throw new DOMException("Audit cancelled", "AbortError");
};

export const runCrudModule = async (
  module: FrontendModuleContract,
  executor: ContractRequestExecutor,
  signal: AbortSignal,
  callbacks: CrudRunCallbacks = {},
): Promise<AuditIssue[]> => {
  const issues: AuditIssue[] = [];
  const emit = (issue: AuditIssue) => {
    issues.push(issue);
    callbacks.onIssue?.(issue);
  };
  const phase = (value: AuditPhase) => callbacks.onPhase?.(value, module);

  if (module.crud.mode === "contract-only" || module.crud.mode === "manual") {
    emit(
      runtimeIssue(module, {
        severity: "info",
        category: "crud-coverage",
        phase: "crud-skipped",
        result: "skipped",
        message: `تست CRUD خودکار برای این ماژول اجرا نشد (${module.crud.mode}).`,
        suggestion: module.crud.reason,
      }),
    );
    return issues;
  }

  if (!module.endpoints.list) {
    emit(
      runtimeIssue(module, {
        severity: "critical",
        category: "crud-runtime",
        phase: "crud-list",
        result: "failed",
        message: "endpoint فهرست برای تست runtime ثبت نشده است.",
        suggestion: "endpoint list را به registry اضافه کنید.",
      }),
    );
    return issues;
  }

  if (module.crud.mode === "read-only") {
    phase("crud-read");
    const result = await executor(module.endpoints.list, { signal });
    emit(
      runtimeIssue(module, {
        severity: isSuccess(result.status) ? "info" : "critical",
        category: "crud-runtime",
        phase: "crud-list",
        endpoint: module.endpoints.list.path,
        method: module.endpoints.list.method,
        result: isSuccess(result.status) ? "passed" : "failed",
        durationMs: result.durationMs,
        message: isSuccess(result.status)
          ? "دریافت فهرست با موفقیت انجام شد."
          : `دریافت فهرست با کد ${result.status} شکست خورد.`,
        details: maskSensitiveValue(result.body),
      }),
    );
    return issues;
  }

  const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const context = {
    suffix,
    prefix: "__frontend_contract_test__",
    resolved: {} as Record<string, JsonValue>,
  };
  let createdId: string | number | null = null;
  let deleted = false;
  let createBody: Record<string, JsonValue> | undefined;

  try {
    abortIfNeeded(signal);
    for (const dependency of module.crud.resolveDependencies ?? []) {
      phase("crud-read");
      const dependencyResult = await executor(dependency.endpoint, { signal });
      if (!isSuccess(dependencyResult.status)) {
        emit(
          runtimeIssue(module, {
            severity: dependency.required === false ? "warning" : "critical",
            category: "crud-runtime",
            phase: "dependency-resolution",
            endpoint: dependency.endpoint.path,
            method: dependency.endpoint.method,
            result: "failed",
            durationMs: dependencyResult.durationMs,
            message: `دریافت وابستگی «${dependency.key}» با کد ${dependencyResult.status} شکست خورد.`,
            suggestion: dependency.reason,
            details: maskSensitiveValue(dependencyResult.body),
          }),
        );
        if (dependency.required !== false) return issues;
        continue;
      }
      const value = dependency.pick(dependencyResult.body);
      if (value === undefined || value === null) {
        emit(
          runtimeIssue(module, {
            severity: dependency.required === false ? "warning" : "critical",
            category: "crud-runtime",
            phase: "dependency-resolution",
            endpoint: dependency.endpoint.path,
            method: dependency.endpoint.method,
            result: "failed",
            message: `رکورد معتبر برای وابستگی «${dependency.key}» پیدا نشد.`,
            suggestion: dependency.reason,
          }),
        );
        if (dependency.required !== false) return issues;
      } else {
        context.resolved[dependency.key] = value;
      }
    }

    if (!module.endpoints.create || !module.crud.createBody) {
      emit(
        runtimeIssue(module, {
          severity: "critical",
          category: "crud-runtime",
          phase: "crud-create",
          result: "failed",
          message: "تنظیمات endpoint یا داده ایجاد برای CRUD کامل ناقص است.",
        }),
      );
      return issues;
    }

    phase("crud-create");
    createBody = module.crud.createBody(context);
    const createResult = await executor(module.endpoints.create, {
      body: createBody,
      signal,
    });
    const created = objectRecord(createResult.body);
    const idField = module.crud.idField ?? "id";
    const rawId = created?.[idField];
    if (typeof rawId === "string" || typeof rawId === "number")
      createdId = rawId;
    const createPassed = isSuccess(createResult.status) && createdId !== null;
    emit(
      runtimeIssue(module, {
        severity: createPassed ? "info" : "critical",
        category: "crud-runtime",
        phase: "crud-create",
        endpoint: module.endpoints.create.path,
        method: module.endpoints.create.method,
        result: createPassed ? "passed" : "failed",
        durationMs: createResult.durationMs,
        message: createPassed
          ? `رکورد تست با شناسه ${createdId} ایجاد شد.`
          : `ایجاد رکورد تست ناموفق بود یا شناسه برنگشت (کد ${createResult.status}).`,
        details: maskSensitiveValue({
          request: createBody,
          response: createResult.body,
        }),
      }),
    );
    if (!createPassed || createdId === null) return issues;
    const recordId = createdId;

    abortIfNeeded(signal);
    if (module.endpoints.detail) {
      phase("crud-read");
      const detailEndpoint = withId(module.endpoints.detail, recordId);
      const detailResult = await executor(detailEndpoint, { signal });
      emit(
        runtimeIssue(module, {
          severity: isSuccess(detailResult.status) ? "info" : "critical",
          category: "crud-runtime",
          phase: "crud-detail",
          endpoint: detailEndpoint.path,
          method: detailEndpoint.method,
          result: isSuccess(detailResult.status) ? "passed" : "failed",
          durationMs: detailResult.durationMs,
          message: isSuccess(detailResult.status)
            ? "رکورد ایجادشده از endpoint جزئیات خوانده شد."
            : `خواندن جزئیات با کد ${detailResult.status} شکست خورد.`,
          details: maskSensitiveValue(detailResult.body),
        }),
      );
    }

    phase("crud-read");
    const listResult = await executor(module.endpoints.list, { signal });
    const existsInList = normalizeCollection(listResult.body).some((item) => {
      const record = objectRecord(item);
      return sameIdentifier(record?.[module.crud.idField ?? "id"], recordId);
    });
    emit(
      runtimeIssue(module, {
        severity:
          isSuccess(listResult.status) && existsInList ? "info" : "error",
        category: "crud-runtime",
        phase: "crud-list-verify",
        endpoint: module.endpoints.list.path,
        method: module.endpoints.list.method,
        result:
          isSuccess(listResult.status) && existsInList ? "passed" : "failed",
        durationMs: listResult.durationMs,
        message: existsInList
          ? "رکورد ایجادشده در پاسخ فهرست مشاهده شد."
          : "رکورد ایجادشده در فهرست پیدا نشد.",
      }),
    );

    if (module.endpoints.update && module.crud.updateBody) {
      abortIfNeeded(signal);
      phase("crud-update");
      const updateBody = module.crud.updateBody(context, created ?? {});
      const updateEndpoint = withId(module.endpoints.update, recordId);
      const updateResult = await executor(updateEndpoint, {
        body: updateBody,
        signal,
      });
      const updateAccepted = isSuccess(updateResult.status);
      emit(
        runtimeIssue(module, {
          severity: updateAccepted ? "info" : "error",
          category: "crud-runtime",
          phase: "crud-update",
          endpoint: updateEndpoint.path,
          method: updateEndpoint.method,
          result: updateAccepted ? "passed" : "failed",
          durationMs: updateResult.durationMs,
          message: updateAccepted
            ? "درخواست ویرایش رکورد تست پذیرفته شد."
            : `ویرایش با کد ${updateResult.status} شکست خورد.`,
          details: maskSensitiveValue({
            request: updateBody,
            response: updateResult.body,
          }),
        }),
      );

      if (updateAccepted) {
        phase("crud-read");
        let verifyResult: ContractHttpResult;
        let persisted = false;
        if (module.endpoints.detail) {
          const verifyEndpoint = withId(module.endpoints.detail, recordId);
          verifyResult = await executor(verifyEndpoint, { signal });
          persisted =
            isSuccess(verifyResult.status) &&
            recordMatches(objectRecord(verifyResult.body), updateBody);
        } else {
          verifyResult = await executor(module.endpoints.list, { signal });
          const verifiedRecord =
            normalizeCollection(verifyResult.body)
              .map(objectRecord)
              .find((record) =>
                sameIdentifier(record?.[module.crud.idField ?? "id"], recordId),
              ) ?? null;
          persisted =
            isSuccess(verifyResult.status) &&
            recordMatches(verifiedRecord, updateBody);
        }
        emit(
          runtimeIssue(module, {
            severity: persisted ? "info" : "error",
            category: "crud-runtime",
            phase: "crud-update-verify",
            endpoint: module.endpoints.detail
              ? withId(module.endpoints.detail, recordId).path
              : module.endpoints.list.path,
            method:
              module.endpoints.detail?.method ?? module.endpoints.list.method,
            result: persisted ? "passed" : "failed",
            durationMs: verifyResult.durationMs,
            message: persisted
              ? "مقادیر ویرایش‌شده پس از خواندن مجدد پایدار بودند."
              : "پاسخ خواندن مجدد با payload ویرایش‌شده تطابق ندارد.",
            details: maskSensitiveValue({
              expected: updateBody,
              response: verifyResult.body,
            }),
          }),
        );
      }
    }

    if (module.endpoints.delete) {
      abortIfNeeded(signal);
      phase("crud-delete");
      const deleteEndpoint = withId(module.endpoints.delete, recordId);
      const deleteResult = await executor(deleteEndpoint, { signal });
      const deleteAccepted = isSuccess(deleteResult.status);
      emit(
        runtimeIssue(module, {
          severity: deleteAccepted ? "info" : "critical",
          category: deleteAccepted ? "crud-runtime" : "cleanup-failure",
          phase: "crud-delete",
          endpoint: deleteEndpoint.path,
          method: deleteEndpoint.method,
          result: deleteAccepted ? "passed" : "failed",
          durationMs: deleteResult.durationMs,
          message: deleteAccepted
            ? "درخواست حذف رکورد موقت پذیرفته شد."
            : `حذف رکورد تست با کد ${deleteResult.status} شکست خورد.`,
          details: maskSensitiveValue(deleteResult.body),
        }),
      );

      if (deleteAccepted) {
        phase("crud-read");
        const verifyDeleteResult = await executor(module.endpoints.list, {
          signal,
        });
        const remaining = normalizeCollection(verifyDeleteResult.body)
          .map(objectRecord)
          .find((record) =>
            sameIdentifier(record?.[module.crud.idField ?? "id"], recordId),
          );
        const removed = !remaining;
        const softDeleted =
          module.crud.softDelete === true && remaining?.is_active === false;
        deleted =
          isSuccess(verifyDeleteResult.status) && (removed || softDeleted);
        emit(
          runtimeIssue(module, {
            severity: deleted ? "info" : "critical",
            category: deleted ? "crud-runtime" : "cleanup-failure",
            phase: "crud-delete-verify",
            endpoint: module.endpoints.list.path,
            method: module.endpoints.list.method,
            result: deleted ? "passed" : "failed",
            durationMs: verifyDeleteResult.durationMs,
            message: removed
              ? "رکورد موقت پس از حذف دیگر در فهرست وجود ندارد."
              : softDeleted
                ? "رکورد موقت طبق قرارداد soft-delete غیرفعال شد."
                : "رکورد موقت پس از حذف هنوز در فهرست فعال دیده می‌شود.",
            details: maskSensitiveValue(remaining ?? null),
          }),
        );
      }
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError")
      throw error;
    emit(
      runtimeIssue(module, {
        severity: "critical",
        category: "crud-runtime",
        phase: "crud-exception",
        result: "failed",
        message:
          error instanceof Error
            ? error.message
            : "خطای ناشناخته در اجرای CRUD رخ داد.",
      }),
    );
  } finally {
    if (createdId !== null && !deleted && module.endpoints.delete) {
      phase("cleanup");
      try {
        const cleanupEndpoint = withId(module.endpoints.delete, createdId);
        // Cancellation stops the audit queue, but cleanup must still receive a live signal.
        const cleanupSignal = signal.aborted
          ? new AbortController().signal
          : signal;
        const cleanupResult = await executor(cleanupEndpoint, {
          signal: cleanupSignal,
        });
        const cleaned = isSuccess(cleanupResult.status);
        emit(
          runtimeIssue(module, {
            severity: cleaned ? "info" : "critical",
            category: cleaned ? "crud-runtime" : "cleanup-failure",
            phase: "cleanup-finally",
            endpoint: cleanupEndpoint.path,
            method: cleanupEndpoint.method,
            result: cleaned ? "passed" : "failed",
            durationMs: cleanupResult.durationMs,
            message: cleaned
              ? "پاک‌سازی نهایی رکورد موقت انجام شد."
              : `پاک‌سازی نهایی با کد ${cleanupResult.status} شکست خورد؛ رکورد ${createdId} نیازمند بررسی دستی است.`,
            details: maskSensitiveValue(cleanupResult.body),
          }),
        );
      } catch (cleanupError) {
        emit(
          runtimeIssue(module, {
            severity: "critical",
            category: "cleanup-failure",
            phase: "cleanup-finally",
            result: "failed",
            message: `پاک‌سازی رکورد موقت ${createdId} با exception شکست خورد.`,
            suggestion:
              cleanupError instanceof Error
                ? cleanupError.message
                : "بررسی دستی backend لازم است.",
          }),
        );
      }
    }
  }
  return issues;
};

export const runWithConcurrency = async <T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>,
): Promise<R[]> => {
  const results = new Array<R>(items.length);
  let nextIndex = 0;
  const runners = Array.from(
    { length: Math.max(1, Math.min(limit, items.length || 1)) },
    async () => {
      while (nextIndex < items.length) {
        const index = nextIndex++;
        results[index] = await worker(items[index]);
      }
    },
  );
  await Promise.all(runners);
  return results;
};

/**
 * Runs mutating CRUD audits serially before read-only smoke checks.
 *
 * CRUD modules may resolve dependencies from live list endpoints. Running them
 * concurrently can make one temporary audit record become another module's
 * dependency (for example, a temporary section attached to a temporary
 * building), causing valid backend delete guards to be reported as failures.
 */
export const runSafeAuditQueue = async <T, R>(
  mutationTasks: T[],
  readOnlyTasks: T[],
  readOnlyConcurrency: number,
  worker: (item: T) => Promise<R>,
): Promise<R[]> => {
  const mutationResults = await runWithConcurrency(mutationTasks, 1, worker);
  const readOnlyResults = await runWithConcurrency(
    readOnlyTasks,
    readOnlyConcurrency,
    worker,
  );
  return [...mutationResults, ...readOnlyResults];
};
