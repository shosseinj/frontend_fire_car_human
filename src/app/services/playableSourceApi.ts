import { buildUrl, URLs } from "../config/urls";
import { authFetch } from "../providers/AuthProvider";
import {
  mergeCameraSourceState,
  parseCameraResponseList,
  type CameraTask,
} from "../types/camera";
import {
  cameraPlayableSourceKey,
  staticVideoPlayableSourceKey,
  type PlayableSource,
} from "../types/playableSource";
import {
  parseStaticVideoResponseList,
  type StaticVideoResponse,
} from "../types/staticVideo";

interface PreviewSource {
  source_uri: string;
  name: string;
  enabled: boolean;
  tasks: CameraTask[];
  frame_width: number;
  frame_height: number;
}

export interface PlayableSourceLoadResult {
  sources: PlayableSource[];
  issues: string[];
}

export interface FetchPlayableSourcesOptions {
  signal?: AbortSignal;
  cache?: RequestCache;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isCameraTask = (value: unknown): value is CameraTask =>
  value === "plate_recognition" ||
  value === "fire_smoke" ||
  value === "face_recognition";

const parsePreviewSources = (value: unknown): PreviewSource[] => {
  if (!isRecord(value) || !Array.isArray(value.sources)) return [];

  return value.sources.flatMap((item) => {
    if (!isRecord(item)) return [];
    const sourceUri =
      typeof item.source_uri === "string" ? item.source_uri.trim() : "";
    if (!sourceUri) return [];

    return [
      {
        source_uri: sourceUri,
        name: typeof item.name === "string" ? item.name.trim() : "",
        enabled: typeof item.enabled === "boolean" ? item.enabled : true,
        tasks: Array.isArray(item.tasks)
          ? item.tasks.filter(isCameraTask)
          : [],
        frame_width:
          typeof item.frame_width === "number" && item.frame_width > 0
            ? item.frame_width
            : 640,
        frame_height:
          typeof item.frame_height === "number" && item.frame_height > 0
            ? item.frame_height
            : 640,
      },
    ];
  });
};

const fetchJson = async (
  url: string,
  errorMessage: string,
  options: FetchPlayableSourcesOptions,
): Promise<unknown> => {
  const response = await authFetch(url, {
    cache: options.cache ?? "no-store",
    signal: options.signal,
  });

  if (!response.ok) {
    throw new Error(`${errorMessage} (${response.status})`);
  }

  return (await response.json()) as unknown;
};

const staticVideoPreview = (
  video: StaticVideoResponse,
  previewSources: PreviewSource[],
): PreviewSource | undefined =>
  previewSources.find((source) => source.source_uri === video.source_uri);

/**
 * Fetches cameras, static videos, and the runtime source preview contract in
 * parallel. Camera and static-video failures are independent so a successful
 * source type remains available to the UI.
 */
export async function fetchPlayableSources(
  options: FetchPlayableSourcesOptions = {},
): Promise<PlayableSourceLoadResult> {
  const results = await Promise.allSettled([
    fetchJson(
      buildUrl(URLs.fastapi.cameras, { skip: 0, limit: 1000 }),
      "خطا در دریافت دوربین‌ها",
      options,
    ),
    fetchJson(
      URLs.fastapi.staticVideos,
      "خطا در دریافت ویدئوهای ثابت",
      options,
    ),
    fetchJson(
      URLs.fastapi.sourcePreviewConfig,
      "خطا در دریافت شناسه‌های پخش منابع",
      options,
    ),
  ]);

  const issues: string[] = [];
  const cameraPayload =
    results[0].status === "fulfilled" ? results[0].value : null;
  const staticVideoPayload =
    results[1].status === "fulfilled" ? results[1].value : null;
  const previewPayload =
    results[2].status === "fulfilled" ? results[2].value : null;

  results.forEach((result) => {
    if (result.status === "rejected") {
      issues.push(
        result.reason instanceof Error
          ? result.reason.message
          : "خطا در دریافت منابع ویدیویی",
      );
    }
  });

  const previewSources = parsePreviewSources(previewPayload);
  const cameras = mergeCameraSourceState(
    parseCameraResponseList(cameraPayload),
    previewPayload,
  );
  const staticVideos = parseStaticVideoResponseList(staticVideoPayload);

  const cameraSources: PlayableSource[] = cameras.map((camera) => ({
    key: cameraPlayableSourceKey(camera.id),
    type: "camera",
    recordId: camera.id,
    name: camera.name,
    runtimeSourceId: camera.source_id,
    sourceUri: camera.source_uri,
    enabled: camera.enabled,
    tasks: camera.tasks,
    frameWidth: camera.frame_width,
    frameHeight: camera.frame_height,
    camera,
  }));

  const staticVideoSources: PlayableSource[] = staticVideos.map((video) => {
    const preview = staticVideoPreview(video, previewSources);
    return {
      key: staticVideoPlayableSourceKey(video.source_uri),
      type: "static-video",
      recordId: video.source_uri,
      name: video.name,
      runtimeSourceId: preview?.source_uri ?? video.source_uri,
      sourceUri: video.source_uri,
      enabled: preview?.enabled ?? true,
      tasks: preview?.tasks ?? [],
      frameWidth: preview?.frame_width ?? 640,
      frameHeight: preview?.frame_height ?? 640,
      staticVideo: video,
    };
  });

  const sources = [...cameraSources, ...staticVideoSources].sort((left, right) => {
    if (left.type !== right.type) return left.type === "camera" ? -1 : 1;
    return left.name.localeCompare(right.name, "fa");
  });

  return { sources, issues: [...new Set(issues)] };
}
