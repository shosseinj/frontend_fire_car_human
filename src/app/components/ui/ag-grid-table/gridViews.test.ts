import { describe, expect, it } from 'vitest';
import { importGridViews, listGridViews, mergeGridViews, upsertGridView } from './gridViews';
import type { StoredGridState } from './gridPersistence';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() { return store.size; },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => { store.delete(key); },
    setItem: (key: string, value: string) => { store.set(key, value); },
  };
}

const state: StoredGridState = {
  version: 4,
  savedAt: '2026-01-01T00:00:00.000Z',
  columnState: [],
  filterModel: {},
};

describe('gridViews', () => {
  it('upserts views case-insensitively by name', () => {
    const storage = createMemoryStorage();
    upsertGridView(storage, 'orders', 'Finance', state);
    upsertGridView(storage, 'orders', ' finance ', { ...state, quickFilter: 'paid' });

    const views = listGridViews(storage, 'orders');
    expect(views).toHaveLength(1);
    expect(views[0]?.name).toBe('finance');
    expect(views[0]?.state.quickFilter).toBe('paid');
  });

  it('imports and merges view JSON', () => {
    const storage = createMemoryStorage();
    upsertGridView(storage, 'orders', 'Default', state);

    const nextViews = importGridViews(
      storage,
      'orders',
      JSON.stringify({ views: [{ id: 'v2', name: 'Audit', createdAt: '2026-01-02T00:00:00.000Z', updatedAt: '2026-01-02T00:00:00.000Z', state }] }),
      'merge',
    );

    expect(nextViews.map((view) => view.name).sort()).toEqual(['Audit', 'Default']);
  });

  it('deduplicates merged backend/local views by normalized name', () => {
    const storage = createMemoryStorage();
    const older = { id: 'older', name: 'Daily', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z', state };
    const newer = { id: 'newer', name: 'daily', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-03T00:00:00.000Z', state: { ...state, quickFilter: 'latest' } };

    mergeGridViews(storage, 'orders', [older], 10);
    const merged = mergeGridViews(storage, 'orders', [newer], 10);

    expect(merged).toHaveLength(1);
    expect(merged[0]?.id).toBe('newer');
    expect(merged[0]?.state.quickFilter).toBe('latest');
  });
});
