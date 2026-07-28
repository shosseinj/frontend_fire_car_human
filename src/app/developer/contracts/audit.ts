import type { DeveloperEndpoint, JsonValue } from "../types";
import type {
  AuditIssue,
  AuditSeverity,
  AuditSummary,
  BackendContractSnapshot,
  BackendFieldContract,
  FrontendFieldDefinition,
  FrontendModuleContract,
  FrontendSurface,
} from "./types";

const canonicalEndpointPath = (path: string) =>
  path
    .trim()
    .replace(/\/{2,}/g, "/")
    // OpenAPI path-parameter names are implementation details. The frontend
    // may call `{id}` while FastAPI publishes `{cam_id}` for the same route.
    .replace(/\{[^}]+\}/g, "{param}");

const endpointKey = (method: string, path: string) =>
  `${method.toUpperCase()}::${canonicalEndpointPath(path)}`;
const fieldKey = (field: FrontendFieldDefinition) =>
  field.backendField ?? field.field;

const canonicalFieldName = (value: string) =>
  value
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toLowerCase();

const editDistance = (left: string, right: string) => {
  const previous = Array.from(
    { length: right.length + 1 },
    (_, index) => index,
  );
  for (let leftIndex = 1; leftIndex <= left.length; leftIndex += 1) {
    let diagonal = previous[0];
    previous[0] = leftIndex;
    for (let rightIndex = 1; rightIndex <= right.length; rightIndex += 1) {
      const above = previous[rightIndex];
      const cost = left[leftIndex - 1] === right[rightIndex - 1] ? 0 : 1;
      previous[rightIndex] = Math.min(
        previous[rightIndex] + 1,
        previous[rightIndex - 1] + 1,
        diagonal + cost,
      );
      diagonal = above;
    }
  }
  return previous[right.length];
};

const findLikelyBackendField = (
  frontendName: string,
  backendNames: string[],
) => {
  const canonicalFrontend = canonicalFieldName(frontendName);
  let best: { name: string; distance: number } | null = null;
  for (const name of backendNames) {
    const canonicalBackend = canonicalFieldName(name);
    const distance = editDistance(canonicalFrontend, canonicalBackend);
    const equivalent =
      canonicalFrontend === canonicalBackend ||
      canonicalFrontend.replace(/_id$/, "") ===
        canonicalBackend.replace(/_id$/, "");
    if (equivalent) return name;
    if (!best || distance < best.distance) best = { name, distance };
  }
  if (!best) return undefined;
  const threshold = Math.max(
    1,
    Math.min(3, Math.floor(canonicalFrontend.length / 4)),
  );
  return best.distance <= threshold ? best.name : undefined;
};

const createIssue = (
  module: FrontendModuleContract,
  issue: Omit<
    AuditIssue,
    "id" | "moduleKey" | "moduleTitle" | "frontendRoute" | "createdAt"
  >,
): AuditIssue => ({
  ...issue,
  id: `${module.key}-${issue.category}-${issue.phase}-${issue.field ?? "general"}-${Math.random().toString(36).slice(2, 8)}`,
  moduleKey: module.key,
  moduleTitle: module.title,
  frontendRoute: module.route,
  createdAt: new Date().toISOString(),
});

const schemaFieldDescription = (field: BackendFieldContract) => {
  const flags = [
    field.required ? "required" : "optional",
    field.nullable ? "nullable" : "non-null",
  ];
  if (field.enum?.length) flags.push(`enum: ${field.enum.join(" | ")}`);
  return `${field.type} · ${flags.join(" · ")}`;
};

const frontendFieldDescription = (field: FrontendFieldDefinition) => {
  const flags = [field.type, field.required ? "required" : "optional"];
  if (field.nullable) flags.push("nullable");
  if (field.clearable) flags.push("clearable");
  if (field.enumValues?.length)
    flags.push(`enum: ${field.enumValues.join(" | ")}`);
  return flags.join(" · ");
};

const findIgnore = (
  module: FrontendModuleContract,
  field: string,
  surface: FrontendSurface,
) =>
  module.ignoredBackendFields.find(
    (item) => item.field === field && item.ignoreFor.includes(surface),
  );

const getFieldMap = (
  module: FrontendModuleContract,
  surface: FrontendSurface,
) => new Map(module.fields[surface].map((field) => [fieldKey(field), field]));

