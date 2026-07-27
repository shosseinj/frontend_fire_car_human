import fs from "node:fs/promises";

const read = (path) => fs.readFile(path, "utf8");
const checkIn = await read("src/app/attendance-reports/components/CheckInTab.tsx");
const service = await read("src/app/attendance-reports/services/checkInReports.ts");
const sidebar = await read("src/app/components/layout/Sidebar.tsx");

const checks = [
  [
    "Default filter remains last month",
    checkIn.includes("() => ({ ...DEFAULT_CHECK_IN_FILTERS })"),
  ],
  [
    "Prefetch and page share one cache",
    checkIn.includes("getCachedCheckInReports") && service.includes("CHECK_IN_CACHE"),
  ],
  [
    "Strict Mode does not cancel the shared request",
    service.includes("waitForSharedRequest") &&
      service.includes("controller: AbortController") &&
      service.includes("CHECK_IN_INFLIGHT.get(key) === entry"),
  ],
  [
    "Attendance data warms before navigation",
    sidebar.includes("warmupAttendanceData") &&
      sidebar.includes("prefetchDefaultCheckInReports"),
  ],
  [
    "Slow/save-data connections skip idle data prefetch",
    sidebar.includes("canPrefetchAttendanceData") &&
      sidebar.includes("connection?.saveData"),
  ],
  [
    "Thumbnails use native lazy decoding",
    !checkIn.includes('from "next/image"') &&
      checkIn.includes('loading="lazy"') &&
      checkIn.includes('decoding="async"'),
  ],
  [
    "Development timing diagnostics separate the bottleneck",
    service.includes("[CheckIn performance]") &&
      service.includes("headersMs") &&
      service.includes("payloadMs") &&
      service.includes("transformMs"),
  ],
];

let failed = 0;
for (const [name, passed] of checks) {
  console.log(`${passed ? "PASS" : "FAIL"} | ${name}`);
  if (!passed) failed += 1;
}
console.log(`\n${checks.length - failed}/${checks.length} checks passed.`);
if (failed) process.exitCode = 1;
