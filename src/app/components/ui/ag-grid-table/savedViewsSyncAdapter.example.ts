import type { AGGridSavedViewsSyncAdapter } from './types';
import type { StoredGridView } from './gridViews';

interface CreateSavedViewsRestAdapterOptions {
  endpoint: string;
  headers?: HeadersInit | (() => HeadersInit | Promise<HeadersInit>);
}

async function resolveHeaders(headers?: CreateSavedViewsRestAdapterOptions['headers']) {
  const baseHeaders: HeadersInit = { 'Content-Type': 'application/json' };
  if (!headers) return baseHeaders;
  const extraHeaders = typeof headers === 'function' ? await headers() : headers;
  return { ...baseHeaders, ...extraHeaders };
}

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    throw new Error(`Saved views request failed with HTTP ${response.status}`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

/**
 * Optional helper for teams that want to sync AGGridTable saved views with a REST API.
 * Copy this file into your app layer if you want to customize auth, retries, or error handling.
 */
export function createSavedViewsRestAdapter({ endpoint, headers }: CreateSavedViewsRestAdapterOptions): AGGridSavedViewsSyncAdapter {
  return {
    async list() {
      const response = await fetch(endpoint, {
        method: 'GET',
        headers: await resolveHeaders(headers),
      });
      const payload = await readJson<StoredGridView[] | { views: StoredGridView[] }>(response);
      return Array.isArray(payload) ? payload : payload.views ?? [];
    },

    async upsert(view) {
      const response = await fetch(endpoint, {
        method: 'PUT',
        headers: await resolveHeaders(headers),
        body: JSON.stringify(view),
      });
      return readJson<StoredGridView | void>(response);
    },

    async delete(viewId) {
      const response = await fetch(`${endpoint}/${encodeURIComponent(viewId)}`, {
        method: 'DELETE',
        headers: await resolveHeaders(headers),
      });
      await readJson<void>(response);
    },
  };
}
