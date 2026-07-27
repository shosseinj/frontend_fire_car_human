import { performance } from "node:perf_hooks";

const measure = (label, fn) => {
  const start = performance.now();
  const result = fn();
  return { label, milliseconds: Number((performance.now() - start).toFixed(3)), result };
};

const benchmarkGrouping = (parentCount, childCount) => {
  const parents = Array.from({ length: parentCount }, (_, index) => ({ id: index + 1 }));
  const children = Array.from({ length: childCount }, (_, index) => ({ id: index + 1, parentId: (index % parentCount) + 1 }));

  const nested = measure("nested-filter", () => parents.map((parent) => children.filter((child) => child.parentId === parent.id)).length);
  const indexed = measure("indexed-map", () => {
    const groups = new Map();
    for (const child of children) {
      const group = groups.get(child.parentId);
      if (group) group.push(child);
      else groups.set(child.parentId, [child]);
    }
    return parents.map((parent) => groups.get(parent.id) ?? []).length;
  });
  return { parentCount, childCount, nested, indexed };
};

const repeatedDates = Array.from({ length: 100_000 }, (_, index) => new Date(2026, index % 12, (index % 28) + 1));
const formatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { dateStyle: "medium" });
const formatterPerItem = measure("formatter-per-item", () => repeatedDates.map((date) => new Intl.DateTimeFormat("fa-IR-u-ca-persian", { dateStyle: "medium" }).format(date)).length);
const sharedFormatter = measure("shared-formatter", () => repeatedDates.map((date) => formatter.format(date)).length);

console.log(JSON.stringify({
  generatedAt: new Date().toISOString(),
  grouping: [benchmarkGrouping(1_000, 1_000), benchmarkGrouping(5_000, 10_000)],
  dateFormatting: { formatterPerItem, sharedFormatter },
}, null, 2));