const compatibleType = (
  backend: BackendFieldContract,
  frontend: FrontendFieldDefinition,
) => {
  if (
    backend.type === frontend.type ||
    backend.type === "unknown" ||
    frontend.type === "unknown"
  )
    return true;
  if (
    ["date", "time", "datetime"].includes(backend.type) &&
    frontend.type === "string"
  )
    return true;
  if (backend.type === "integer" && frontend.type === "number") return true;
  return false;
};

const compareField = (
  module: FrontendModuleContract,
  fieldName: string,
  backend: BackendFieldContract,
  frontend: FrontendFieldDefinition,
  phase: string,
  endpoint?: string,
): AuditIssue[] => {
  const issues: AuditIssue[] = [];
  if (!compatibleType(backend, frontend)) {
    issues.push(
      createIssue(module, {
        severity: "error",
        category: "type-mismatch",
        phase,
        endpoint,
        field: fieldName,
        required: backend.required,
        backendDefinition: schemaFieldDescription(backend),
        frontendDefinition: frontendFieldDescription(frontend),
        result: "failed",
        message: `نوع فیلد «${fieldName}» بین backend و frontend یکسان نیست.`,
        suggestion: `نوع frontend را با ${backend.type} هماهنگ یا تبدیل payload/response را صریح ثبت کنید.`,
      }),
    );
  }
  if (backend.nullable && frontend.nullable === false) {
    issues.push(
      createIssue(module, {
        severity: "warning",
        category: "nullability-mismatch",
        phase,
        endpoint,
        field: fieldName,
        required: backend.required,
        backendDefinition: schemaFieldDescription(backend),
        frontendDefinition: frontendFieldDescription(frontend),
        result: "failed",
        message: `backend برای «${fieldName}» مقدار null را می‌پذیرد اما قرارداد frontend آن را non-null ثبت کرده است.`,
        suggestion: "fallback نمایشی و نوع nullable را اضافه کنید.",
      }),
    );
  }
  if (
    backend.nullable &&
    (phase === "create-form" || phase === "edit-form") &&
    frontend.clearable === false
  ) {
    issues.push(
      createIssue(module, {
        severity: "warning",
        category: "nullability-mismatch",
        phase,
        endpoint,
        field: fieldName,
        required: backend.required,
        backendDefinition: schemaFieldDescription(backend),
        frontendDefinition: frontendFieldDescription(frontend),
        result: "failed",
        message: `فیلد nullable «${fieldName}» در frontend قابلیت پاک‌کردن صریح ندارد.`,
        suggestion:
          "گزینه خالی/null و تبدیل empty string به null را اضافه کنید.",
      }),
    );
  }
  if (backend.enum?.length && frontend.enumValues?.length) {
    const backendValues = new Set(backend.enum.map(String));
    const frontendValues = new Set(frontend.enumValues.map(String));
    const missing = [...backendValues].filter(
      (value) => !frontendValues.has(value),
    );
    const extra = [...frontendValues].filter(
      (value) => !backendValues.has(value),
    );
    if (missing.length || extra.length) {
      issues.push(
        createIssue(module, {
          severity: "error",
          category: "enum-mismatch",
          phase,
          endpoint,
          field: fieldName,
          required: backend.required,
          backendDefinition: schemaFieldDescription(backend),
          frontendDefinition: frontendFieldDescription(frontend),
          result: "failed",
          message: `گزینه‌های enum فیلد «${fieldName}» همگام نیستند.`,
          suggestion: `مقادیر کمبود: ${missing.join(", ") || "—"}؛ مقادیر اضافی: ${extra.join(", ") || "—"}`,
        }),
      );
    }
  }
  return issues;
};

