import { existsSync, readFileSync } from "node:fs";
import ts from "typescript";

const read = (path) => readFileSync(path, "utf8");

const modalFiles = [
  "src/app/components/modals/PersonModal.tsx",
  "src/app/components/modals/RequestModal.tsx",
  "src/app/components/modals/ShiftModal.tsx",
  "src/app/components/modals/ImportModal.tsx",
  "src/app/components/modals/ImportResultModal.tsx",
  "src/app/components/modals/ImageModal.tsx",
  "src/app/components/modals/CameraModal.tsx",
  "src/app/components/modals/CameraSettingsModal.tsx",
  "src/app/components/modals/RoomAccessManagerModal.tsx",
  "src/app/components/modals/GrantMultipleAccessModal.tsx",
  "src/app/components/modals/CreateAreaRoomModal.tsx",
  "src/app/components/modals/LogDetailModal.tsx",
  "src/app/components/modals/FacePreviewModal.tsx",
  "src/app/components/modals/ClipPreviewModal.tsx",
  "src/app/components/modals/LogBodyImageModal.tsx",
];

const syntaxTargets = [
  ...modalFiles,
  "src/app/components/modals/AppModal.module.css",
  "src/app/holidays/page.tsx",
  "src/app/general-settings/page.tsx",
  "src/app/cameras/page.tsx",
  "src/app/buildings/page.tsx",
  "src/app/rooms/page.tsx",
  "src/app/section/page.tsx",
  "src/app/person/[name]/page.tsx",
  "src/app/config/urls.ts",
  "src/app/providers/AuthProvider.tsx",
  "src/app/components/layout/Header.tsx",
  "src/app/components/layout/Sidebar.tsx",
  "src/app/components/ui/UserMenu.tsx",
  "src/app/utils/permissions.ts",
  "src/app/utils/safeMediaUrl.ts",
  "src/app/utils/logMedia.ts",
  "src/app/videos/page.tsx",
];

const modalSources = Object.fromEntries(modalFiles.map((path) => [path, read(path)]));
const appModalStyles = read("src/app/components/modals/AppModal.module.css");
const holidaysPage = read("src/app/holidays/page.tsx");
const generalSettingsPage = read("src/app/general-settings/page.tsx");
const urlsConfig = read("src/app/config/urls.ts");
const personDetailsPage = read("src/app/person/[name]/page.tsx");
const permissions = read("src/app/utils/permissions.ts");
const safeMedia = read("src/app/utils/safeMediaUrl.ts");
const logMedia = read("src/app/utils/logMedia.ts");
const videosPage = read("src/app/videos/page.tsx");
const cameraModal = modalSources["src/app/components/modals/CameraModal.tsx"];
const cameraSettingsModal = modalSources["src/app/components/modals/CameraSettingsModal.tsx"];
const requestModal = modalSources["src/app/components/modals/RequestModal.tsx"];
const importModal = modalSources["src/app/components/modals/ImportModal.tsx"];
const importResultModal = modalSources["src/app/components/modals/ImportResultModal.tsx"];
const personModal = modalSources["src/app/components/modals/PersonModal.tsx"];
const shiftModal = modalSources["src/app/components/modals/ShiftModal.tsx"];
const imageModal = modalSources["src/app/components/modals/ImageModal.tsx"];
const facePreviewModal = modalSources["src/app/components/modals/FacePreviewModal.tsx"];
const clipPreviewModal = modalSources["src/app/components/modals/ClipPreviewModal.tsx"];
const logDetailModal = modalSources["src/app/components/modals/LogDetailModal.tsx"];
const roomAccessManagerModal = modalSources["src/app/components/modals/RoomAccessManagerModal.tsx"];
const grantMultipleAccessModal = modalSources["src/app/components/modals/GrantMultipleAccessModal.tsx"];
const createAreaRoomModal = modalSources["src/app/components/modals/CreateAreaRoomModal.tsx"];

