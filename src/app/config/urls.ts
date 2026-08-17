// src/app/config/urls.ts

// ============ BASE URLS (Single Source of Truth) ============
const trimTrailingSlash = (value: string) => value.replace(/\/+$/, "");

const readPublicEnv = (value: string | undefined, fallback: string) => trimTrailingSlash(value && value.trim() ? value : fallback);

const defaultFastApiBase = readPublicEnv(process.env.NEXT_PUBLIC_FASTAPI_BASE_URL, "http://127.0.0.1:9999/");
const defaultDjangoBase = readPublicEnv(process.env.NEXT_PUBLIC_DJANGO_BASE_URL, defaultFastApiBase);
const normalizeWebSocketBase = (value: string) => value.replace(/^https:/i, "wss:").replace(/^http:/i, "ws:");
const defaultWebSocketBase = normalizeWebSocketBase(readPublicEnv(process.env.NEXT_PUBLIC_WS_BASE_URL, defaultFastApiBase));

const BASE_URLS = {
  DJANGO: defaultDjangoBase,
  FASTAPI: defaultFastApiBase,
  WEBSOCKET: defaultWebSocketBase,
};

// ============ Django URLs ============
export const URLs = {
  django: {
    base: BASE_URLS.DJANGO,
    api: `${BASE_URLS.DJANGO}/api`,
    admin: `${BASE_URLS.DJANGO}/admin`,
  },

  // ============ FastAPI URLs ============
  fastapi: {
    base: BASE_URLS.FASTAPI,
    api: `${BASE_URLS.FASTAPI}/api/v1`,
    // Backend router inventory (FastAPI app/api.py, mounted under /api/v1).
    logs: `${BASE_URLS.FASTAPI}/api/v1/logs`,
    logById: (logId: string | number) => `${BASE_URLS.FASTAPI}/api/v1/logs/${encodeURIComponent(String(logId))}`,
    extractFrames: (logId: string | number) => `${BASE_URLS.FASTAPI}/api/v1/extract-frames/${encodeURIComponent(String(logId))}/`,
    personnel: `${BASE_URLS.FASTAPI}/api/v1/personnel`,
    employeeTypes: `${BASE_URLS.FASTAPI}/api/v1/employee-types`,
    employeeTypeById: (employeeTypeId: string | number) => `${BASE_URLS.FASTAPI}/api/v1/employee-types/${encodeURIComponent(String(employeeTypeId))}`,
    personnelShiftAssignments: (personnelId: string | number) => `${BASE_URLS.FASTAPI}/api/v1/personnel/${encodeURIComponent(String(personnelId))}/shifts`,
    assignPersonnelShift: (shiftId: string | number, personnelId: string | number) => `${BASE_URLS.FASTAPI}/api/v1/shifts/${encodeURIComponent(String(shiftId))}/assign/${encodeURIComponent(String(personnelId))}`,
    deletePersonnelShiftAssignment: (shiftId: string | number, assignmentId: string | number) => `${BASE_URLS.FASTAPI}/api/v1/shifts/${encodeURIComponent(String(shiftId))}/assignments/${encodeURIComponent(String(assignmentId))}`,
    personnelImagesByPersonnel: (personnelId: string | number) => `${BASE_URLS.FASTAPI}/api/v1/personnel/${personnelId}/images`,
    personnelImagesReadOnly: (personnelId: string | number) => `${BASE_URLS.FASTAPI}/api/v1/personnel-images/personnel/${personnelId}`,
    personnelImage: (imageId: string | number) => `${BASE_URLS.FASTAPI}/api/v1/personnel-images/${imageId}`,
    personnelRequests: `${BASE_URLS.FASTAPI}/api/v1/personnel-requests`,
    personnelRequestsBulk: `${BASE_URLS.FASTAPI}/api/v1/personnel-requests/bulk`,
    personnelSearchByNationalCode: (nationalCode: string) => `${BASE_URLS.FASTAPI}/api/v1/personnel/search/${encodeURIComponent(nationalCode)}`,
    buildings: `${BASE_URLS.FASTAPI}/buildings`,
    buildingById: (buildingId: string | number) => `${BASE_URLS.FASTAPI}/buildings/${encodeURIComponent(String(buildingId))}`,
    sections: `${BASE_URLS.FASTAPI}/sections`,
    sectionById: (sectionId: string | number) => `${BASE_URLS.FASTAPI}/sections/${encodeURIComponent(String(sectionId))}`,
    sectionCameras: (sectionId: string | number) => `${BASE_URLS.FASTAPI}/sections/${encodeURIComponent(String(sectionId))}/cameras`,
    assignCameraToSection: (sectionId: string | number, cameraId: number) => `${BASE_URLS.FASTAPI}/sections/${encodeURIComponent(String(sectionId))}/assign-camera/${encodeURIComponent(cameraId)}`,
    rooms: `${BASE_URLS.FASTAPI}/rooms`,
    roomById: (roomId: string | number) => `${BASE_URLS.FASTAPI}/rooms/${encodeURIComponent(String(roomId))}`,
    grantRoomAccess: (roomId: string | number, personnelId: string | number) => `${BASE_URLS.FASTAPI}/rooms/${encodeURIComponent(String(roomId))}/grant/${encodeURIComponent(String(personnelId))}`,
    revokeRoomAccess: (roomId: string | number, personnelId: string | number) => `${BASE_URLS.FASTAPI}/rooms/${encodeURIComponent(String(roomId))}/revoke/${encodeURIComponent(String(personnelId))}`,
    roomPersonnel: (roomId: string | number) => `${BASE_URLS.FASTAPI}/rooms/${encodeURIComponent(String(roomId))}/personnel`,
    personnelRooms: (personnelId: string | number) => `${BASE_URLS.FASTAPI}/rooms/personnel/${encodeURIComponent(String(personnelId))}/rooms`,
    cameras: `${BASE_URLS.FASTAPI}/api/v1/cams`,
    cameraById: (cameraId: string | number) => `${BASE_URLS.FASTAPI}/api/v1/cams/${encodeURIComponent(String(cameraId))}`,
    cameraSettings: (sourceUri: string) => `${BASE_URLS.FASTAPI}/api/v1/sources/${encodeURIComponent(sourceUri)}`,
    cameraEffectiveSettings: (sourceUri: string) => `${BASE_URLS.FASTAPI}/api/v1/sources/${encodeURIComponent(sourceUri)}`,
    sources: `${BASE_URLS.FASTAPI}/api/v1/sources`,
    sourcePreviewConfig: `${BASE_URLS.FASTAPI}/api/v1/sources/preview-config`,
    broadcastGpuSources: `${BASE_URLS.FASTAPI}/api/v1/broadcast-gpu/sources`,
    liveBranchAcquire: (profile: "wall" | "fullscreen") => `${BASE_URLS.FASTAPI}/api/v1/live-branch/${profile}/acquire`,
    liveBranchHeartbeat: (profile: "wall" | "fullscreen") => `${BASE_URLS.FASTAPI}/api/v1/live-branch/${profile}/heartbeat`,
    liveBranchRelease: (profile: "wall" | "fullscreen") => `${BASE_URLS.FASTAPI}/api/v1/live-branch/${profile}/release`,
    sourceBySourceUri: (sourceUri: string) => `${BASE_URLS.FASTAPI}/api/v1/sources/${encodeURIComponent(sourceUri)}`,
    sourceById: (sourceId: string | number) => `${BASE_URLS.FASTAPI}/api/v1/sources/${encodeURIComponent(String(sourceId))}`,
    enableSourceById: (sourceId: string | number) => `${BASE_URLS.FASTAPI}/api/v1/sources/${encodeURIComponent(String(sourceId))}/enable`,
    disableSourceById: (sourceId: string | number) => `${BASE_URLS.FASTAPI}/api/v1/sources/${encodeURIComponent(String(sourceId))}/disable`,
    staticVideos: `${BASE_URLS.FASTAPI}/api/v1/static-videos`,
    staticVideoById: (videoId: string | number) => `${BASE_URLS.FASTAPI}/api/v1/static-videos/${encodeURIComponent(String(videoId))}`,
    staticVideoBySourceUri: (sourceUri: string) => `${BASE_URLS.FASTAPI}/api/v1/static-videos/${encodeURIComponent(sourceUri)}`,
    cameraHealthCheck: `${BASE_URLS.FASTAPI}/api/v1/cams/health-check`,
    shifts: `${BASE_URLS.FASTAPI}/api/v1/shifts`,
    bulkAssignPersonnelShifts: `${BASE_URLS.FASTAPI}/api/v1/shifts/bulk-assignments`,
    holidays: `${BASE_URLS.FASTAPI}/api/v1/holidays`,
    generalSettings: `${BASE_URLS.FASTAPI}/api/v1/settings/general`,
    plateSettingsGeneral: `${BASE_URLS.FASTAPI}/api/v1/plate-settings/general`,
    fireSmokeSettings: `${BASE_URLS.FASTAPI}/api/v1/fire-smoke/settings`,
    importProgress: `${BASE_URLS.FASTAPI}/api/v1/import-progress`,
    modelExports: `${BASE_URLS.FASTAPI}/api/v1/models/conversions`,
    modelEngineExports: `${BASE_URLS.FASTAPI}/api/v1/models/engine-exports`,
    modelExportById: (jobId: string | number) => `${BASE_URLS.FASTAPI}/api/v1/models/conversions/${encodeURIComponent(String(jobId))}`,
    carPlates: `${BASE_URLS.FASTAPI}/api/v1/car-plates`,
    carPlateById: (plateId: string | number) => `${BASE_URLS.FASTAPI}/api/v1/car-plates/${encodeURIComponent(String(plateId))}`,
    plateLogs: `${BASE_URLS.FASTAPI}/api/v1/plate-logs`,
    plateLogById: (logId: string | number) => `${BASE_URLS.FASTAPI}/api/v1/plate-logs/${encodeURIComponent(String(logId))}`,
    plateLogSnapshot: (logId: string | number) => `${BASE_URLS.FASTAPI}/api/v1/plate-logs/${encodeURIComponent(String(logId))}/snapshot`,
    plateLogThumbnail: (logId: string | number) => `${BASE_URLS.FASTAPI}/api/v1/plate-logs/${encodeURIComponent(String(logId))}/thumbnail`,
    plateLogVideo: (logId: string | number) => `${BASE_URLS.FASTAPI}/api/v1/plate-logs/${encodeURIComponent(String(logId))}/video`,
    fireLogs: `${BASE_URLS.FASTAPI}/api/v1/fire-logs`,
    fireLogById: (logId: string | number) => `${BASE_URLS.FASTAPI}/api/v1/fire-logs/${encodeURIComponent(String(logId))}`,
    fireLogSnapshot: (logId: string | number) => `${BASE_URLS.FASTAPI}/api/v1/fire-logs/${encodeURIComponent(String(logId))}/snapshot`,
    fireLogVideo: (logId: string | number) => `${BASE_URLS.FASTAPI}/api/v1/fire-logs/${encodeURIComponent(String(logId))}/video`,
    developer: {
      base: `${BASE_URLS.FASTAPI}/api/v1/developer`,
      apps: `${BASE_URLS.FASTAPI}/api/v1/developer/apps`,
      urls: `${BASE_URLS.FASTAPI}/api/v1/developer/urls`,
      appUrls: (appKey: string) => `${BASE_URLS.FASTAPI}/api/v1/developer/apps/${encodeURIComponent(appKey)}/urls`,
      testRequest: `${BASE_URLS.FASTAPI}/api/v1/developer/test-request`,
    },
    health: `${BASE_URLS.FASTAPI}/health`,
    auth: {
      login: `${BASE_URLS.FASTAPI}/api/v1/auth/login`,
      refresh: `${BASE_URLS.FASTAPI}/api/v1/auth/refresh`,
      me: `${BASE_URLS.FASTAPI}/api/v1/auth/me`,
      changePassword: `${BASE_URLS.FASTAPI}/api/v1/auth/me/password`,
      logout: `${BASE_URLS.FASTAPI}/api/v1/auth/logout`,
      users: `${BASE_URLS.FASTAPI}/api/v1/auth/users`,
      accessDefinitions: `${BASE_URLS.FASTAPI}/api/v1/auth/access/definitions`,
      websocketTicket: `${BASE_URLS.FASTAPI}/api/v1/auth/websocket-ticket`,
      userAccess: (userId: number) => `${BASE_URLS.FASTAPI}/api/v1/auth/users/${encodeURIComponent(String(userId))}/access`,
      deleteUser: (userId: number) => `${BASE_URLS.FASTAPI}/api/v1/auth/users/${encodeURIComponent(String(userId))}`,
    },
  },

  // ============ WebSocket URLs ============
  websocket: {
    base: BASE_URLS.WEBSOCKET,
    broadcast: `${BASE_URLS.WEBSOCKET}/api/v1/broadcast/ws?wall=true`,
    recentDetections: `${BASE_URLS.WEBSOCKET}/api/v1/broadcast/ws?wall=true&metadata_only=true`,
    videoWall: `${BASE_URLS.WEBSOCKET}/api/v1/video-wall/ws?wall=true`,
  },
};

// Helper function to build URLs with params
export const buildUrl = (base: string, params?: Record<string, string | number | boolean | null | undefined>) => {
  if (!params) return base;
  const query = new URLSearchParams(
    Object.entries(params).reduce<Record<string, string>>((acc, [key, value]) => {
      if (value !== null && value !== undefined) acc[key] = String(value);
      return acc;
    }, {}),
  ).toString();
  return query ? `${base}?${query}` : base;
};