const compareRequestSchema = (
  module: FrontendModuleContract,
  snapshot: BackendContractSnapshot,
  kind: "create" | "update",
): AuditIssue[] => {
  const endpoint = module.endpoints[kind];
  if (!endpoint?.schema) return [];
  const schema = snapshot.schemas[endpoint.schema];
  if (!schema) {
    return [
      createIssue(module, {
        severity: endpoint.optional ? "info" : "error",
        category: "response-mapping",
        phase: `${kind}-schema`,
        endpoint: endpoint.path,
        method: endpoint.method,
        result: endpoint.optional ? "skipped" : "failed",
        message: `schema «${endpoint.schema}» در snapshot تولیدشده پیدا نشد.`,
        suggestion:
          "manifest backend را با اسکریپت generator دوباره تولید کنید.",
      }),
    ];
  }

  const formSurface: FrontendSurface =
    kind === "create" ? "createForm" : "editForm";
  const payloadSurface: FrontendSurface =
    kind === "create" ? "createPayload" : "updatePayload";
  const form = getFieldMap(module, formSurface);
  const payload = getFieldMap(module, payloadSurface);
  const issues: AuditIssue[] = [];

  for (const [name, backendField] of Object.entries(schema.fields)) {
    if (backendField.excluded) continue;
    const formField = form.get(name);
    const payloadField = payload.get(name);
    const formIgnore = findIgnore(module, name, formSurface);
    const payloadIgnore = findIgnore(module, name, payloadSurface);

    if (!formField && !formIgnore) {
      issues.push(
        createIssue(module, {
          severity: backendField.required ? "critical" : "warning",
          category: backendField.required
            ? "required-field-mismatch"
            : "optional-field-coverage",
          phase: `${kind}-form`,
          endpoint: endpoint.path,
          method: endpoint.method,
          field: name,
          required: backendField.required,
          backendDefinition: schemaFieldDescription(backendField),
          result: "failed",
          message: `${backendField.required ? "فیلد الزامی" : "فیلد اختیاری"} backend «${name}» در فرم ${kind === "create" ? "ایجاد" : "ویرایش"} ثبت نشده است.`,
          suggestion: `فیلد را به ${formSurface} اضافه کنید یا دلیل حذف عمدی را ثبت کنید.`,
        }),
      );
    } else if (formIgnore) {
      issues.push(
        createIssue(module, {
          severity: "info",
          category: "intentional-ignore",
          phase: `${kind}-form`,
          endpoint: endpoint.path,
          method: endpoint.method,
          field: name,
          required: backendField.required,
          backendDefinition: schemaFieldDescription(backendField),
          result: "info",
          message: `فیلد «${name}» عمداً از ${formSurface} حذف شده است.`,
          suggestion: formIgnore.reason,
        }),
      );
    } else if (formField) {
      issues.push(
        ...compareField(
          module,
          name,
          backendField,
          formField,
          `${kind}-form`,
          endpoint.path,
        ),
      );
    }

    if (!payloadField && !payloadIgnore) {
      issues.push(
        createIssue(module, {
          severity: backendField.required ? "critical" : "warning",
          category: backendField.required
            ? "required-field-mismatch"
            : "optional-field-coverage",
          phase: `${kind}-payload`,
          endpoint: endpoint.path,
          method: endpoint.method,
          field: name,
          required: backendField.required,
          backendDefinition: schemaFieldDescription(backendField),
          result: "failed",
          message: `${backendField.required ? "فیلد الزامی" : "فیلد اختیاری"} backend «${name}» در payload ${kind === "create" ? "ایجاد" : "ویرایش"} وجود ندارد.`,
          suggestion: `فیلد را به ${payloadSurface} اضافه کنید یا ignore صریح ثبت کنید.`,
        }),
      );
    } else if (payloadIgnore) {
      issues.push(
        createIssue(module, {
          severity: "info",
          category: "intentional-ignore",
          phase: `${kind}-payload`,
          endpoint: endpoint.path,
          method: endpoint.method,
          field: name,
          required: backendField.required,
          backendDefinition: schemaFieldDescription(backendField),
          result: "info",
          message: `فیلد «${name}» عمداً از ${payloadSurface} حذف شده است.`,
          suggestion: payloadIgnore.reason,
        }),
      );
    } else if (payloadField) {
      issues.push(
        ...compareField(
          module,
          name,
          backendField,
          payloadField,
          `${kind}-payload`,
          endpoint.path,
        ),
      );
    }
  }

  const backendFieldNames = Object.entries(schema.fields)
    .filter(([, backendField]) => !backendField.excluded)
    .map(([name]) => name);
  for (const [name, frontendField] of payload) {
    if (!schema.fields[name]) {
      const likelyField = findLikelyBackendField(name, backendFieldNames);
      issues.push(
        createIssue(module, {
          severity: "error",
          category: likelyField
            ? "field-name-mismatch"
            : "frontend-field-missing-backend",
          phase: `${kind}-payload`,
          endpoint: endpoint.path,
          method: endpoint.method,
          field: name,
          frontendDefinition: frontendFieldDescription(frontendField),
          backendDefinition: likelyField
            ? schemaFieldDescription(schema.fields[likelyField])
            : undefined,
          result: "failed",
          message: likelyField
            ? `فیلد frontend «${name}» احتمالاً باید به فیلد backend «${likelyField}» نگاشت شود.`
            : `frontend فیلد «${name}» را ارسال می‌کند اما در schema backend «${endpoint.schema}» وجود ندارد.`,
          suggestion: likelyField
            ? `نام payload را به «${likelyField}» اصلاح یا mapping صریح frontendField/backendField ثبت کنید.`
            : "نام فیلد یا mapping را اصلاح کنید؛ typoهای شناخته‌شده را فقط با mapping صریح نگه دارید.",
        }),
      );
    }
  }
  return issues;
};

