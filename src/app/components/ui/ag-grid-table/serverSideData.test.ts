import { describe, expect, it } from "vitest";
import {
  normalizeAGGridServerSideRequest,
  resolveAGGridServerSideRowCount,
  type AGGridServerSideRequest,
} from "./serverSideData";

const requestFor = (skip: number, limit: number): AGGridServerSideRequest => ({
  startRow: skip,
  endRow: skip + limit,
  page: Math.floor(skip / limit) + 1,
  pageSize: limit,
  skip,
  limit,
  offset: skip,
  sortModel: [],
  filterModel: {},
});

describe("AG Grid server-side pagination", () => {
  it("maps AG Grid startRow/endRow to backend skip/limit", () => {
    const first = normalizeAGGridServerSideRequest({ request: { startRow: 0, endRow: 20 } });
    const second = normalizeAGGridServerSideRequest({ request: { startRow: 20, endRow: 40 } });
    const third = normalizeAGGridServerSideRequest({ request: { startRow: 40, endRow: 60 } });

    expect(first).toMatchObject({ skip: 0, limit: 20, page: 1 });
    expect(second).toMatchObject({ skip: 20, limit: 20, page: 2 });
    expect(third).toMatchObject({ skip: 40, limit: 20, page: 3 });
  });

  it("keeps Next enabled when a full block has no authoritative total", () => {
    const request = requestFor(0, 20);
    expect(resolveAGGridServerSideRowCount(request, {
      rows: Array.from({ length: 20 }, (_, id) => ({ id })),
      totalRows: 20,
      meta: { totalRowsExact: false },
    })).toBeUndefined();
  });

  it("uses an exact backend total when supplied", () => {
    const request = requestFor(20, 20);
    expect(resolveAGGridServerSideRowCount(request, {
      rows: Array.from({ length: 20 }, (_, id) => ({ id })),
      totalRows: 95,
      meta: { totalRowsExact: true },
    })).toBe(95);
  });

  it("detects the last page from a short block without a total header", () => {
    const request = requestFor(40, 20);
    expect(resolveAGGridServerSideRowCount(request, {
      rows: Array.from({ length: 7 }, (_, id) => ({ id })),
    })).toBe(47);
  });
});
