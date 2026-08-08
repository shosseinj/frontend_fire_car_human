import { type NextRequest, NextResponse } from "next/server";
import { spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, stat, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";

export const runtime = "nodejs";

const trimTrailingSlash = (value: string) => value.replace(/\/+$/, "");
const backendBase = trimTrailingSlash(
  process.env.NEXT_PUBLIC_FASTAPI_BASE_URL?.trim() || "http://127.0.0.1:9999",
);
const backendOrigin = new URL(backendBase).origin;
const MEDIA_UPSTREAM_TIMEOUT_MS = 10_000;
const VIDEO_UPSTREAM_TIMEOUT_MS = 30_000;
const VIDEO_TRANSCODE_TIMEOUT_MS = 60_000;
const MAX_VIDEO_TRANSCODE_BYTES = 128 * 1024 * 1024;
const VIDEO_CACHE_DIR = join(tmpdir(), "frontend-browser-video-cache");
const bundledFfmpegBinary = join(
  process.cwd(),
  "vendor",
  "ffmpeg",
  `${process.platform}-${process.arch}`,
  process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg",
);
const FFMPEG_BINARIES = Array.from(
  new Set(
    [
      process.env.FRONTEND_FFMPEG_PATH?.trim(),
      process.env.FFMPEG_PATH?.trim(),
      bundledFfmpegBinary,
      "ffmpeg",
    ].filter((value): value is string => Boolean(value)),
  ),
);
let plateFfmpegPreparation: Promise<void> | null = null;
let plateFfmpegReady = false;
const allowedPathPrefixes = [
  "/api/v1/logs/",
  "/api/v1/fire-logs/",
  "/api/v1/plate-logs/",
  "/media/",
];

type CommandResult = {
  code: number | null;
  stderr: string;
};

class FfmpegUnavailableError extends Error {
  constructor() {
    super("No usable FFmpeg executable was found");
    this.name = "FfmpegUnavailableError";
  }
}

const removeFile = async (path: string) => {
  try {
    await unlink(path);
  } catch {
    // Best-effort cleanup for temporary conversion files.
  }
};

const fileExists = async (path: string): Promise<boolean> => {
  try {
    return (await stat(path)).size > 0;
  } catch {
    return false;
  }
};

const runCommand = (
  command: string,
  args: string[],
  timeoutMs: number,
): Promise<CommandResult> =>
  new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      windowsHide: true,
      stdio: ["ignore", "ignore", "pipe"],
    });
    let stderr = "";
    let settled = false;

    const timeout = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill("SIGKILL");
      reject(new Error("Video conversion timed out"));
    }, timeoutMs);

    child.stderr.on("data", (chunk: Buffer | string) => {
      if (stderr.length >= 12_000) return;
      stderr += String(chunk).slice(0, 12_000 - stderr.length);
    });
    child.once("error", (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      reject(error);
    });
    child.once("close", (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      resolve({ code, stderr });
    });
  });

const isUnavailableCommandError = (error: unknown): boolean => {
  if (!(error instanceof Error)) return false;
  const code = (error as NodeJS.ErrnoException).code;
  return code === "ENOENT" || code === "EACCES" || code === "ENOEXEC";
};

const runFfmpegCommand = async (
  args: string[],
  timeoutMs: number,
): Promise<CommandResult> => {
  for (const binary of FFMPEG_BINARIES) {
    try {
      return await runCommand(binary, args, timeoutMs);
    } catch (error) {
      if (!isUnavailableCommandError(error)) throw error;
    }
  }
  throw new FfmpegUnavailableError();
};

const ensurePlateVideoFfmpeg = async (): Promise<void> => {
  if (plateFfmpegReady) return;
  if (plateFfmpegPreparation) return plateFfmpegPreparation;

  plateFfmpegPreparation = (async () => {
    try {
      const probe = await runFfmpegCommand(["-version"], 10_000);
      if (probe.code === 0) {
        plateFfmpegReady = true;
        return;
      }
    } catch (error) {
      if (!(error instanceof FfmpegUnavailableError)) throw error;
    }

    // Installation is intentionally not started from an HTTP request. The
    // project already prepares FFmpeg in postinstall/predev/prestart. If that
    // preparation is unavailable (for example on an offline workstation), fail
    // fast so the Plate-only browser-native fallback can render the clip in
    // about a second instead of leaving the modal waiting for a long download.
    throw new FfmpegUnavailableError();
  })();

  try {
    await plateFfmpegPreparation;
  } finally {
    plateFfmpegPreparation = null;
  }
};

