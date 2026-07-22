import type { StoredGridState } from './gridPersistence';
import { normalizeStoredGridState } from './gridPersistence';

export interface StoredGridView {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  state: StoredGridState;
}

interface StoredGridViewsEnvelope {
  version: 1;
  updatedAt: string;
  views: StoredGridView[];
}

const VIEW_NAME_MAX_LENGTH = 80;
let fallbackViewIdCounter = 0;

export const createGridViewsStorageKey = (baseKey: string) => `${baseKey}-named-views`;

function nowIso() {
  return new Date().toISOString();
}

function createViewId() {
  const cryptoApi = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
  if (cryptoApi && 'randomUUID' in cryptoApi && typeof cryptoApi.randomUUID === 'function') {
    return cryptoApi.randomUUID();
  }
  fallbackViewIdCounter += 1;
  return `view-${Date.now()}-${fallbackViewIdCounter}`;
}

function normalizeViewName(name: string) {
  return name.trim().replace(/\s+/g, ' ').slice(0, VIEW_NAME_MAX_LENGTH);
}

function parseViewsEnvelope(raw: string | null): StoredGridViewsEnvelope {
  if (!raw) {
    return { version: 1, updatedAt: nowIso(), views: [] };
  }

  const parsed = JSON.parse(raw) as Partial<StoredGridViewsEnvelope> | StoredGridView[];
  const candidateViews = Array.isArray(parsed) ? parsed : Array.isArray(parsed.views) ? parsed.views : [];

  const views = candidateViews
    .filter((view): view is StoredGridView => Boolean(view && typeof view === 'object' && typeof view.name === 'string' && view.state))
    .map((view) => {
      const createdAt = typeof view.createdAt === 'string' ? view.createdAt : nowIso();
      const updatedAt = typeof view.updatedAt === 'string' ? view.updatedAt : createdAt;
      return {
        id: typeof view.id === 'string' && view.id ? view.id : createViewId(),
        name: normalizeViewName(view.name) || 'Untitled view',
        createdAt,
        updatedAt,
        state: normalizeStoredGridState(view.state),
      };
    })
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  return {
    version: 1,
    updatedAt: typeof (parsed as Partial<StoredGridViewsEnvelope>).updatedAt === 'string'
      ? (parsed as Partial<StoredGridViewsEnvelope>).updatedAt!
      : nowIso(),
    views,
  };
}

function writeViewsEnvelope(storage: Storage, key: string, views: StoredGridView[]) {
  const envelope: StoredGridViewsEnvelope = {
    version: 1,
    updatedAt: nowIso(),
    views: views.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
  };
  storage.setItem(key, JSON.stringify(envelope));
  return envelope.views;
}

export function listGridViews(storage: Storage | null | undefined, key: string): StoredGridView[] {
  if (!storage) return [];
  try {
    return parseViewsEnvelope(storage.getItem(key)).views;
  } catch {
    storage.removeItem(key);
    return [];
  }
}

export function upsertGridView(
  storage: Storage | null | undefined,
  key: string,
  name: string,
  state: StoredGridState,
  maxViews = 20,
): StoredGridView | null {
  if (!storage) return null;

  const normalizedName = normalizeViewName(name);
  if (!normalizedName) return null;

  const views = listGridViews(storage, key);
  const existingIndex = views.findIndex((view) => view.name.localeCompare(normalizedName, undefined, { sensitivity: 'base' }) === 0);
  const timestamp = nowIso();

  let savedView: StoredGridView;
  if (existingIndex >= 0) {
    savedView = {
      ...views[existingIndex],
      name: normalizedName,
      updatedAt: timestamp,
      state: { ...state, savedAt: timestamp },
    };
    views[existingIndex] = savedView;
  } else {
    savedView = {
      id: createViewId(),
      name: normalizedName,
      createdAt: timestamp,
      updatedAt: timestamp,
      state: { ...state, savedAt: timestamp },
    };
    views.unshift(savedView);
  }

  writeViewsEnvelope(storage, key, views.slice(0, Math.max(1, maxViews)));
  return savedView;
}

export function deleteGridView(storage: Storage | null | undefined, key: string, id: string): boolean {
  if (!storage || !id) return false;
  const views = listGridViews(storage, key);
  const nextViews = views.filter((view) => view.id !== id);
  if (nextViews.length === views.length) return false;
  writeViewsEnvelope(storage, key, nextViews);
  return true;
}

export function renameGridView(
  storage: Storage | null | undefined,
  key: string,
  id: string,
  name: string,
): StoredGridView | null {
  if (!storage || !id) return null;
  const normalizedName = normalizeViewName(name);
  if (!normalizedName) return null;

  const views = listGridViews(storage, key);
  const index = views.findIndex((view) => view.id === id);
  if (index < 0) return null;

  const timestamp = nowIso();
  const updatedView = { ...views[index], name: normalizedName, updatedAt: timestamp };
  views[index] = updatedView;
  writeViewsEnvelope(storage, key, views);
  return updatedView;
}

export function exportGridViews(storage: Storage | null | undefined, key: string) {
  if (!storage) return null;
  return JSON.stringify(parseViewsEnvelope(storage.getItem(key)), null, 2);
}


export function replaceGridViews(
  storage: Storage | null | undefined,
  key: string,
  views: StoredGridView[],
  maxViews = 20,
): StoredGridView[] {
  if (!storage) return [];
  const normalizedViews = parseViewsEnvelope(JSON.stringify({ views })).views;
  return writeViewsEnvelope(storage, key, normalizedViews.slice(0, Math.max(1, maxViews)));
}

export function mergeGridViews(
  storage: Storage | null | undefined,
  key: string,
  incomingViews: StoredGridView[],
  maxViews = 20,
): StoredGridView[] {
  if (!storage) return [];

  const existingViews = listGridViews(storage, key);
  const incomingNormalized = parseViewsEnvelope(JSON.stringify({ views: incomingViews })).views;
  const byName = new Map<string, StoredGridView>();

  [...existingViews, ...incomingNormalized].forEach((view) => {
    const mapKey = view.name.toLowerCase();
    const previous = byName.get(mapKey);
    if (!previous || view.updatedAt.localeCompare(previous.updatedAt) >= 0) {
      byName.set(mapKey, view);
    }
  });

  return writeViewsEnvelope(
    storage,
    key,
    Array.from(byName.values())
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, Math.max(1, maxViews)),
  );
}

export function importGridViews(
  storage: Storage | null | undefined,
  key: string,
  json: string,
  mode: 'replace' | 'merge' = 'merge',
  maxViews = 20,
): StoredGridView[] {
  if (!storage) return [];
  const incoming = parseViewsEnvelope(json).views;
  const existing = mode === 'merge' ? listGridViews(storage, key) : [];
  const byName = new Map<string, StoredGridView>();

  [...existing, ...incoming].forEach((view) => {
    byName.set(view.name.toLowerCase(), { ...view, id: view.id || createViewId(), updatedAt: view.updatedAt || nowIso() });
  });

  return writeViewsEnvelope(storage, key, Array.from(byName.values()).slice(0, Math.max(1, maxViews)));
}