const collectionItemSchema = (
  snapshot: BackendContractSnapshot,
  schema: BackendContractSnapshot["schemas"][string],
) => {
  for (const fieldName of ["items", "data", "results", "records"]) {
    const field = schema.fields[fieldName];
    if (
      !field ||
      field.type !== "array" ||
      !field.items ||
      typeof field.items !== "object"
    )
      continue;
    const itemSchemaName =
      "schema" in field.items && typeof field.items.schema === "string"
        ? field.items.schema
        : undefined;
    if (itemSchemaName && snapshot.schemas[itemSchemaName]) {
      return snapshot.schemas[itemSchemaName];
    }
  }
  return schema;
};

const compareResponseSchema = (
  module: FrontendModuleContract,
  snapshot: BackendContractSnapshot,
): AuditIssue[] => {
  const endpoint = module.endpoints.list ?? module.endpoints.detail;
  if (!endpoint?.schema) return [];
  const declaredSchema = snapshot.schemas[endpoint.schema];
  if (!declaredSchema) return [];
  // Paginated/list wrappers describe transport metadata. Frontend row mapping
  // and table coverage must be compared with the item model, not with fields
  // such as items/total/skip/limit on the envelope itself.
  const schema = collectionItemSchema(snapshot, declaredSchema);
  const table = getFieldMap(module, "table");
  const detail = getFieldMap(module, "detailView");
  const mapping = getFieldMap(module, "responseMapping");
  const issues: AuditIssue[] = [];

  for (const [name, backendField] of Object.entries(schema.fields)) {
    if (backendField.excluded) continue;
    const mapped = mapping.get(name);
    const displayed = table.get(name) ?? detail.get(name);
    const mappingIgnore = findIgnore(module, name, "responseMapping");
    const tableIgnore =
      findIgnore(module, name, "table") ??
      findIgnore(module, name, "detailView");

    if (!mapped && !mappingIgnore) {
      issues.push(
        createIssue(module, {
          severity: backendField.required ? "error" : "warning",
          category: "response-mapping",
          phase: "response-mapping",
          endpoint: endpoint.path,
          method: endpoint.method,
          field: name,
          required: backendField.required,
          backendDefinition: schemaFieldDescription(backendField),
          result: "failed",
          message: `فیلد پاسخ «${name}» در normalization/type frontend ثبت نشده است.`,
          suggestion:
            "نوع response و mapper صفحه را بروزرسانی کنید یا ignore صریح ثبت کنید.",
        }),
      );
    } else if (mapped) {
      issues.push(
        ...compareField(
          module,
          name,
          backendField,
          mapped,
          "response-mapping",
          endpoint.path,
        ),
      );
    }

    if (!displayed && !tableIgnore) {
      issues.push(
        createIssue(module, {
          severity: backendField.required ? "error" : "warning",
          category: "table-coverage",
          phase: "table-detail-coverage",
          endpoint: endpoint.path,
          method: endpoint.method,
          field: name,
          required: backendField.required,
          backendDefinition: schemaFieldDescription(backendField),
          result: "failed",
          message: `فیلد پاسخ «${name}» نه در جدول و نه در نمای جزئیات نمایش داده می‌شود.`,
          suggestion:
            "ستون/نمای جزئیات اضافه کنید یا حذف عمدی را با دلیل ثبت کنید.",
        }),
      );
    }
  }

  const backendResponseFieldNames = Object.entries(schema.fields)
    .filter(([, backendField]) => !backendField.excluded)
    .map(([name]) => name);
  for (const [name, frontendField] of mapping) {
    if (!schema.fields[name]) {
      const likelyField = findLikelyBackendField(
        name,
        backendResponseFieldNames,
      );
      issues.push(
        createIssue(module, {
          severity: likelyField ? "error" : "warning",
          category: likelyField ? "field-name-mismatch" : "response-mapping",
          phase: "response-mapping",
          endpoint: endpoint.path,
          method: endpoint.method,
          field: name,
          frontendDefinition: frontendFieldDescription(frontendField),
          backendDefinition: likelyField
            ? schemaFieldDescription(schema.fields[likelyField])
            : undefined,
          result: "failed",
          message: likelyField
            ? `فیلد پاسخ frontend «${name}» احتمالاً mapping اشتباه فیلد backend «${likelyField}» است.`
            : `frontend فیلد پاسخ «${name}» را انتظار دارد اما در schema «${schema.name}» نیست.`,
          suggestion: likelyField
            ? `backendField را روی «${likelyField}» تنظیم یا mapper پاسخ را اصلاح کنید.`
            : "بررسی کنید فیلد computed/runtime است یا type frontend قدیمی شده است.",
        }),
      );
    }
  }
  return issues;
};

