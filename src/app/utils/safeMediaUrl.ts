import { URLs } from "../config/urls";

const IMAGE_DATA_URL_PATTERN = /^data:image\/(?:jpeg|jpg|png|gif|webp|bmp);base64,[a-z0-9+/=\s]+$/i;
const BLOB_URL_PATTERN = /^blob:/i;
const HTTP_URL_PATTERN = /^https?:\/\//i;
const LOCAL_FILE_PATTERN = /^[a-zA-Z]:[\\/]|^\/(?:home|mnt|var|tmp|root)\//i;
const UNSAFE_SCHEME_PATTERN = /^(?:javascript|vbscript|file):/i;

export type SafeMediaOptions = {
  allowBlob?: boolean;
  allowImageData?: boolean;
  allowExternalHttp?: boolean;
  fallbackBaseUrl?: string;
};

export const isSafeImageDataUrl = (value: string) => IMAGE_DATA_URL_PATTERN.test(value.trim());

export const safeMediaUrl = (value?: string | null, options: SafeMediaOptions = {}): string | null => {
  if (!value) return null;
  const clean = String(value).trim();
  if (!clean || UNSAFE_SCHEME_PATTERN.test(clean) || LOCAL_FILE_PATTERN.test(clean)) return null;

  const {
    allowBlob = true,
    allowImageData = true,
    allowExternalHttp = true,
    fallbackBaseUrl = URLs.fastapi.base,
  } = options;

  if (BLOB_URL_PATTERN.test(clean)) return allowBlob ? clean : null;
  if (clean.startsWith("data:")) return allowImageData && isSafeImageDataUrl(clean) ? clean : null;
  if (HTTP_URL_PATTERN.test(clean)) return allowExternalHttp ? clean : null;

  if (clean.startsWith("/")) return `${fallbackBaseUrl}${clean}`;
  return `${fallbackBaseUrl}/${clean.replace(/^\/+/, "")}`;
};

export const safeProfileImageUrl = (value?: string | null) =>
  safeMediaUrl(value, { allowBlob: true, allowImageData: true, allowExternalHttp: true });
