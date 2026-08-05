import { URLs } from "../config/urls";
import { authFetch } from "../providers/AuthProvider";

export type LiveBranchProfile = "wall" | "fullscreen";

export interface BroadcastGpuSource {
  source_id: string;
  source_uri: string;
  name: string;
  enabled: boolean;
  active: boolean;
  source_type: string;
  tasks: string[];
  frame_width: number;
  frame_height: number;
  wall_profile: string;
  fullscreen_profile: string;
}

export interface LiveBranchAcquireResult {
  enabled: boolean;
  session_id: string;
  source_id: string;
  source_uri: string;
  profile: LiveBranchProfile;
  stream_path: string;
  whep_url: string;
  width: number | null;
  height: number | null;
}

interface BroadcastGpuSourcesResponse {
  enabled?: unknown;
  sources?: unknown;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const readErrorDetail = (value: unknown, fallback: string): string => {
  if (!isRecord(value)) return fallback;
  if (typeof value.detail === "string" && value.detail.trim()) return value.detail;
  return fallback;
};

const parseSource = (value: unknown): BroadcastGpuSource | null => {
  if (!isRecord(value)) return null;

  const sourceUri = typeof value.source_uri === "string" ? value.source_uri.trim() : "";
  if (!sourceUri) return null;

  const sourceId = typeof value.source_id === "string" && value.source_id.trim()
    ? value.source_id.trim()
    : sourceUri;

  return {
    source_id: sourceId,
    source_uri: sourceUri,
    name: typeof value.name === "string" && value.name.trim()
      ? value.name.trim()
      : `منبع ${sourceId}`,
    enabled: typeof value.enabled === "boolean" ? value.enabled : true,
    active: typeof value.active === "boolean" ? value.active : true,
    source_type: typeof value.source_type === "string" ? value.source_type : "rtsp",
    tasks: Array.isArray(value.tasks)
      ? value.tasks.filter((item): item is string => typeof item === "string")
      : [],
    frame_width: typeof value.frame_width === "number" && Number.isFinite(value.frame_width)
      ? value.frame_width
      : 0,
    frame_height: typeof value.frame_height === "number" && Number.isFinite(value.frame_height)
      ? value.frame_height
      : 0,
    wall_profile: typeof value.wall_profile === "string" ? value.wall_profile : "320x320",
    fullscreen_profile: typeof value.fullscreen_profile === "string"
      ? value.fullscreen_profile
      : "native",
  };
};

export async function fetchBroadcastGpuSources(signal?: AbortSignal): Promise<{
  enabled: boolean;
  sources: BroadcastGpuSource[];
}> {
  const response = await authFetch(URLs.fastapi.broadcastGpuSources, {
    cache: "no-store",
    signal,
  });
  const payload = await response.json().catch(() => null) as BroadcastGpuSourcesResponse | null;

  if (!response.ok) {
    throw new Error(readErrorDetail(payload, `دریافت ویدیوهای عادی با خطا مواجه شد (${response.status})`));
  }

  const sourceItems = payload && Array.isArray(payload.sources) ? payload.sources : [];
  const sources = sourceItems
    .map(parseSource)
    .filter((item): item is BroadcastGpuSource => item !== null)
    // The dashboard selector must expose the complete source registry, not only
    // sources that already have an attached live GPU branch. A selected source
    // is still opened through the normal (non-AI) live-branch player.
    .sort((left, right) => {
      const leftReady = left.enabled && left.active ? 1 : 0;
      const rightReady = right.enabled && right.active ? 1 : 0;
      if (leftReady !== rightReady) return rightReady - leftReady;
      return left.name.localeCompare(right.name, "fa");
    });

  return {
    enabled: Boolean(payload?.enabled),
    sources,
  };
}

export async function acquireLiveBranch(
  sourceUri: string,
  profile: LiveBranchProfile,
  clientId: string,
): Promise<LiveBranchAcquireResult> {
  const response = await authFetch(URLs.fastapi.liveBranchAcquire(profile), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ source_uri: sourceUri, client_id: clientId }),
  });
  const payload = await response.json().catch(() => null) as unknown;

  if (!response.ok) {
    throw new Error(readErrorDetail(payload, `دریافت جریان زنده با خطا مواجه شد (${response.status})`));
  }
  if (!isRecord(payload) || payload.enabled === false) {
    throw new Error(readErrorDetail(payload, "پخش ویدیوی عادی در سرور فعال نیست"));
  }

  const sessionId = typeof payload.session_id === "string" ? payload.session_id : "";
  const whepUrl = typeof payload.whep_url === "string" ? payload.whep_url : "";
  if (!sessionId || !whepUrl) {
    throw new Error("پاسخ سرور برای پخش زنده کامل نیست");
  }

  return {
    enabled: true,
    session_id: sessionId,
    source_id: typeof payload.source_id === "string" ? payload.source_id : sourceUri,
    source_uri: typeof payload.source_uri === "string" ? payload.source_uri : sourceUri,
    profile,
    stream_path: typeof payload.stream_path === "string" ? payload.stream_path : "",
    whep_url: whepUrl,
    width: typeof payload.width === "number" ? payload.width : null,
    height: typeof payload.height === "number" ? payload.height : null,
  };
}

export async function heartbeatLiveBranch(
  sourceUri: string,
  profile: LiveBranchProfile,
  sessionId: string,
): Promise<Response> {
  return authFetch(URLs.fastapi.liveBranchHeartbeat(profile), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ source_uri: sourceUri, session_id: sessionId }),
  });
}

export async function releaseLiveBranch(
  sourceUri: string,
  profile: LiveBranchProfile,
  sessionId: string,
): Promise<void> {
  await authFetch(URLs.fastapi.liveBranchRelease(profile), {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ source_uri: sourceUri, session_id: sessionId }),
    keepalive: true,
  }).catch(() => undefined);
}
