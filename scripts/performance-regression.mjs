import { promises as fs } from "node:fs";
import path from "node:path";

const checks = [];
const read = (file) => fs.readFile(file, "utf8");
const check = (name, passed, detail) => checks.push({ name, passed, detail });

const rootLayout = await read("src/app/layout.tsx");
const gridIndex = await read("src/app/components/ui/ag-grid-table/index.tsx");
const legacyGrid = await read("src/app/components/ui/AGGridTable.tsx");
const attendance = await read("src/app/attendance-reports/page.tsx");
const checkIn = await read("src/app/attendance-reports/components/CheckInTab.tsx");
const checkInService = await read("src/app/attendance-reports/services/checkInReports.ts");
const personModal = await read("src/app/components/modals/PersonModal.tsx");
const authProvider = await read("src/app/providers/AuthProvider.tsx");
const runtime = await read("src/app/components/ui/ag-grid-table/agGridRuntime.ts");
const taskPage = await read("src/app/task-management/page.tsx");
const taskCard = await read("src/app/task-management/components/TaskCard.tsx");
const dashboard = await read("src/app/page.tsx");
const modelExports = await read("src/app/model-exports/page.tsx");
const timesheet = await read("src/app/attendance-reports/components/TimesheetTab.tsx");
const carPlates = await read("src/app/car-plates/page.tsx");
const cameras = await read("src/app/cameras/page.tsx");
const sidebar = await read("src/app/components/layout/Sidebar.tsx");
const gridWarmup = await read("src/app/components/ui/ag-grid-table/warmup.ts");
const nextConfig = await read("next.config.ts");

check("AG Grid CSS is not global", !rootLayout.includes("agGridTable.css"), "Root layout must not import table-only CSS.");
check("AG Grid CSS is colocated", gridIndex.includes('import "./agGridTable.css"'), "Grid entry imports its own stylesheet.");
check("Default attendance tab is eager", attendance.includes('import CheckInTab from "./components/CheckInTab"'), "Check-in should not wait for a second route chunk.");
check("Secondary attendance tabs stay lazy", attendance.includes('dynamic(() => import("./components/TimesheetTab")'), "Heavy inactive tabs remain code-split.");
check("Check-in grid is eager inside the tab", checkIn.includes('import AGGridTable from "../../components/ui/ag-grid-table"'), "Avoid nested dynamic waterfall.");
check("Check-in defaults to last month", checkIn.includes("() => ({ ...DEFAULT_CHECK_IN_FILTERS })") && !checkIn.includes("lastCheckInFilters"), "Every fresh entry must request last_month without clicking Apply.");
check("Aborted check-in subscribers do not cancel shared requests", checkInService.includes("waitForSharedRequest") && checkInService.includes("controller: AbortController") && checkInService.includes("CHECK_IN_INFLIGHT.get(key) === entry"), "React Strict Mode cleanup should stop only the subscriber while the shared request continues.");
check("AG Grid is warmed in the background", gridWarmup.includes('import("./index")') && sidebar.includes("warmupAGGridTable") && sidebar.includes('router.prefetch("/attendance-reports")'), "Heavy shared grid code should compile before the user opens attendance.");
check("Turbopack dev cache is persistent", nextConfig.includes("turbopackFileSystemCacheForDev: true"), "Warm AG Grid compiler artifacts should survive dev-server restarts.");
check("Check-in click lookup is indexed", checkIn.includes("reportsById") && !checkIn.includes("reportsData.find("), "Interactions should not scan all rows.");
check("Face API is lazy", !/^import .*face-api\.js/m.test(personModal) && personModal.includes('import("face-api.js")'), "Face library loads only when recognition is requested.");
check("Auth context is memoized", authProvider.includes("useMemo<AuthContextType>"), "Provider value should be referentially stable.");
check("Concurrent GET requests are deduplicated", authProvider.includes("inFlightGetRequests") && authProvider.includes(".clone()"), "Concurrent consumers get independent response bodies.");
check("Token refresh is shared", authProvider.includes("refreshPromise") && authProvider.includes("requestFreshAccessToken"), "Concurrent 401 responses should share one refresh.");
check("Charts are registered before grid creation", runtime.includes("IntegratedChartsModule.with(AgChartsEnterpriseModule)") && !runtime.includes("import('ag-charts-enterprise')"), "Integrated Charts must be registered before AG Grid instances are created.");
check("Task sources use an identifier index", taskPage.includes("sourceByIdentifier") && !taskPage.includes("sources.find("), "Cards should not scan all sources per render.");
check("Task editor is lazy", taskPage.includes('dynamic(() => import("./components/TaskConfigModal")') && taskPage.includes("{editingTask && ("), "Task configuration should load only when opened.");
check("Task cards are memoized", taskCard.includes("export default memo(TaskCard, areTaskCardPropsEqual)"), "Unchanged video/source cards should not rerender when another card is selected.");
check("Dashboard initialization is immediate", !dashboard.includes("initializationTimer") && dashboard.includes("void fetchCameras()"), "Do not add a zero-delay task before first API calls.");
check("Legacy grid supports stable row identity", legacyGrid.includes("getRowId?:") && legacyGrid.includes("getRowId(params.data)"), "Old report tables should update rows incrementally.");
check("Model export formatter is shared", modelExports.includes("modelExportDateTimeFormatter") && !/return new Intl\.DateTimeFormat/.test(modelExports), "Date formatter should not be recreated per cell.");
check("Timesheet number formatter is shared", timesheet.includes("timesheetNumberFormatter") && !timesheet.includes('const numberFormatter = new Intl.NumberFormat("fa-IR")'), "Duration formatting should reuse Intl instances.");
check("Closed management form is not rendered", carPlates.includes("{modalOpen && (") && modelExports.includes("{modalOpen && ("), "Large form trees should not exist while the modal is closed.");
check("Camera forms are lazy", cameras.includes('dynamic(() => import("../components/modals/CameraModal")') && cameras.includes('dynamic(() => import("../components/modals/StaticVideoModal")') && cameras.includes("{cameraModalOpen &&") && cameras.includes("{staticVideoModalOpen &&"), "Camera and static-video editors should not enter the initial page chunk.");

