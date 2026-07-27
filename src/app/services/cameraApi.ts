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

let cameraRecordsInflight: Promise<CameraResponse[]> | null = null;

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

    const [cameraResponse, previewResponse] = await Promise.all([
      authFetch(
        buildUrl(URLs.fastapi.cameras, { skip: 0, limit: 1000 }),
        requestInit,
      ),
      authFetch(URLs.fastapi.sourcePreviewConfig, requestInit).catch(() => null),
    ]);

    if (!cameraResponse.ok) {
      throw new Error(`Camera request failed with status ${cameraResponse.status}`);
    }

    const cameraPayload = (await cameraResponse.json()) as unknown;
    let previewPayload: unknown = null;
    if (previewResponse?.ok) {
      previewPayload = (await previewResponse.json()) as unknown;
    }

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
