import { describe, expect, it } from "vitest";
import { normalizeApiList } from "./apiResponse";

describe("normalizeApiList", () => {
  it("returns direct arrays", () => {
    expect(normalizeApiList<number>([1, 2])).toEqual([1, 2]);
  });

  it("normalizes items and data wrappers", () => {
    expect(normalizeApiList<number>({ items: [1] })).toEqual([1]);
    expect(normalizeApiList<number>({ data: [2] })).toEqual([2]);
    expect(normalizeApiList<number>({ results: [3] })).toEqual([3]);
    expect(normalizeApiList<number>({ records: [4] })).toEqual([4]);
  });

  it("uses preferred relationship keys", () => {
    expect(
      normalizeApiList<{ id: number }>({ cameras: [{ id: 7 }] }, ["cameras"]),
    ).toEqual([{ id: 7 }]);
  });

  it("returns an empty array for invalid payloads", () => {
    expect(normalizeApiList(null)).toEqual([]);
    expect(normalizeApiList({ detail: "error" })).toEqual([]);
  });
});