const compareFormPayloadConsistency = (
  module: FrontendModuleContract,
): AuditIssue[] => {
  const pairs: Array<[FrontendSurface, FrontendSurface, string]> = [
    ["createForm", "createPayload", "create"],
    ["editForm", "updatePayload", "update"],
  ];
  const issues: AuditIssue[] = [];
  for (const [formSurface, payloadSurface, phase] of pairs) {
    const form = getFieldMap(module, formSurface);
    const payload = getFieldMap(module, payloadSurface);
    for (const [name, field] of form) {
      if (!payload.has(name) && !findIgnore(module, name, payloadSurface)) {
        issues.push(
          createIssue(module, {
            severity: "error",
            category: "create-update-inconsistency",
            phase: `${phase}-form-payload`,
            field: name,
            frontendDefinition: frontendFieldDescription(field),
            result: "failed",
            message: `فیلد «${name}» در ${formSurface} وجود دارد اما در ${payloadSurface} ارسال نمی‌شود.`,
            suggestion:
              "payload builder را هماهنگ کنید یا دلیل عدم ارسال را ثبت کنید.",
          }),
        );
      }
    }
    for (const [name, field] of payload) {
      if (!form.has(name) && !findIgnore(module, name, formSurface)) {
        issues.push(
          createIssue(module, {
            severity: "warning",
            category: "create-update-inconsistency",
            phase: `${phase}-payload-form`,
            field: name,
            frontendDefinition: frontendFieldDescription(field),
            result: "failed",
            message: `فیلد «${name}» در ${payloadSurface} ارسال می‌شود اما در ${formSurface} ثبت نشده است.`,
            suggestion:
              "منبع مقدار payload را در registry ثبت یا کنترل فرم را اضافه کنید.",
          }),
        );
      }
    }
  }
  return issues;
};

const compareRelations = (
  module: FrontendModuleContract,
  liveKeys: Set<string>,
): AuditIssue[] => {
  const issues: AuditIssue[] = [];
  for (const relation of module.relations ?? []) {
    const createField =
      relation.createField === null
        ? null
        : (relation.createField ?? relation.idField);
    const updateField =
      relation.updateField === null
        ? null
        : (relation.updateField ?? relation.idField);
    const create = createField
      ? getFieldMap(module, "createPayload").get(createField)
      : undefined;
    const update = updateField
      ? getFieldMap(module, "updatePayload").get(updateField)
      : undefined;
    if (createField && !create && module.endpoints.create) {
      issues.push(
        createIssue(module, {
          severity: "error",
          category: "relation-mismatch",
          phase: "relation-create",
          field: relation.idField,
          result: "failed",
          message: `شناسه رابطه «${relation.idField}» در payload ایجاد وجود ندارد.`,
          suggestion:
            "ID انتخاب‌شده ComboBox را با نوع صحیح به backend ارسال کنید.",
        }),
      );
    }
    if (updateField && !update && module.endpoints.update) {
      issues.push(
        createIssue(module, {
          severity: "error",
          category: "relation-mismatch",
          phase: "relation-update",
          field: relation.idField,
          result: "failed",
          message: `شناسه رابطه «${relation.idField}» در payload ویرایش وجود ندارد.`,
          suggestion: "edit initialization و update payload را هماهنگ کنید.",
        }),
      );
    }
    if (
      relation.optionsEndpoint &&
      !liveKeys.has(endpointKey("GET", relation.optionsEndpoint))
    ) {
      issues.push(
        createIssue(module, {
          severity: "critical",
          category: "endpoint-mismatch",
          phase: "relation-options",
          endpoint: relation.optionsEndpoint,
          method: "GET",
          field: relation.idField,
          result: "failed",
          message: `endpoint گزینه‌های رابطه «${relation.idField}» در قرارداد زنده backend پیدا نشد.`,
          suggestion: "URL ComboBox یا endpoint backend را بررسی کنید.",
        }),
      );
    }
  }
  return issues;
};

