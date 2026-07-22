import { getAuthHeaders } from "../providers/AuthProvider";
import { ApiRequestError, extractApiErrorMessage } from "./apiError";

export type UploadProgressSnapshot = {
  loaded: number;
  total: number;
  percent: number;
};

export type UploadWithProgressOptions = {
  signal?: AbortSignal;
  onProgress?: (progress: UploadProgressSnapshot) => void;
  onUploadComplete?: () => void;
  timeoutMs?: number;
};

function parseResponsePayload(text: string): unknown {
  const trimmed = text.trim();
  if (!trimmed) return undefined;
  try {
    return JSON.parse(trimmed);
  } catch {
    return trimmed;
  }
}

export function uploadFormDataWithProgress<T>(
  url: string,
  formData: FormData,
  options: UploadWithProgressOptions = {},
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    let uploadCompleted = false;

    const abort = () => xhr.abort();
    if (options.signal?.aborted) {
      reject(new DOMException("The operation was aborted", "AbortError"));
      return;
    }

    options.signal?.addEventListener("abort", abort, { once: true });
    xhr.open("POST", url, true);
    xhr.timeout = options.timeoutMs ?? 30 * 60 * 1000;
    const authHeaders = getAuthHeaders();
    Object.entries(authHeaders).forEach(([key, value]) => xhr.setRequestHeader(key, value));

    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable || event.total <= 0) return;
      const percent = Math.min(100, Math.max(0, (event.loaded / event.total) * 100));
      options.onProgress?.({ loaded: event.loaded, total: event.total, percent });
    };

    xhr.upload.onload = () => {
      uploadCompleted = true;
      options.onProgress?.({ loaded: 1, total: 1, percent: 100 });
      options.onUploadComplete?.();
    };

    xhr.onerror = () => {
      options.signal?.removeEventListener("abort", abort);
      reject(new Error("امکان ارتباط با سرور وجود ندارد."));
    };

    xhr.ontimeout = () => {
      options.signal?.removeEventListener("abort", abort);
      reject(new Error("زمان انتظار برای ارسال فایل به پایان رسید."));
    };

    xhr.onabort = () => {
      options.signal?.removeEventListener("abort", abort);
      reject(new DOMException("The operation was aborted", "AbortError"));
    };

    xhr.onload = () => {
      options.signal?.removeEventListener("abort", abort);
      if (!uploadCompleted) options.onUploadComplete?.();
      const payload = parseResponsePayload(xhr.responseText);
      if (xhr.status < 200 || xhr.status >= 300) {
        reject(
          new ApiRequestError(
            extractApiErrorMessage(payload, `ورود اطلاعات ناموفق بود (کد ${xhr.status})`),
            xhr.status,
            payload,
          ),
        );
        return;
      }
      resolve(payload as T);
    };

    xhr.send(formData);
  });
}