for (const file of ["src/app/buildings/page.tsx", "src/app/section/page.tsx", "src/app/rooms/page.tsx"]) {
  const text = await read(file);
  check(`Grid does not remount: ${file}`, !/key=\{`(?:buildings|sections|rooms)-grid-/.test(text), "Data refresh must preserve the grid instance.");
}

for (const file of [
  "src/app/fire-logs/page.tsx",
  "src/app/car-plates/page.tsx",
  "src/app/model-exports/page.tsx",
  "src/app/plate-logs/page.tsx",
  "src/app/logs-table/page.tsx",
]) {
  const text = await read(file);
  check(`Initial fetch is not timer-delayed: ${file}`, !/setTimeout\([^\n]*fetch(?:Rows|Logs)[\s\S]{0,80},\s*0\)/.test(text), "The first request should begin in the mount effect.");
}

let getRowIdCount = 0;
async function walk(directory) {
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) await walk(fullPath);
    else if (/\.(?:ts|tsx)$/.test(entry.name)) {
      const source = await read(fullPath);
      getRowIdCount += (source.match(/getRowId=/g) ?? []).length;
    }
  }
}
await walk("src/app");
check("Stable IDs cover core grids", getRowIdCount >= 25, `Expected at least 25 explicit row ID bindings; found ${getRowIdCount}.`);

const failed = checks.filter((item) => !item.passed);
for (const item of checks) {
  console.log(`${item.passed ? "PASS" : "FAIL"} | ${item.name} | ${item.detail}`);
}
console.log(`\n${checks.length - failed.length}/${checks.length} checks passed.`);
if (failed.length) process.exitCode = 1;
