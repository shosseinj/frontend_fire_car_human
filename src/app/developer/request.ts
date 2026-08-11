import { URLs } from "../config/urls";
import { authFetch } from "../providers/AuthProvider";
import type { DeveloperTestPayload, DeveloperTestResponse, JsonObject, JsonValue } from "./types";
import { maskSensitiveHeaders } from "./utils";

const appendQueryValue = (params: URLSearchParams, key: string, value: JsonValue) => {
  if (value === null) return;
  if (Array.isArray(value)) {
    for (const item of value) appendQueryValue(params, key, item);
    return;
  }
  if (typeof value === "object") {
    params.append(key, JSON.stringify(value));
    return;
  }
  params.append(key, String(value));
};

export const buildDeveloperEndpointUrl = (path: string, query: JsonObject = {}) => {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = new URL(`${URLs.fastapi.base}${normalizedPath}`);
  for (const [key, value] of Object.entries(query)) appendQueryValue(url.searchParams, key, value);
  return url.toString();
};

const shellQuote = (value: string) => `'${value.replace(/'/g, `'"'"'`)}'`;

export const buildDeveloperCurlCommand = (payload: DeveloperTestPayload, options: { includeAuthorizationPlaceholder?: boolean } = {}) => {
  const url = buildDeveloperEndpointUrl(payload.path, payload.query);
  const headers = new Headers(payload.headers);
  const authorizationHeader = [...headers.keys()].find((name) => name.toLowerCase() === "authorization");
  if (authorizationHeader) headers.delete(authorizationHeader);
  if (options.includeAuthorizationPlaceholder) {
    headers.set("Authorization", "Bearer <access-token>");
  }

  const hasBody = payload.body !== null && payload.method !== "GET";
  if (hasBody && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");

  const parts = ["curl", "-X", payload.method, shellQuote(url)];
  for (const [name, value] of headers.entries()) {
    parts.push("-H", shellQuote(`${name}: ${value}`));
  }
  if (hasBody) {
    parts.push("--data-raw", shellQuote(JSON.stringify(payload.body)));
  }
  return parts.join(" ");
};

const readResponseBody = async (response: Response): Promise<JsonValue> => {
  if (response.status === 204) return null;
  const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
  if (contentType.includes("json")) {
    try {
      return (await response.json()) as JsonValue;
    } catch {
      return null;
    }
  }
  const text = await response.text();
  return text || null;
};

export const buildDeveloperWebSocketUrl = (path: string) => {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${URLs.websocket.base}${normalizedPath}`;
};

export const executeDeveloperWebSocketSmoke = (path: string, options: { signal?: AbortSignal; timeoutMs?: number } = {}) =>
  new Promise<number>((resolve, reject) => {
    if (options.signal?.aborted) {
      reject(new DOMException("Audit cancelled", "AbortError"));
      return;
    }

    const startedAt = performance.now();
    const socket = new WebSocket(buildDeveloperWebSocketUrl(path));
    let settled = false;

    const cleanup = () => {
      window.clearTimeout(timeoutId);
      options.signal?.removeEventListener("abort", handleAbort);
      socket.removeEventListener("open", handleOpen);
      socket.removeEventListener("error", handleError);
    };
    const finish = (callback: () => void) => {
      if (settled) return;
      settled = true;
      cleanup();
      callback();
    };
    const handleAbort = () =>
      finish(() => {
        socket.close();
        reject(new DOMException("Audit cancelled", "AbortError"));
      });
    const handleOpen = () =>
      finish(() => {
        const durationMs = Math.max(0, Math.round(performance.now() - startedAt));
        socket.close(1000, "developer smoke test");
        resolve(durationMs);
      });
    const handleError = () =>
      finish(() => {
        socket.close();
        reject(new Error("اتصال WebSocket برقرار نشد."));
      });
    const timeoutId = window.setTimeout(
      () =>
        finish(() => {
          socket.close();
          reject(new Error("مهلت اتصال WebSocket به پایان رسید."));
        }),
      options.timeoutMs ?? 5000,
    );

    options.signal?.addEventListener("abort", handleAbort, { once: true });
    socket.addEventListener("open", handleOpen, { once: true });
    socket.addEventListener("error", handleError, { once: true });
  });

export const executeDeveloperEndpointRequest = async (payload: DeveloperTestPayload, options: { signal?: AbortSignal } = {}): Promise<DeveloperTestResponse> => {
  const headers = new Headers(payload.headers);
  headers.delete("Authorization");
  const hasBody = payload.body !== null && payload.method !== "GET";
  if (hasBody && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");

  const response = await authFetch(buildDeveloperEndpointUrl(payload.path, payload.query), {
    method: payload.method,
    headers,
    body: hasBody ? JSON.stringify(payload.body) : undefined,
    signal: options.signal,
  });

  const responseHeaders: Record<string, string> = {};
  for (const name of ["content-type", "content-length"]) {
    const value = response.headers.get(name);
    if (value) responseHeaders[name] = value;
  }

  return {
    success: response.status < 500,
    request: {
      ...payload,
      headers: maskSensitiveHeaders(Object.fromEntries(headers.entries())),
    },
    response: {
      status_code: response.status,
      headers: responseHeaders,
      body: await readResponseBody(response),
    },
  };
};
