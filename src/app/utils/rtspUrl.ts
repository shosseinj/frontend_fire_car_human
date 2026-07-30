export type RtspProtocol = "rtsp" | "rtsps";

export interface RtspConnectionFields {
  protocol: RtspProtocol;
  username: string;
  password: string;
  host: string;
  port: string;
  path: string;
  query: string;
}

export const emptyRtspConnectionFields = (): RtspConnectionFields => ({
  protocol: "rtsp",
  username: "",
  password: "",
  host: "",
  port: "554",
  path: "",
  query: "",
});

const decodeUrlPart = (value: string): string => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

/** Split a stored RTSP URL back into the editable connection fields. */
export const parseRtspUrl = (value: string | null | undefined): RtspConnectionFields | null => {
  const normalized = value?.trim();
  if (!normalized || !/^rtsps?:\/\//i.test(normalized)) return null;

  try {
    const url = new URL(normalized);
    const protocol: RtspProtocol = url.protocol.toLowerCase() === "rtsps:" ? "rtsps" : "rtsp";
    return {
      protocol,
      username: decodeUrlPart(url.username),
      password: decodeUrlPart(url.password),
      host: url.hostname,
      port: url.port || "554",
      path: url.pathname.replace(/^\/+/, ""),
      query: url.search.replace(/^\?/, ""),
    };
  } catch {
    return null;
  }
};

const normalizeHost = (value: string): string => {
  const host = value.trim();
  if (!host) return "";
  if (host.startsWith("[") && host.endsWith("]")) return host;
  return host.includes(":") ? `[${host}]` : host;
};

const normalizePath = (value: string): string => value.trim().replace(/^\/+/, "");
const normalizeQuery = (value: string): string => value.trim().replace(/^\?+/, "");

export const hasRtspConnectionInput = (fields: RtspConnectionFields): boolean =>
  Boolean(
    fields.username.trim() ||
      fields.password ||
      fields.host.trim() ||
      fields.path.trim() ||
      fields.query.trim() ||
      (fields.port.trim() && fields.port.trim() !== "554"),
  );

export const validateRtspConnectionFields = (
  fields: RtspConnectionFields,
  options: { requireHost?: boolean } = {},
): string | null => {
  const host = fields.host.trim();
  if ((options.requireHost || hasRtspConnectionInput(fields)) && !host) {
    return "آدرس IP یا نام میزبان دوربین الزامی است";
  }
  if (host && (host.includes("://") || /[\/@?#]/.test(host))) {
    return "در فیلد میزبان فقط IP یا نام میزبان را وارد کنید";
  }
  if (fields.password && !fields.username.trim()) {
    return "برای استفاده از رمز عبور، نام کاربری را نیز وارد کنید";
  }
  const port = fields.port.trim();
  if (port) {
    const numericPort = Number(port);
    if (!Number.isInteger(numericPort) || numericPort < 1 || numericPort > 65535) {
      return "پورت باید عدد صحیح بین ۱ و ۶۵۵۳۵ باشد";
    }
  }
  return null;
};

export const buildRtspUrl = (fields: RtspConnectionFields): string | null => {
  const host = normalizeHost(fields.host);
  if (!host) return null;

  const username = fields.username.trim();
  const auth = username
    ? `${encodeURIComponent(username)}${fields.password ? `:${encodeURIComponent(fields.password)}` : ""}@`
    : "";
  const port = fields.port.trim();
  const path = normalizePath(fields.path);
  const query = normalizeQuery(fields.query);

  return `${fields.protocol}://${auth}${host}${port ? `:${port}` : ""}${path ? `/${path}` : ""}${query ? `?${query}` : ""}`;
};

export const maskRtspUrl = (value: string | null): string => {
  if (!value) return "—";
  return value.replace(/(rtsp(?:s)?:\/\/[^/@:]+:)([^@]+)(@)/i, "$1••••••$3");
};