export const auditFrontendContracts = (
  modules: FrontendModuleContract[],
  snapshot: BackendContractSnapshot,
  liveEndpoints: DeveloperEndpoint[],
): AuditIssue[] => {
  const liveKeys = new Set(
    liveEndpoints.map((item) => endpointKey(item.method, item.path)),
  );
  const issues: AuditIssue[] = [];

  for (const moduleContract of modules) {
    const routeConfigured = moduleContract.route.startsWith("/");
    const hasReadableEndpoint = Boolean(
      moduleContract.endpoints.list ??
      moduleContract.endpoints.detail ??
      moduleContract.endpoints.create,
    );
    issues.push(
      createIssue(moduleContract, {
        severity: routeConfigured && hasReadableEndpoint ? "info" : "critical",
        category: "page-smoke",
        phase: "page-registration",
        result: routeConfigured && hasReadableEndpoint ? "passed" : "failed",
        message:
          routeConfigured && hasReadableEndpoint
            ? `صفحه «${moduleContract.route}» در registry ثبت شده و حداقل یک endpoint عملیاتی دارد.`
            : "مسیر صفحه یا endpoint پایه در registry ناقص است.",
        suggestion:
          routeConfigured && hasReadableEndpoint
            ? "ثبت صفحه و قرارداد اولیه معتبر است."
            : "route و حداقل endpoint list/detail/create را ثبت کنید.",
      }),
    );

    for (const [operation, endpoint] of Object.entries(
      moduleContract.endpoints,
    )) {
      if (!endpoint) continue;
      const exists = liveKeys.has(endpointKey(endpoint.method, endpoint.path));
      if (!exists) {
        issues.push(
          createIssue(moduleContract, {
            severity: endpoint.optional ? "info" : "critical",
            category: "endpoint-mismatch",
            phase: `endpoint-${operation}`,
            endpoint: endpoint.path,
            method: endpoint.method,
            result: endpoint.optional ? "skipped" : "failed",
            message: `endpoint ${endpoint.method} ${endpoint.path} در قرارداد زنده backend پیدا نشد.`,
            suggestion:
              endpoint.reason ??
              "URL و متد صفحه frontend را با backend هماهنگ کنید.",
          }),
        );
      }
    }
    issues.push(...compareRequestSchema(moduleContract, snapshot, "create"));
    issues.push(...compareRequestSchema(moduleContract, snapshot, "update"));
    issues.push(...compareResponseSchema(moduleContract, snapshot));
    issues.push(...compareFormPayloadConsistency(moduleContract));
    issues.push(...compareRelations(moduleContract, liveKeys));

    const declaredOps = Object.values(moduleContract.endpoints).filter(
      Boolean,
    ).length;
    if (!declaredOps) {
      issues.push(
        createIssue(moduleContract, {
          severity: "critical",
          category: "crud-coverage",
          phase: "module-registration",
          result: "failed",
          message: "هیچ endpoint برای این صفحه ثبت نشده است.",
          suggestion: "حداقل عملیات list/detail یا دلیل manual را ثبت کنید.",
        }),
      );
    }
  }
  return issues;
};

