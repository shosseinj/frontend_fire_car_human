import type { HttpMethod, JsonValue } from "../types";

export type ContractFieldType =
  | "string"
  | "integer"
  | "number"
  | "boolean"
  | "date"
  | "time"
  | "datetime"
  | "array"
  | "object"
  | "unknown";

export type FrontendSurface =
  | "table"
  | "createForm"
  | "editForm"
  | "detailView"
  | "filters"
  | "createPayload"
  | "updatePayload"
  | "responseMapping";

export type CrudTestMode =
  "full" | "read-only" | "create-update-cleanup" | "contract-only" | "manual";

export type AuditSeverity = "critical" | "error" | "warning" | "info";

export type AuditCategory =
  | "endpoint-mismatch"
  | "backend-field-missing-frontend"
  | "frontend-field-missing-backend"
  | "field-name-mismatch"
  | "type-mismatch"
  | "required-field-mismatch"
  | "optional-field-coverage"
  | "nullability-mismatch"
  | "enum-mismatch"
  | "relation-mismatch"
  | "table-coverage"
  | "form-coverage"
  | "create-update-inconsistency"
  | "response-mapping"
  | "crud-coverage"
  | "crud-runtime"
  | "cleanup-failure"
  | "intentional-ignore"
  | "page-smoke";

export type BackendFieldContract = {
  name: string;
  type: ContractFieldType;
  nullable: boolean;
  required: boolean;
  default: unknown;
  constraints: Record<string, unknown>;
  enum?: readonly unknown[];
  schema?: string;
  items?: BackendFieldContract | Record<string, unknown>;
  readOnly: boolean;
  computed: boolean;
  excluded?: boolean;
  annotation?: string;
};

export type BackendSchemaContract = {
  name: string;
  bases: readonly string[];
  fields: Record<string, BackendFieldContract>;
};

export type BackendContractSnapshot = {
  generatedAt: string;
  source: string;
  schemas: Record<string, BackendSchemaContract>;
  enums: Record<string, readonly unknown[]>;
};

export type EndpointReference = {
  method: Exclude<HttpMethod, "WEBSOCKET">;
  path: string;
  schema?: string;
  optional?: boolean;
  reason?: string;
};

export type FrontendFieldDefinition = {
  field: string;
  backendField?: string;
  type: ContractFieldType;
  nullable?: boolean;
  required?: boolean;
  clearable?: boolean;
  visible?: boolean;
  enumValues?: readonly JsonValue[];
  input?:
    | "text"
    | "number"
    | "checkbox"
    | "select"
    | "date"
    | "time"
    | "json"
    | "file"
    | "hidden";
  source?: string;
  note?: string;
};

export type IgnoredFieldDefinition = {
  field: string;
  ignoreFor: FrontendSurface[];
  reason: string;
};

export type RelationDefinition = {
  idField: string;
  labelField?: string;
  optionsEndpoint?: string;
  idType: "integer" | "string";
  createField?: string | null;
  updateField?: string | null;
  clearable?: boolean;
};

export type CrudDataContext = {
  suffix: string;
  prefix: string;
  resolved: Record<string, JsonValue>;
};

export type CrudModuleConfig = {
  mode: CrudTestMode;
  reason?: string;
  createBody?: (context: CrudDataContext) => Record<string, JsonValue>;
  updateBody?: (
    context: CrudDataContext,
    created: Record<string, JsonValue>,
  ) => Record<string, JsonValue>;
  resolveDependencies?: Array<{
    key: string;
    endpoint: EndpointReference;
    pick: (body: JsonValue) => JsonValue | undefined;
    required?: boolean;
    reason?: string;
  }>;
  idField?: string;
  softDelete?: boolean;
};

export type FrontendModuleContract = {
  key: string;
  title: string;
  route: string;
  description?: string;
  endpoints: {
    list?: EndpointReference;
    detail?: EndpointReference;
    create?: EndpointReference;
    update?: EndpointReference;
    delete?: EndpointReference;
  };
  fields: Record<FrontendSurface, FrontendFieldDefinition[]>;
  ignoredBackendFields: IgnoredFieldDefinition[];
  relations?: RelationDefinition[];
  crud: CrudModuleConfig;
};

export type AuditIssue = {
  id: string;
  severity: AuditSeverity;
  category: AuditCategory;
  moduleKey: string;
  moduleTitle: string;
  frontendRoute: string;
  endpoint?: string;
  method?: string;
  phase: string;
  field?: string;
  required?: boolean;
  backendDefinition?: string;
  frontendDefinition?: string;
  result: "passed" | "failed" | "skipped" | "info";
  message: string;
  suggestion?: string;
  durationMs?: number;
  details?: JsonValue;
  createdAt: string;
};

export type AuditSummary = {
  modules: number;
  endpointsChecked: number;
  crudPassed: number;
  crudFailed: number;
  issues: number;
  critical: number;
  errors: number;
  warnings: number;
  info: number;
  cleanupFailures: number;
  score: number;
};

export type AuditRun = {
  id: string;
  startedAt: string;
  finishedAt?: string;
  cancelled: boolean;
  selectedModules: string[];
  issues: AuditIssue[];
  summary: AuditSummary;
};

export type AuditPhase =
  | "idle"
  | "loading-contracts"
  | "page-coverage"
  | "field-comparison"
  | "crud-create"
  | "crud-read"
  | "crud-update"
  | "crud-delete"
  | "cleanup"
  | "report"
  | "completed"
  | "cancelled";
