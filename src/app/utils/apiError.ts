export type ApiValidationIssue = {
  field?: string;
  message: string;
  type?: string;
  loc?: Array<string | number>;
};

export class ApiRequestError extends Error {
  readonly status: number;
  readonly payload: unknown;

  constructor(message: string, status: number, payload?: unknown) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.payload = payload;
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseJsonText(value: string): unknown {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  try {
    return JSON.parse(trimmed);
  } catch {
    return trimmed;
  }
}

function isUsefulMessage(value: string): boolean {
  const message = value.trim();
  if (!message || message === "[object Object]") return false;
  if (/^traceback\b|^file\s+["']/i.test(message)) return false;
  if (/\b(stack trace|internal server error traceback)\b/i.test(message)) return false;
  return true;
}

function hasPersianText(value: string): boolean {
  return /[\u0600-\u06ff]/.test(value);
}

function uniqueMessages(messages: string[]): string[] {
  const normalized = messages.map((message) => message.trim()).filter(isUsefulMessage);
  const preferred = normalized.some(hasPersianText)
    ? normalized.filter(hasPersianText)
    : normalized;
  return [...new Set(preferred)];
}

function issueFromRecord(value: Record<string, unknown>): ApiValidationIssue | null {
  const message =
    typeof value.failure_message === "string"
      ? value.failure_message
      : typeof value.message === "string"
        ? value.message
        : typeof value.msg === "string"
          ? value.msg
          : undefined;
  if (!message || !isUsefulMessage(message)) return null;

  const loc = Array.isArray(value.loc)
    ? value.loc.filter((item): item is string | number => typeof item === "string" || typeof item === "number")
    : undefined;
  const explicitField = typeof value.field === "string" ? value.field : undefined;
  const locField = loc?.filter((item) => item !== "body").at(-1);

  return {
    field: explicitField ?? (typeof locField === "string" ? locField : undefined),
    message: message.trim(),
    type: typeof value.type === "string" ? value.type : undefined,
    loc,
  };
}

export function collectApiValidationIssues(value: unknown): ApiValidationIssue[] {
  const issues: ApiValidationIssue[] = [];
  const visited = new Set<unknown>();

  const visit = (candidate: unknown, allowString = false) => {
    if (candidate == null || visited.has(candidate)) return;
    if (typeof candidate === "string") {
      if (allowString && isUsefulMessage(candidate)) issues.push({ message: candidate.trim() });
      return;
    }
    if (Array.isArray(candidate)) {
      visited.add(candidate);
      candidate.forEach((item) => visit(item, true));
      return;
    }
    if (!isRecord(candidate)) return;

    visited.add(candidate);
    const direct = issueFromRecord(candidate);
    if (direct) issues.push(direct);

    for (const key of [
      "detail",
      "errors",
      "error",
      "message",
      "results",
      "failures",
    ]) {
      const nested: unknown = candidate[key];
      if (nested !== undefined && nested !== candidate) visit(nested, false);
    }
  };

  visit(value);

  const seen = new Set<string>();
  const preferred = issues.some((issue) => hasPersianText(issue.message))
    ? issues.filter((issue) => hasPersianText(issue.message))
    : issues;

  return preferred.filter((issue) => {
    const key = `${issue.field ?? ""}:${issue.message}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function unwrapApiError(error: unknown): unknown {
  if (error instanceof ApiRequestError) return error.payload ?? error.message;

  if (isRecord(error)) {
    if ("payload" in error && error.payload !== undefined) return error.payload;
    const response = isRecord(error.response) ? error.response : undefined;
    if (response && "data" in response) return response.data;
    if ("data" in error && error.data !== undefined) return error.data;
  }

  if (error instanceof Error) {
    return parseJsonText(error.message) ?? error.message;
  }

  return error;
}

export function extractApiErrorMessage(error: unknown, fallback?: string): string {
  const payload = unwrapApiError(error);
  const issues = collectApiValidationIssues(payload);
  if (issues.length) return uniqueMessages(issues.map((issue) => issue.message)).join("؛ ");

  const candidates: string[] = [];
  if (typeof payload === "string") candidates.push(payload);
  if (isRecord(payload)) {
    for (const key of ["detail", "message", "error"]) {
      const value = payload[key];
      if (typeof value === "string") candidates.push(value);
    }
  }
  if (error instanceof Error) candidates.push(error.message);

  return uniqueMessages(candidates)[0] ?? fallback ?? "خطایی رخ داد. لطفاً دوباره تلاش کنید.";
}

export function isNetworkFailure(error: unknown): boolean {
  const record = isRecord(error) ? error : undefined;
  const code = typeof record?.code === "string" ? record.code : "";
  const message = error instanceof Error
    ? error.message
    : typeof record?.message === "string"
      ? record.message
      : "";
  return code === "ERR_NETWORK" || /network error|failed to fetch|load failed|fetch failed/i.test(message);
}

export function isTimeoutFailure(error: unknown): boolean {
  const record = isRecord(error) ? error : undefined;
  const code = typeof record?.code === "string" ? record.code : "";
  const name = error instanceof Error ? error.name : "";
  const message = error instanceof Error
    ? error.message
    : typeof record?.message === "string"
      ? record.message
      : "";
  return code === "ECONNABORTED" || name === "TimeoutError" || /timeout|timed out/i.test(message);
}

const statusFallbacks: Record<number, string> = {
  400: "اطلاعات ارسال‌شده معتبر نیست.",
  401: "نشست کاربری معتبر نیست یا منقضی شده است.",
  403: "دسترسی لازم برای انجام این عملیات وجود ندارد.",
  404: "رکورد درخواستی پیدا نشد.",
  409: "این اطلاعات با یک رکورد موجود یا وضعیت فعلی سامانه تداخل دارد.",
  422: "اطلاعات واردشده معتبر نیست.",
  500: "خطایی در پردازش درخواست در سرور رخ داد.",
};

export async function readApiResponseError(response: Response, fallback: string): Promise<ApiRequestError> {
  let payload: unknown;
  try {
    const text = await response.text();
    payload = parseJsonText(text);
  } catch {
    payload = undefined;
  }

  const message = extractApiErrorMessage(
    payload,
    statusFallbacks[response.status] ?? `${fallback} (کد ${response.status})`,
  );
  return new ApiRequestError(message, response.status, payload);
}
