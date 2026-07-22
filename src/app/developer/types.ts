export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonObject | JsonValue[];
export type JsonObject = { [key: string]: JsonValue };

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "WEBSOCKET";

export type DeveloperParameter = {
  name: string;
  required: boolean;
  description?: string | null;
  schema?: JsonObject;
};

export type DeveloperParameters = {
  path: DeveloperParameter[];
  query: DeveloperParameter[];
  header: DeveloperParameter[];
  cookie: DeveloperParameter[];
};

export type DeveloperTestTemplate = {
  method: HttpMethod;
  path: string;
  query: JsonObject;
  headers: Record<string, string>;
  body: JsonValue;
};

export type DeveloperEndpoint = {
  app_key: string;
  app_title: string;
  method: HttpMethod;
  path: string;
  operation_id?: string | null;
  summary: string;
  description?: string | null;
  tags: string[];
  deprecated: boolean;
  auth_required: boolean;
  parameters: DeveloperParameters;
  request_body_required: boolean;
  request_schema?: JsonObject | null;
  sample_request_body?: JsonValue;
  response_schema?: JsonObject | null;
  sample_json_response?: JsonValue;
  test_request: DeveloperTestTemplate;
};

export type DeveloperApp = {
  app_key: string;
  title: string;
  endpoint_count: number;
  methods: HttpMethod[];
  paths: string[];
};

export type DeveloperAppsResponse = {
  success: boolean;
  total_apps: number;
  total_endpoints: number;
  items: DeveloperApp[];
};

export type DeveloperUrlsResponse = {
  success: boolean;
  total_endpoints: number;
  items: DeveloperEndpoint[];
};

export type DeveloperAppUrlsResponse = {
  success: boolean;
  app_key: string;
  title: string;
  endpoint_count: number;
  items: DeveloperEndpoint[];
};

export type DeveloperTestPayload = {
  method: Exclude<HttpMethod, "WEBSOCKET">;
  path: string;
  query: JsonObject;
  headers: Record<string, string>;
  body: JsonValue;
};

export type DeveloperTestResponse = {
  success: boolean;
  request: DeveloperTestPayload;
  response: {
    status_code: number;
    headers: Record<string, string>;
    body: JsonValue;
  };
};

export type TestExecution = {
  id: string;
  timestamp: string;
  durationMs: number;
  result: DeveloperTestResponse;
};

export type DeveloperStats = {
  totalApps: number;
  totalEndpoints: number;
  authenticated: number;
  publicEndpoints: number;
  deprecated: number;
  active: number;
  websocket: number;
  withBody: number;
  withPathParameters: number;
  withQueryParameters: number;
  methodCounts: Record<string, number>;
  appCounts: Record<string, number>;
};