const hasSyntaxErrors = (filePath) => {
  if (filePath.endsWith(".css")) return false;
  const result = ts.transpileModule(read(filePath), {
    compilerOptions: {
      jsx: ts.JsxEmit.ReactJSX,
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2020,
    },
    fileName: filePath,
    reportDiagnostics: true,
  });
  return (result.diagnostics || []).some((diagnostic) => diagnostic.category === ts.DiagnosticCategory.Error);
};

const oldModalCssFiles = [
  "AccessManagementModal.module.css",
  "CameraModal.module.css",
  "CameraSettingsModal.module.css",
  "CreateAreaRoomModal.module.css",
  "ImageModal.module.css",
  "ImportModal.module.css",
  "ImportResultModal.module.css",
  "LogBodyImageModal.module.css",
  "LogDetailModal.module.css",
  "MediaPreviewModal.module.css",
  "PersonModal.module.css",
  "RequestModal.module.css",
];

const oldCssExists = oldModalCssFiles.some((name) => existsSync(`src/app/components/modals/${name}`));

const modalCssFiles = [
  ...new Set([
    ...oldModalCssFiles.map((name) => `src/app/components/modals/${name}`),
    "src/app/components/modals/AppModal.module.css",
  ]),
].filter((path) => existsSync(path));
const onlyAppModalCssRemains = modalCssFiles.length === 1 && modalCssFiles[0] === "src/app/components/modals/AppModal.module.css";
const appModalHasSingleSystemHeader = appModalStyles.includes("Single source of truth for all modal UI");
const allModalsUseSharedCss = modalFiles.every((path) => modalSources[path].includes('"./AppModal.module.css"'));
const noModalImportsOldCss = modalFiles.every((path) => !oldModalCssFiles.some((name) => modalSources[path].includes(name)));

