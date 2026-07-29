import { type NextRequest, NextResponse } from "next/server";

const trimTrailingSlash = (value: string) => value.replace(/\/+$/, "");
const backendBase = trimTrailingSlash(
  process.env.NEXT_PUBLIC_FASTAPI_BASE_URL?.trim() || "http://127.0.0.1:9999",
);
const backendOrigin = new URL(backendBase).origin;
const MEDIA_UPSTREAM_TIMEOUT_MS = 10_000;
const allowedPathPrefixes = [
  "/api/v1/logs/",
  "/api/v1/fire-logs/",
  "/api/v1/plate-logs/",
  "/media/",
];

const resolveTarget = (rawTarget: string | null): URL | null => {
  if (!rawTarget) return null;
  try {
    const target = new URL(rawTarget, `${backendBase}/`);
    if (target.origin !== backendOrigin) return null;
    if (!allowedPathPrefixes.some((prefix) => target.pathname.startsWith(prefix))) return null;
    return target;
  } catch {
    return null;
  }
};

const copyResponseHeaders = (
  source: Headers,
  status: number,
  enablePrivateImageCache: boolean,
): Headers => {
  const headers = new Headers();
  [
    "accept-ranges",
    "cache-control",
    "content-disposition",
    "content-length",
    "content-range",
    "content-type",
    "etag",
    "last-modified",
  ].forEach((name) => {
    const value = source.get(name);
    if (value) headers.set(name, value);
  });
  const contentType = headers.get("content-type")?.toLowerCase() || "";
  if (
    enablePrivateImageCache &&
    status >= 200 &&
    status < 300 &&
    contentType.startsWith("image/")
  ) {
    // Person-card URLs include a media version, so a private browser cache can
    // make refreshes instant without allowing shared/proxy caches to store media.
    headers.set(
      "Cache-Control",
      "private, max-age=600, stale-while-revalidate=3600, stale-if-error=86400",
    );
    headers.set("Vary", "Cookie, Accept");
  }
  headers.set("X-Content-Type-Options", "nosniff");
  return headers;
};

export async function GET(request: NextRequest) {
  const target = resolveTarget(request.nextUrl.searchParams.get("url"));
  if (!target) {
    return NextResponse.json({ detail: "Invalid protected media URL" }, { status: 400 });
  }

  const accessToken = request.cookies.get("auth-token")?.value;
  if (!accessToken) {
    return NextResponse.json({ detail: "Authentication required" }, { status: 401 });
  }

  const headers = new Headers({
    Accept: request.headers.get("accept") || "*/*",
    Authorization: `Bearer ${accessToken}`,
  });
  ["range", "if-none-match", "if-modified-since"].forEach((name) => {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  });

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), MEDIA_UPSTREAM_TIMEOUT_MS);
  const enablePrivateImageCache = request.nextUrl.searchParams.get("person_card") === "1";

  try {
    const response = await fetch(target, {
      method: "GET",
      headers,
      cache: "no-store",
      redirect: "manual",
      signal: controller.signal,
    });
    return new NextResponse(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: copyResponseHeaders(response.headers, response.status, enablePrivateImageCache),
    });
  } catch {
    return NextResponse.json({ detail: "Media server is unavailable" }, { status: 502 });
  } finally {
    clearTimeout(timeoutId);
  }
}
