import type { JsonValue } from "../types";

const SENSITIVE_KEY = /(password|passcode|token|authorization|secret|api[_-]?key|national[_-]?code|email|phone|image_base64|face_image|body_image)/i;
const URL_CREDENTIALS = /([a-z][a-z0-9+.-]*:\/\/)([^\s/@:]+)(?::([^\s/@]*))?@/gi;

export const maskUrlCredentials = (value: string) =>
  value.replace(URL_CREDENTIALS, (_match, scheme: string) => `${scheme}***:***@`);

export const maskSensitiveValue = (value: unknown, key = ""): JsonValue => {
  if (SENSITIVE_KEY.test(key)) return "***";
  if (value === null || typeof value === "boolean" || typeof value === "number") return value;
  if (typeof value === "string") return maskUrlCredentials(value);
  if (Array.isArray(value)) return value.map((item) => maskSensitiveValue(item));
  if (typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([entryKey, entryValue]) => [
        entryKey,
        maskSensitiveValue(entryValue, entryKey),
      ]),
    );
  }
  return String(value);
};