const checks = [
  ["Shared AppModal CSS file exists", existsSync("src/app/components/modals/AppModal.module.css")],
  ["Old per-modal CSS files were removed from active modal system", !oldCssExists],
  ["Only AppModal.module.css remains as a modal CSS module", onlyAppModalCssRemains],
  ["AppModal CSS is documented as the single modal source of truth", appModalHasSingleSystemHeader],
  ["All important modals import the shared AppModal CSS", allModalsUseSharedCss],
  ["No migrated modal imports old per-modal CSS", noModalImportsOldCss],
  ["Shared CSS controls overlay, card, header, body and footer", appModalStyles.includes(".overlay") && appModalStyles.includes(".modalCard") && appModalStyles.includes(".header") && appModalStyles.includes(".body") && appModalStyles.includes(".footer")],
  ["Shared CSS controls modal fields and form layout", appModalStyles.includes(".input") && appModalStyles.includes(".textarea") && appModalStyles.includes(".fieldGrid") && appModalStyles.includes(".gridTwo") && appModalStyles.includes(".switchControl")],
  ["Shared CSS includes dark-mode visible field treatment", appModalStyles.includes('[data-theme="dark"] .input') && appModalStyles.includes("border-color: color-mix") && appModalStyles.includes("box-shadow") && appModalStyles.includes("focus-visible")],
  ["Shared CSS includes action, danger, loading, empty and media styles", appModalStyles.includes(".primaryAction") && appModalStyles.includes(".dangerButton") && appModalStyles.includes(".emptyState") && appModalStyles.includes(".loadingState") && appModalStyles.includes(".mediaStage")],
  ["ShiftModal no longer uses inline style object for its modal design", shiftModal.includes("AppModal.module.css") && !shiftModal.includes("style={styles.") && !shiftModal.includes("const { theme }") && !shiftModal.includes("useTheme")],
  ["PersonModal now shares core modal and field styles", personModal.includes("AppModal.module.css") && personModal.includes("styles.input") && personModal.includes("app-modal-card")],
  ["RequestModal now shares core modal and field styles", requestModal.includes("AppModal.module.css") && requestModal.includes("styles.input") && requestModal.includes('role="switch"')],
  ["Import modals now share one modal system", importModal.includes("AppModal.module.css") && importResultModal.includes("AppModal.module.css") && importModal.includes("SwitchOption")],
  ["Camera modal preserves current backend camera fields", cameraModal.includes("camera_id") && cameraModal.includes("source_uri") && cameraModal.includes("tasks") && cameraModal.includes("section_id")],
  ["Camera modals now share one modal system", cameraModal.includes("AppModal.module.css") && cameraSettingsModal.includes("AppModal.module.css")],
  ["Access/room modals preserve backend room access endpoints", roomAccessManagerModal.includes("URLs.fastapi.roomPersonnel") && roomAccessManagerModal.includes("URLs.fastapi.grantRoomAccess") && grantMultipleAccessModal.includes("URLs.fastapi.personnelRooms") && grantMultipleAccessModal.includes("URLs.fastapi.revokeRoomAccess") && createAreaRoomModal.includes("getRoomTypeValue")],
  ["Media modals preserve safe media handling", imageModal.includes("image_base64") && imageModal.includes("data:image/jpeg;base64") && facePreviewModal.includes("safeMediaUrl") && clipPreviewModal.includes("activeVideo?.pause") && logDetailModal.includes("useMemo") && logDetailModal.includes("media.face")],
  ["PersonModal keeps webcam, face-api and existing submit flows", personModal.includes("startWebcam") && personModal.includes("faceapi") && personModal.includes("handleNormalSubmit") && personModal.includes("handleWizardSubmit")],
  ["RequestModal preserves Jalali conversion and submit flow", requestModal.includes("jalaliToGregorianString") && requestModal.includes("await onSubmit(submitData)") && requestModal.includes("PersianDatePicker")],
  ["ImportModal preserves backend import endpoints", importModal.includes("/personnel/import-template") && importModal.includes("/personnel/import-excel") && importModal.includes("/personnel/upload-personnel-zip")],
  ["ImportResultModal preserves result summary table", importResultModal.includes("result.issues.map") && importResultModal.includes("successRate") && importResultModal.includes("formatFileSize")],
  ["Holidays page still uses stable calendar and scoped page CSS", holidaysPage.includes("persianMonthMeta") && holidaysPage.includes("HolidaysPage.module.css") && holidaysPage.includes("openHolidayDetails")],
  ["General Settings still preserves backend + local settings flow", generalSettingsPage.includes("processingSettings") && generalSettingsPage.includes('localStorage.setItem("app_settings"') && generalSettingsPage.includes("canManageSystemSettings")],
  ["Person details uses backend logs route instead of removed detections endpoint", personDetailsPage.includes("URLs.fastapi.logs") && personDetailsPage.includes("filter") && !personDetailsPage.includes("detections/by-person")],
  ["URLs config keeps env-based FastAPI/WS bases", urlsConfig.includes("NEXT_PUBLIC_FASTAPI_BASE_URL") && urlsConfig.includes("NEXT_PUBLIC_WS_BASE_URL")],
  ["Permission helpers and safe media helpers remain present", permissions.includes("canManageCameras") && permissions.includes("canManageHolidays") && safeMedia.includes("UNSAFE_SCHEME_PATTERN") && logMedia.includes("safeMediaUrl")],
  ["Video wall still uses real backend camera IDs", videosPage.includes("stores real backend camera.id values") && videosPage.includes("initialSlots[idx] = cam.id") && !videosPage.includes("cam.id - 1")],
  ["Changed files have valid TSX syntax", syntaxTargets.every((target) => !hasSyntaxErrors(target))],
];

const failed = checks.filter(([, passed]) => !passed);

for (const [name, passed] of checks) {
  console.log(`${passed ? "✓" : "✗"} ${name}`);
}

if (failed.length) {
  console.error(`\nSmoke failed: ${failed.length} check(s) failed.`);
  process.exit(1);
}

console.log("\nSmoke passed: shared modal system checks are valid.");
