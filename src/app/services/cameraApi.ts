import { buildUrl, URLs } from "../config/urls";
import { authFetch } from "../providers/AuthProvider";
import {
  mergeCameraSourceState,
  parseCameraResponseList,
  type CameraResponse,
} from "../types/camera";

export interface FetchCameraRecordsOptions {
  signal?: AbortSignal;
  cache?: RequestCache;
}

export interface FetchCameraPageOptions extends FetchCameraRecordsOptions {
  skip?: number;
  limit?: number;
  search?: string;
}

let cameraRecordsInflight: Promise<CameraResponse[]> | null = null;
let cameraPreviewInflight: Promise<unknown> | null = null;

async function fetchCameraPreviewPayload(): Promise<unknown> {
  if (cameraPreviewInflight) return cameraPreviewInflight;

  // preview-config is the authoritative unredacted runtime-source snapshot and
  // changes whenever a camera/static-video source is added or edited. Deduplicate
  // only concurrent requests; never cache it across refreshes.
  cameraPreviewInflight = authFetch(URLs.fastapi.sourcePreviewConfig, {
    cache: "no-store",
  })
    .then(async (response) => (response.ok ? response.json() : null))
    .catch(() => null)
    .finally(() => {
      cameraPreviewInflight = null;
    });

  return cameraPreviewInflight;
}

export async function fetchCameraPage(
  options: FetchCameraPageOptions = {},
): Promise<{ items: CameraResponse[]; total: number; totalKnown: boolean }> {
  const requestInit: RequestInit = {
    cache: options.cache ?? "no-store",
    signal: options.signal,
  };
  const search = options.search?.trim().toLocaleLowerCase("fa-IR") ?? "";
  const requestedSkip = options.skip ?? 0;
  const requestedLimit = options.limit ?? 100;
  // /api/v1/cams supports skip/limit/section_id/source_type, but no search
  // parameter. When AG Grid requests a quick-filter, fetch the bounded camera
  // collection once and filter/slice it on the frontend instead of sending an
  // ignored query parameter and pretending the backend filtered it.
  const backendSkip = search ? 0 : requestedSkip;
  const backendLimit = search ? 1000 : requestedLimit;
  const [cameraResponse, previewPayload] = await Promise.all([
    authFetch(
      buildUrl(URLs.fastapi.cameras, {
        skip: backendSkip,
        limit: backendLimit,
      }),
      requestInit,
    ),
    fetchCameraPreviewPayload(),
  ]);
  if (!cameraResponse.ok) {
    throw new Error(`Camera request failed with status ${cameraResponse.status}`);
  }
  const cameraPayload = (await cameraResponse.json()) as unknown;
  const parsedItems = mergeCameraSourceState(parseCameraResponseList(cameraPayload), previewPayload);
  const filteredItems = search
    ? parsedItems.filter((camera) =>
        [
          camera.camera_name,
          camera.url,
          camera.source_type,
          String(camera.camera_number),
          String(camera.section_id),
        ].some((value) => value.toLocaleLowerCase("fa-IR").includes(search)),
      )
    : parsedItems;
  const items = search
    ? filteredItems.slice(requestedSkip, requestedSkip + requestedLimit)
    : filteredItems;
  const record = cameraPayload && typeof cameraPayload === "object" ? cameraPayload as Record<string, unknown> : null;
  const rawHeaderTotal = cameraResponse.headers.get("x-total-count");
  const headerTotalValue = rawHeaderTotal === null ? Number.NaN : Number(rawHeaderTotal);
  const bodyTotalValue = Number(record?.total ?? record?.total_count ?? record?.count);
  const suppliedTotal = Number.isFinite(headerTotalValue)
    ? headerTotalValue
    : Number.isFinite(bodyTotalValue)
      ? bodyTotalValue
      : null;
  if (search) {
    return {
      items,
      total: filteredItems.length,
      totalKnown: true,
    };
  }
  return {
    items,
    total: suppliedTotal === null ? items.length : Math.max(0, Math.trunc(suppliedTotal)),
    totalKnown: suppliedTotal !== null,
  };
}

/**
 * Loads camera records and resolves their runtime source key.
 *
 * The camera list owns the numeric database `id`, but it redacts RTSP
 * credentials. The preview-source contract supplies the original source URI
 * used by REST mutations and WebSocket frame headers.
 */
export async function fetchCameraRecords(
  options: FetchCameraRecordsOptions = {},
): Promise<CameraResponse[]> {
  const executeRequest = async (): Promise<CameraResponse[]> => {
    const requestInit: RequestInit = {
      cache: options.cache ?? "no-store",
      signal: options.signal,
    };

    const [cameraResponse, previewPayload] = await Promise.all([
      authFetch(
        buildUrl(URLs.fastapi.cameras, { skip: 0, limit: 1000 }),
        requestInit,
      ),
      fetchCameraPreviewPayload(),
    ]);

    if (!cameraResponse.ok) {
      throw new Error(`Camera request failed with status ${cameraResponse.status}`);
    }

    const cameraPayload = (await cameraResponse.json()) as unknown;
    return mergeCameraSourceState(
      parseCameraResponseList(cameraPayload),
      previewPayload,
    );
  };

  // Abortable callers own their request. Non-abortable callers share only the
  // currently running request, so navigation does not trigger duplicate camera
  // and preview-config downloads while freshness semantics remain unchanged.
  if (options.signal) return executeRequest();
  if (cameraRecordsInflight) return cameraRecordsInflight;

  cameraRecordsInflight = executeRequest().finally(() => {
    cameraRecordsInflight = null;
  });
  return cameraRecordsInflight;
}
