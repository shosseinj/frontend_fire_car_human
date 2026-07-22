import { describe, expect, it, vi } from 'vitest';
import {
  createAGGridServerSideDatasource,
  createOffsetPaginationQuery,
  evaluateAGGridLargeDataReadiness,
  normalizeAGGridServerSideRequest,
} from './serverSideData';

describe('serverSideData', () => {
  it('normalizes AG Grid block requests into backend-friendly pagination', () => {
    const request = normalizeAGGridServerSideRequest({
      request: {
        startRow: 200,
        endRow: 250,
        sortModel: [{ colId: 'created_at', sort: 'desc' }],
        filterModel: { environment: { type: 'equals', filter: 'production' } },
      },
    });

    expect(request.page).toBe(5);
    expect(request.pageSize).toBe(50);
    expect(request.offset).toBe(200);
    expect(request.sortModel).toEqual([{ colId: 'created_at', sort: 'desc' }]);
    expect(createOffsetPaginationQuery(request)).toMatchObject({ limit: 50, offset: 200, page: 5 });
  });

  it('creates a server-side datasource that calls success with rows and total count', async () => {
    const fetchRows = vi.fn(async () => ({ rows: [{ id: 1 }], totalRows: 1 }));
    const datasource = createAGGridServerSideDatasource(fetchRows);
    const params = {
      request: { startRow: 0, endRow: 100 },
      success: vi.fn(),
      fail: vi.fn(),
    } as any;

    await datasource.getRows(params);

    expect(fetchRows).toHaveBeenCalledOnce();
    expect(params.success).toHaveBeenCalledWith({ rowData: [{ id: 1 }], rowCount: 1 });
    expect(params.fail).not.toHaveBeenCalled();
  });

  it('flags missing server-side contracts and very large client-side datasets', () => {
    expect(evaluateAGGridLargeDataReadiness({ rowModelType: 'serverSide' }).ok).toBe(false);
    expect(evaluateAGGridLargeDataReadiness({ rowModelType: 'clientSide', estimatedRowCount: 90000 }).ok).toBe(false);
  });
});
