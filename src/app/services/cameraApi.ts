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
let cameraPreviewPayload: unknown | undefined;
let cameraPreviewInflight: Promise<unknown> | null = null;

async function fetchCameraPreviewPayload(): Promise<unknown> {
  if (cameraPreviewPayload !== undefined) return cameraPreviewPayload;
  if (cameraPreviewInflight) return cameraPreviewInflight;

  cameraPreviewInflight = authFetch(URLs.fastapi.sourcePreviewConfig, {
    cache: "no-store",
  })
    .then(async (response) => (response.ok ? response.json() : null))
    .catch(() => null)
    .then((payload) => {
      cameraPreviewPayload = payload;
      return payload;
    })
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
  const [cameraResponse, previewPayload] = await Promise.all([
    authFetch(
      buildUrl(URLs.fastapi.cameras, {
        skip: options.skip ?? 0,
        limit: options.limit ?? 100,
        search: options.search || undefined,
      }),
      requestInit,
    ),
    fetchCameraPreviewPayload(),
  ]);
  if (!cameraResponse.ok) {
    throw new Error(`Camera request failed with status ${cameraResponse.status}`);
  }
  const cameraPayload = (await cameraResponse.json()) as unknown;
  const items = mergeCameraSourceState(parseCameraResponseList(cameraPayload), previewPayload);
  const record = cameraPayload && typeof cameraPayload === "object" ? cameraPayload as Record<string, unknown> : null;
  const rawHeaderTotal = cameraResponse.headers.get("x-total-count");
  const headerTotalValue = rawHeaderTotal === null ? Number.NaN : Number(rawHeaderTotal);
  const bodyTotalValue = Number(record?.total ?? record?.total_count ?? record?.count);
  const suppliedTotal = Number.isFinite(headerTotalValue)
    ? headerTotalValue
    : Number.isFinite(bodyTotalValue)
      ? bodyTotalValue
      : null;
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