const transcodeForBrowser = async (
  input: Uint8Array,
  target: URL,
  sourceHeaders: Headers,
): Promise<Uint8Array> => {
  await mkdir(VIDEO_CACHE_DIR, { recursive: true });

  const cacheIdentity = [
    target.pathname,
    target.search,
    sourceHeaders.get("etag") || "",
    sourceHeaders.get("last-modified") || "",
    sourceHeaders.get("content-length") || String(input.byteLength),
  ].join("|");
  const cacheKey = createHash("sha256").update(cacheIdentity).digest("hex");
  const cachedOutput = join(VIDEO_CACHE_DIR, `${cacheKey}.mp4`);
  if (await fileExists(cachedOutput)) {
    return new Uint8Array(await readFile(cachedOutput));
  }

  const sourceExtension = extname(target.pathname).toLowerCase();
  const safeExtension = /^\.[a-z0-9]{1,5}$/.test(sourceExtension)
    ? sourceExtension
    : ".mp4";
  const requestId = randomUUID();
  const inputPath = join(VIDEO_CACHE_DIR, `${requestId}${safeExtension}`);
  const temporaryOutput = join(VIDEO_CACHE_DIR, `${requestId}.converted.mp4`);

  await writeFile(inputPath, input);
  try {
    const result = await runFfmpegCommand(
      [
        "-hide_banner",
        "-loglevel",
        "error",
        "-y",
        "-i",
        inputPath,
        "-map",
        "0:v:0",
        "-vf",
        "scale=trunc(iw/2)*2:trunc(ih/2)*2",
        "-c:v",
        "libx264",
        "-preset",
        "ultrafast",
        "-crf",
        "26",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        "-an",
        temporaryOutput,
      ],
      VIDEO_TRANSCODE_TIMEOUT_MS,
    );

    if (result.code !== 0 || !(await fileExists(temporaryOutput))) {
      throw new Error(result.stderr || "ffmpeg could not convert the video");
    }

    try {
      await rename(temporaryOutput, cachedOutput);
    } catch {
      // A concurrent request may have completed the same cache entry first.
      if (!(await fileExists(cachedOutput))) throw new Error("Could not cache converted video");
      await removeFile(temporaryOutput);
    }
    return new Uint8Array(await readFile(cachedOutput));
  } finally {
    await Promise.all([removeFile(inputPath), removeFile(temporaryOutput)]);
  }
};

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

const upstreamErrorResponse = async (response: Response) => {
  const headers = copyResponseHeaders(response.headers, response.status, false);
  return new NextResponse(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
};

const browserCompatibleVideoResponse = async (
  target: URL,
  accessToken: string,
  preparePlateTranscoder = false,
) => {
  // Preparing the converter must not consume the upstream media timeout. The
  // backend video can be perfectly healthy while a local converter is missing.
  if (preparePlateTranscoder) {
    try {
      await ensurePlateVideoFfmpeg();
    } catch {
      // A valid backend Plate video must not surface as a 502 merely because
      // this workstation has no local H.264 converter. Tell the Plate modal to
      // use its browser-native single-frame clip fallback instead.
      return new NextResponse(null, {
        status: 204,
        headers: { "X-Plate-Browser-Fallback": "1" },
      });
    }
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), VIDEO_UPSTREAM_TIMEOUT_MS);
  try {
    const response = await fetch(target, {
      method: "GET",
      headers: {
        Accept: "video/*,application/octet-stream;q=0.9,*/*;q=0.8",
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
      redirect: "manual",
      signal: controller.signal,
    });
    if (!response.ok) return upstreamErrorResponse(response);

    const declaredLength = Number(response.headers.get("content-length") || 0);
    if (declaredLength > MAX_VIDEO_TRANSCODE_BYTES) {
      return NextResponse.json(
        { detail: "حجم ویدیو برای آماده‌سازی در مرورگر بیش از حد مجاز است." },
        { status: 413 },
      );
    }

    const input = new Uint8Array(await response.arrayBuffer());
    if (!input.byteLength) {
      return NextResponse.json({ detail: "فایل ویدیوی دریافتی خالی است." }, { status: 502 });
    }
    if (input.byteLength > MAX_VIDEO_TRANSCODE_BYTES) {
      return NextResponse.json(
        { detail: "حجم ویدیو برای آماده‌سازی در مرورگر بیش از حد مجاز است." },
        { status: 413 },
      );
    }

    const output = await transcodeForBrowser(input, target, response.headers);
    return new NextResponse(output, {
      status: 200,
      headers: {
        "Cache-Control": "private, max-age=3600, stale-while-revalidate=86400",
        "Content-Disposition": 'inline; filename="detection-log-browser.mp4"',
        "Content-Length": String(output.byteLength),
        "Content-Type": "video/mp4",
        "X-Content-Type-Options": "nosniff",
        "X-Frontend-Video-Compatible": "1",
        Vary: "Cookie, Accept",
      },
    });
  } catch (error) {
    if (preparePlateTranscoder) {
      return new NextResponse(null, {
        status: 204,
        headers: { "X-Plate-Browser-Fallback": "1" },
      });
    }
    const unavailable = error instanceof FfmpegUnavailableError;
    return NextResponse.json(
      {
        detail: unavailable
          ? "ابزار تبدیل ویدیو روی این سیستم پیدا نشد. دستور npm run setup:ffmpeg را اجرا کنید؛ نصب‌کننده بدون استفاده از api.github.com از چند منبع جایگزین استفاده می‌کند. در محیط کاملاً آفلاین، ffmpeg.exe را در vendor/ffmpeg/win32-x64/ffmpeg.exe قرار دهید و سرور فرانت‌اند را دوباره راه‌اندازی کنید."
          : "آماده‌سازی نسخه سازگار ویدیو با خطا مواجه شد.",
      },
      { status: 502 },
    );
  } finally {
    clearTimeout(timeoutId);
  }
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

  if (request.nextUrl.searchParams.get("browser_video") === "1") {
    const preparePlateTranscoder =
      request.nextUrl.searchParams.get("plate_video") === "1" &&
      /^\/api\/v1\/plate-logs\/\d+\/video$/.test(target.pathname);
    return browserCompatibleVideoResponse(target, accessToken, preparePlateTranscoder);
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