export const calculateAuditSummary = (
  modules: number,
  endpointsChecked: number,
  issues: AuditIssue[],
): AuditSummary => {
  const count = (severity: AuditSeverity) =>
    issues.filter((issue) => issue.severity === severity).length;
  const critical = count("critical");
  const errors = count("error");
  const warnings = count("warning");
  const info = count("info");
  const cleanupFailures = issues.filter(
    (issue) => issue.category === "cleanup-failure",
  ).length;
  const crudPassed = issues.filter(
    (issue) => issue.category === "crud-runtime" && issue.result === "passed",
  ).length;
  const crudFailed = issues.filter(
    (issue) => issue.category === "crud-runtime" && issue.result === "failed",
  ).length;
  let score = Math.max(
    0,
    100 - critical * 25 - errors * 8 - warnings * 2 - cleanupFailures * 20,
  );
  if (critical > 0) score = Math.min(score, 49);
  return {
    modules,
    endpointsChecked,
    crudPassed,
    crudFailed,
    issues: issues.filter((issue) => issue.result === "failed").length,
    critical,
    errors,
    warnings,
    info,
    cleanupFailures,
    score,
  };
};

/**
 * Counts the live backend endpoints covered by an audit run.
 *
 * A complete frontend/backend run receives the entire live endpoint catalog,
 * therefore its checked-endpoint metric must match the catalog total. For a
 * partial module selection, only live endpoints explicitly registered by the
 * selected frontend contracts are counted.
 */
export const calculateAuditEndpointCount = (
  modules: FrontendModuleContract[],
  liveEndpoints: DeveloperEndpoint[],
  includeEntireLiveCatalog: boolean,
) => {
  if (!modules.length || !liveEndpoints.length) return 0;
  if (includeEntireLiveCatalog) return liveEndpoints.length;

  const registeredKeys = new Set(
    modules.flatMap((module) =>
      Object.values(module.endpoints)
        .filter((endpoint): endpoint is NonNullable<typeof endpoint> => Boolean(endpoint))
        .map((endpoint) => endpointKey(endpoint.method, endpoint.path)),
    ),
  );

  return liveEndpoints.filter((endpoint) =>
    registeredKeys.has(endpointKey(endpoint.method, endpoint.path)),
  ).length;
};

export const issueToDetailRows = (issue: AuditIssue) => {
  const rows = [
    ["پیام", issue.message],
    ["پیشنهاد", issue.suggestion ?? "—"],
    ["تعریف backend", issue.backendDefinition ?? "—"],
    ["تعریف frontend", issue.frontendDefinition ?? "—"],
    [
      "endpoint",
      issue.endpoint ? `${issue.method ?? ""} ${issue.endpoint}`.trim() : "—",
    ],
    ["فاز", issue.phase],
    ["مسیر صفحه", issue.frontendRoute],
  ];
  if (issue.details !== undefined)
    rows.push(["جزئیات فنی", JSON.stringify(issue.details, null, 2)]);
  return rows.map(([label, value], index) => ({
    id: `${issue.id}-${index}`,
    label,
    value,
  }));
};

export const issuesToCsv = (issues: AuditIssue[]) => {
  const headers = [
    "severity",
    "module",
    "route",
    "endpoint",
    "method",
    "category",
    "phase",
    "field",
    "required",
    "result",
    "message",
    "suggestion",
  ];
  const escape = (value: unknown) =>
    `"${String(value ?? "").replace(/"/g, '""')}"`;
  return [
    headers.join(","),
    ...issues.map((issue) =>
      [
        issue.severity,
        issue.moduleTitle,
        issue.frontendRoute,
        issue.endpoint,
        issue.method,
        issue.category,
        issue.phase,
        issue.field,
        issue.required,
        issue.result,
        issue.message,
        issue.suggestion,
      ]
        .map(escape)
        .join(","),
    ),
  ].join("\n");
};

export const issuesToMarkdown = (
  summary: AuditSummary,
  issues: AuditIssue[],
) => {
  const lines = [
    "# Frontend–Backend Contract Audit",
    "",
    `- Compatibility score: ${summary.score}/100`,
    `- Critical: ${summary.critical}`,
    `- Errors: ${summary.errors}`,
    `- Warnings: ${summary.warnings}`,
    `- CRUD passed: ${summary.crudPassed}`,
    `- CRUD failed: ${summary.crudFailed}`,
    "",
    "| Severity | Module | Category | Field | Message |",
    "|---|---|---|---|---|",
    ...issues.map(
      (issue) =>
        `| ${issue.severity} | ${issue.moduleTitle} | ${issue.category} | ${issue.field ?? "—"} | ${issue.message.replace(/\|/g, "\\|")} |`,
    ),
  ];
  return lines.join("\n");
};

export const asJsonValue = (value: unknown): JsonValue =>
  JSON.parse(JSON.stringify(value)) as JsonValue;
