"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import type { ICellRendererParams } from "ag-grid-community";
import Layout from "../components/layout/Layout";
import AGGridTable from "../components/ui/ag-grid-table";
import type { AGGridColumn } from "../components/ui/ag-grid-table/types";
import type { AGGridServerSideFetch } from "../components/ui/ag-grid-table/serverSideData";
import { TableActionButton } from "../components/ui/TableActionButton";
import { URLs, buildUrl } from "../config/urls";
import { authFetch, useAuth } from "../providers/AuthProvider";
import { useTheme } from "../providers/ThemeProvider";
import { readApiResponseError } from "../utils/apiError";
import { alertSuccess, confirmApp, toastError, toastWarning } from "../utils/alerts";
import { formatLocalDateTime, formatNullableText, maskCameraUrl } from "../utils/locationGrid";
import { parsePaginatedResponse } from "../utils/locationApi";
import { adminOnlyMessage, canCreateCameras, canDeleteCameras, canEditCameras, canReadCameras, canReadSections, readOnlyRoleMessage } from "../utils/permissions";
import { parseSectionResponse, type SectionResponse } from "../types/location";
import { getCameraSectionId, parseCameraHealthCheckResponse, parseCameraResponse, type CameraCreateRequest, type CameraHealthCheckResponse, type CameraResponse, type CameraUpdateRequest } from "../types/camera";
import { fetchCameraPage } from "../services/cameraApi";
import { parseStaticVideoResponse, parseStaticVideoResponseList, staticVideoFilename, staticVideoMediaUrl, type StaticVideoResponse } from "../types/staticVideo";
import { createProcessingSourceTaskConfig, fetchProcessingSources, updateProcessingSourceTaskConfig } from "../task-management/lib/taskManagementApi";
import type { ProcessingSource, TaskSourceCandidate } from "../task-management/types";
import { DEFAULT_CAMERA_AUTOMATION_SCHEDULE, DEFAULT_CAMERA_SOURCE_OPTIONS, type CameraAutomationSchedule, type CameraSourceOptions } from "../types/cameraAdvanced";

const CameraModal = dynamic(() => import("../components/modals/CameraModal"), { ssr: false });
const StaticVideoModal = dynamic(() => import("../components/modals/StaticVideoModal"), { ssr: false });

type TableTab = "cameras" | "static-videos";

const readNumber = (value: FormDataEntryValue | null, fallback: number): number => {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
};

const sourceTypeLabel = (value: unknown): string => (value === "rtsp" ? "RTSP" : value === "usb" ? "USB" : value === "static_video" ? "ویدیوی ثابت" : value === "other" ? "سایر" : formatNullableText(value));

const staticVideoStatusLabel = (value: unknown): string => {
  switch (value) {
    case "uploaded":
      return "آپلود شده";
    case "queued":
      return "در صف پردازش";
    case "processing":
      return "در حال پردازش";
    case "completed":
      return "تکمیل‌شده";
    case "failed":
      return "ناموفق";
    default:
      return formatNullableText(value);
  }
};

const yesNoLabel = (value: unknown): string => (value === null || value === undefined ? "—" : value ? "بله" : "خیر");

const parseFormJson = <T extends object>(formData: FormData, key: string, fallback: T): T => {
  const raw = formData.get(key);
  if (typeof raw !== "string" || !raw.trim()) return fallback;
  try {
    return { ...fallback, ...JSON.parse(raw) } as T;
  } catch {
    return fallback;
  }
};

const normalizeComparableSourceUri = (value: string): string =>
  (() => {
    const normalized = value.trim();
    if (/^rtsps?:\/\//i.test(normalized)) {
      try {
        const url = new URL(normalized);
        const port = url.port ? `:${url.port}` : "";
        return `${url.protocol}//${url.hostname}${port}${url.pathname}`.replace(/\/+$/, "").toLocaleLowerCase("en-US");
      } catch {
        // Fall through to path-style normalization for malformed legacy rows.
      }
    }
    return normalized.replace(/\\/g, "/").replace(/\/+$/, "").toLocaleLowerCase("en-US");
  })();

const sourceMatchesStaticVideo = (source: ProcessingSource, video: StaticVideoResponse): boolean => {
  if (source.type !== "static-video") return false;
  if (source.staticVideoApiId) return source.staticVideoApiId === String(video.id);
  const videoUri = normalizeComparableSourceUri(video.source_uri);
  return [source.sourceUri, source.runtimeSourceId, source.displaySourceUri].some((value) => Boolean(value && normalizeComparableSourceUri(value) === videoUri));
};

const sourceMatchesCamera = (source: ProcessingSource, camera: CameraResponse): boolean => {
  if (source.type !== "camera") return false;
  if (source.cameraApiId) return source.cameraApiId === String(camera.id);

  // Legacy source rows may not contain camera_api_id. Require both the camera
  // name and URI so cameras that share an RTSP address are never cross-linked.
  const sourceUris = new Set([source.sourceUri, source.runtimeSourceId, source.displaySourceUri].filter((value): value is string => Boolean(value?.trim())).map(normalizeComparableSourceUri));
  return source.name === camera.camera_name && [camera.url, camera.source_id].some((value) => sourceUris.has(normalizeComparableSourceUri(value)));
};

export default function CamerasPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const canCreate = canCreateCameras(user);
  const canRead = canReadCameras(user);
  const canEdit = canEditCameras(user);
  const canDelete = canDeleteCameras(user);
  const canLoadSections = canReadSections(user);

  const [activeTable, setActiveTable] = useState<TableTab>("cameras");
  const [cameras, setCameras] = useState<CameraResponse[]>([]);
  const [totalCameras, setTotalCameras] = useState(0);
  const [serverSideRefreshKey, setServerSideRefreshKey] = useState(0);
  const [staticVideos, setStaticVideos] = useState<StaticVideoResponse[]>([]);
  const [sections, setSections] = useState<SectionResponse[]>([]);
  const [processingSources, setProcessingSources] = useState<ProcessingSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [staticVideoModalOpen, setStaticVideoModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [editingCamera, setEditingCamera] = useState<CameraResponse | null>(null);
  const [editingStaticVideo, setEditingStaticVideo] = useState<StaticVideoResponse | null>(null);
  const [previewStaticVideo, setPreviewStaticVideo] = useState<StaticVideoResponse | null>(null);

  const loadAuxiliaryData = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    const errors: string[] = [];
    try {
      const [sourceResult, staticVideoResponse, sectionResponse] = await Promise.all([
        canRead
          ? fetchProcessingSources()
              .then((items) => ({ ok: true as const, items }))
              .catch((error: unknown) => ({ ok: false as const, error }))
          : Promise.resolve({ ok: true as const, items: [] as ProcessingSource[] }),
        canRead ? authFetch(URLs.fastapi.staticVideos, { signal }) : Promise.resolve<Response | null>(null),
        canLoadSections
          ? authFetch(buildUrl(`${URLs.fastapi.sections}/`, { skip: 0, limit: 1000 }), { signal })
          : Promise.resolve<Response | null>(null),
      ]);
      if (sourceResult.ok) setProcessingSources(sourceResult.items);
      else {
        setProcessingSources([]);
        errors.push(sourceResult.error instanceof Error ? sourceResult.error.message : "خطا در دریافت تنظیمات منابع پردازشی");
      }
      if (!staticVideoResponse) setStaticVideos([]);
      else if (staticVideoResponse.ok) setStaticVideos(parseStaticVideoResponseList(await staticVideoResponse.json()));
      else {
        setStaticVideos([]);
        errors.push((await readApiResponseError(staticVideoResponse, "خطا در دریافت ویدیوهای ثابت")).message);
      }
      if (!sectionResponse) setSections([]);
      else if (sectionResponse.ok) setSections(parsePaginatedResponse(await sectionResponse.json(), parseSectionResponse).items);
      else {
        setSections([]);
        errors.push((await readApiResponseError(sectionResponse, "خطا در دریافت بخش‌ها")).message);
      }
      if (errors.length) toastError(errors.join("\n"), "خطا در همگام‌سازی");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      toastError(error instanceof Error ? error.message : "خطا در دریافت منابع ویدیویی", "خطا");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [canLoadSections, canRead]);

  const fetchCameras = useCallback<AGGridServerSideFetch<CameraResponse>>(async (request) => {
    const isDerivedRequest = request.purpose === "derived-cache";
    if (!canRead) {
      if (!isDerivedRequest) {
        setCameras([]);
        setTotalCameras(0);
      }
      return { rows: [], totalRows: 0, meta: { totalRowsExact: true } };
    }
    const page = await fetchCameraPage({
      skip: request.skip,
      limit: request.limit,
      search: request.quickFilter,
      signal: request.signal,
    });
    if (!isDerivedRequest) {
      setCameras(page.items);
      setTotalCameras(page.total);
    }
    return { rows: page.items, totalRows: page.total, meta: { totalRowsExact: page.totalKnown } };
  }, [canRead]);

  const refreshData = useCallback(async () => {
    setServerSideRefreshKey((current) => current + 1);
    await loadAuxiliaryData();
  }, [loadAuxiliaryData]);

  useEffect(() => {
    const controller = new AbortController();
    void loadAuxiliaryData(controller.signal);
    return () => controller.abort();
  }, [loadAuxiliaryData]);

  const checkCameraHealth = async (sourceUri: string): Promise<CameraHealthCheckResponse> => {
    const response = await authFetch(URLs.fastapi.cameraHealthCheck, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: sourceUri }),
    });
    if (!response.ok) throw await readApiResponseError(response, "خطا در بررسی اتصال دوربین");

    const payload: unknown = await response.json();
    const health = parseCameraHealthCheckResponse(payload);
    if (!health) throw new Error("پاسخ health-check دوربین معتبر نیست");
    return health;
  };

  const saveCameraSchedule = async (cameraId: number, cameraName: string, sourceUri: string, schedule: CameraAutomationSchedule) => {
    const scheduleResponse = await fetch(`/api/mock/cameras/${cameraId}/schedule`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        camera_id: cameraId,
        camera_name: cameraName,
        source_uri: sourceUri,
        ...schedule,
        updated_at: new Date().toISOString(),
      }),
    });
    if (!scheduleResponse.ok) throw new Error("ذخیره برنامه آزمایشی دوربین ناموفق بود");
  };

  const syncCameraAdvancedOptions = async (cameraRecord: CameraResponse, sourceOptions: CameraSourceOptions, existingOverride?: ProcessingSource): Promise<ProcessingSource | null> => {
    const existing = existingOverride ?? processingSources.find((source) => sourceMatchesCamera(source, cameraRecord));
    const mediaPatch = {
      sourceUri: cameraRecord.url,
      name: cameraRecord.camera_name,
      frameWidth: cameraRecord.width,
      frameHeight: cameraRecord.high,
      sourceType: "rtsp" as const,
      cameraApiId: String(cameraRecord.id),
      metadata: {
        section_id: cameraRecord.section_id,
        camera_api_id: cameraRecord.id,
      },
    };

    if (existing) {
      return updateProcessingSourceTaskConfig(existing, sourceOptions.processes, sourceOptions.thresholds, sourceOptions.drawOptions, sourceOptions.enabled, cameraRecord.camera_name, mediaPatch);
    }

    // On create, an untouched AI tab means the user wants only a camera row.
    if (sourceOptions.processes.length === 0) return null;

    const candidate: TaskSourceCandidate = {
      id: `camera:${cameraRecord.id}`,
      mediaId: String(cameraRecord.id),
      type: "camera",
      name: cameraRecord.camera_name,
      sourceUri: cameraRecord.url,
      displaySourceUri: cameraRecord.url,
      frameWidth: cameraRecord.width,
      frameHeight: cameraRecord.high,
      sourceType: "rtsp",
      cameraApiId: String(cameraRecord.id),
      metadata: mediaPatch.metadata,
      locked: false,
    };
    return createProcessingSourceTaskConfig(candidate, sourceOptions.processes, sourceOptions.thresholds, sourceOptions.drawOptions, sourceOptions.enabled, cameraRecord.camera_name);
  };

  const waitForRegisteredStaticVideoSource = async (videoRecord: StaticVideoResponse): Promise<{ source?: ProcessingSource; sources: ProcessingSource[] }> => {
    let latestSources: ProcessingSource[] = [];
    for (let attempt = 0; attempt < 4; attempt += 1) {
      latestSources = await fetchProcessingSources();
      const source = latestSources.find((item) => sourceMatchesStaticVideo(item, videoRecord));
      if (source) return { source, sources: latestSources };
      if (attempt < 3) {
        await new Promise((resolve) => window.setTimeout(resolve, 200 * (attempt + 1)));
      }
    }
    return { sources: latestSources };
  };

  const syncStaticVideoAdvancedOptions = async (videoRecord: StaticVideoResponse, sourceOptions: CameraSourceOptions, existingOverride?: ProcessingSource): Promise<ProcessingSource | null> => {
    const existing = existingOverride ?? processingSources.find((source) => sourceMatchesStaticVideo(source, videoRecord));
    const frameWidth = existing?.frameWidth ?? 640;
    const frameHeight = existing?.frameHeight ?? 640;
    const mediaPatch = {
      sourceUri: videoRecord.source_uri,
      name: videoRecord.name,
      frameWidth,
      frameHeight,
      sourceType: "static_video" as const,
      loop: videoRecord.loop,
      staticVideoApiId: String(videoRecord.id),
      metadata: {
        ...(existing?.metadata ?? {}),
        static_video_id: videoRecord.id,
        static_video_source_uri: videoRecord.source_uri,
      },
    };

    if (existing) {
      return updateProcessingSourceTaskConfig(existing, sourceOptions.processes, sourceOptions.thresholds, sourceOptions.drawOptions, sourceOptions.enabled, videoRecord.name, mediaPatch);
    }

    if (sourceOptions.processes.length === 0) return null;

    const candidate: TaskSourceCandidate = {
      id: `static-video:${videoRecord.source_uri}`,
      mediaId: videoRecord.source_uri,
      type: "static-video",
      name: videoRecord.name,
      sourceUri: videoRecord.source_uri,
      displaySourceUri: videoRecord.source_uri,
      frameWidth,
      frameHeight,
      sourceType: "static_video",
      loop: videoRecord.loop,
      staticVideoApiId: String(videoRecord.id),
      metadata: mediaPatch.metadata,
      locked: false,
    };

    try {
      return await createProcessingSourceTaskConfig(candidate, sourceOptions.processes, sourceOptions.thresholds, sourceOptions.drawOptions, sourceOptions.enabled, videoRecord.name);
    } catch (createError) {
      // A backend may register the static-video source asynchronously. If it
      // appeared while POST was attempted, update that row instead of failing
      // with a duplicate-source error.
      const registered = await waitForRegisteredStaticVideoSource(videoRecord);
      setProcessingSources(registered.sources);
      if (!registered.source) throw createError;
      return updateProcessingSourceTaskConfig(registered.source, sourceOptions.processes, sourceOptions.thresholds, sourceOptions.drawOptions, sourceOptions.enabled, videoRecord.name, {
        ...mediaPatch,
        frameWidth: registered.source.frameWidth ?? frameWidth,
        frameHeight: registered.source.frameHeight ?? frameHeight,
        metadata: {
          ...registered.source.metadata,
          static_video_source_uri: videoRecord.source_uri,
        },
      });
    }
  };

  const createCamera = async (formData: FormData) => {
    if (!canCreate) throw new Error(adminOnlyMessage);

    const url = String(formData.get("url") ?? "").trim();
    const sectionId = Number(formData.get("section_id") ?? 0);
    if (!url) throw new Error("آدرس منبع دوربین الزامی است");
    if (!Number.isInteger(sectionId) || sectionId <= 0) throw new Error("انتخاب بخش دوربین الزامی است");

    const payload: CameraCreateRequest = {
      camera_name: String(formData.get("camera_name") ?? "").trim(),
      camera_number: readNumber(formData.get("camera_number"), 1),
      width: readNumber(formData.get("width"), 640),
      high: readNumber(formData.get("high"), 640),
      source_type: "rtsp",
      section_id: sectionId,
      url,
    };

    const response = await authFetch(URLs.fastapi.cameras, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw await readApiResponseError(response, "خطا در ایجاد دوربین");
    const createdPayload: unknown = await response.json().catch(() => null);
    const createdCamera = parseCameraResponse(createdPayload);
    if (!createdCamera) throw new Error("دوربین ساخته شد، اما پاسخ ایجاد دوربین معتبر نبود");

    const sourceOptions = parseFormJson(formData, "source_options", DEFAULT_CAMERA_SOURCE_OPTIONS);
    const schedule = parseFormJson(formData, "automation_schedule", DEFAULT_CAMERA_AUTOMATION_SCHEDULE);
    const warnings: string[] = [];

    if (sourceOptions.processes.length > 0) {
      try {
        await syncCameraAdvancedOptions(createdCamera, sourceOptions);
      } catch (error) {
        warnings.push(error instanceof Error ? error.message : "ایجاد source پردازشی ناموفق بود");
      }
    }
    try {
      await saveCameraSchedule(createdCamera.id, createdCamera.camera_name, createdCamera.url, schedule);
    } catch (error) {
      warnings.push(error instanceof Error ? error.message : "ذخیره زمان‌بندی ناموفق بود");
    }

    setCameraModalOpen(false);
    setActiveTable("cameras");
    await refreshData();
    if (warnings.length > 0) {
      toastWarning(`دوربین ساخته شد، اما ${warnings.join("؛ ")}. می‌توانید source را بعداً از مدیریت منابع تصویری اختصاص دهید.`, "ثبت ناقص");
      return;
    }
    await alertSuccess(sourceOptions.processes.length > 0 ? "دوربین و source پردازشی آن با موفقیت ایجاد شدند" : "دوربین با موفقیت ایجاد شد؛ source پردازشی برای آن ساخته نشد", "ثبت موفق");
  };

  const createStaticVideo = async (formData: FormData) => {
    if (!canCreate) throw new Error(adminOnlyMessage);
    const file = formData.get("file");
    if (!(file instanceof File)) throw new Error("فایل ویدیوی ثابت انتخاب نشده است");
    const name = String(formData.get("name") ?? "").trim();
    const loop = formData.get("loop") === "true";
    const upload = new FormData();
    upload.set("file", file);

    const response = await authFetch(buildUrl(URLs.fastapi.staticVideos, { name: name || undefined, loop }), { method: "POST", body: upload });
    if (!response.ok) throw await readApiResponseError(response, "خطا در آپلود ویدیوی ثابت");

    const createdPayload: unknown = await response.json().catch(() => null);
    const createdVideo = parseStaticVideoResponse(createdPayload);
    if (!createdVideo) throw new Error("ویدیو آپلود شد، اما پاسخ ایجاد ویدیوی ثابت معتبر نبود");

    const sourceOptions = parseFormJson(formData, "source_options", DEFAULT_CAMERA_SOURCE_OPTIONS);
    const warnings: string[] = [];

    if (sourceOptions.processes.length > 0) {
      try {
        // The static-video endpoint may register its source before returning.
        // Refresh first so we PATCH that row instead of creating a duplicate.
        const registered = await waitForRegisteredStaticVideoSource(createdVideo);
        setProcessingSources(registered.sources);
        await syncStaticVideoAdvancedOptions(createdVideo, sourceOptions, registered.source);
      } catch (error) {
        warnings.push(error instanceof Error ? error.message : "ایجاد source پردازشی ویدیو ناموفق بود");
      }
    }

    // app(31) keeps a newly uploaded static video in the `uploaded` state.
    // It must only be moved to `queued` by creating a processing source/task.
    // Therefore, when no AI task is selected, do not create, discover, update,
    // or delete a source; leave the uploaded video record untouched.

    setStaticVideoModalOpen(false);
    setActiveTable("static-videos");
    await refreshData();
    if (warnings.length > 0) {
      toastWarning(`ویدیو آپلود شد، اما ${warnings.join("؛ ")}. می‌توانید source را بعداً از مدیریت منابع تصویری تنظیم کنید.`, "ثبت ناقص");
      return;
    }
    await alertSuccess(sourceOptions.processes.length > 0 ? "ویدیوی ثابت و source پردازشی آن با موفقیت ایجاد شدند" : "ویدیوی ثابت با موفقیت آپلود شد؛ پردازش هوش مصنوعی برای آن انتخاب نشد", "ثبت موفق");
  };

  const updateCamera = async (formData: FormData) => {
    if (!canEdit) throw new Error(adminOnlyMessage);
    if (!editingCamera) return;

    const sectionId = Number(formData.get("section_id") ?? 0);
    if (!Number.isInteger(sectionId) || sectionId <= 0) throw new Error("انتخاب بخش دوربین الزامی است");

    const existingSource = processingSources.find((source) => sourceMatchesCamera(source, editingCamera));
    const payload: CameraUpdateRequest = {
      camera_name: String(formData.get("camera_name") ?? "").trim(),
      camera_number: readNumber(formData.get("camera_number"), editingCamera.camera_number),
      width: readNumber(formData.get("width"), editingCamera.width),
      high: readNumber(formData.get("high"), editingCamera.high),
      source_type: editingCamera.source_type,
      section_id: sectionId,
    };
    const replacementUrl = String(formData.get("url") ?? "").trim();
    if (replacementUrl) payload.url = replacementUrl;

    const response = await authFetch(URLs.fastapi.cameraById(editingCamera.id), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw await readApiResponseError(response, "خطا در ویرایش دوربین");
    const updatedPayload: unknown = await response.json().catch(() => null);
    const updatedCamera = parseCameraResponse(updatedPayload);
    if (!updatedCamera) throw new Error("دوربین ویرایش شد، اما پاسخ ویرایش معتبر نبود");

    const sourceOptions = parseFormJson(formData, "source_options", DEFAULT_CAMERA_SOURCE_OPTIONS);
    const schedule = parseFormJson(formData, "automation_schedule", DEFAULT_CAMERA_AUTOMATION_SCHEDULE);
    const warnings: string[] = [];

    try {
      // Existing source rows are updated with PATCH. A source is created only
      // when the user has selected at least one AI process.
      await syncCameraAdvancedOptions(updatedCamera, sourceOptions, existingSource);
    } catch (error) {
      warnings.push(error instanceof Error ? error.message : "همگام‌سازی source پردازشی ناموفق بود");
    }
    try {
      await saveCameraSchedule(updatedCamera.id, updatedCamera.camera_name, updatedCamera.url, schedule);
    } catch (error) {
      warnings.push(error instanceof Error ? error.message : "ذخیره زمان‌بندی ناموفق بود");
    }

    setCameraModalOpen(false);
    setEditingCamera(null);
    await refreshData();
    if (warnings.length > 0) {
      toastWarning(`دوربین ویرایش شد، اما ${warnings.join("؛ ")}.`, "ویرایش ناقص");
      return;
    }
    await alertSuccess("دوربین و source پردازشی آن با موفقیت همگام شدند", "ویرایش موفق");
  };

  const updateStaticVideo = async (formData: FormData) => {
    if (!canEdit) throw new Error(adminOnlyMessage);
    if (!editingStaticVideo) return;

    const name = String(formData.get("name") ?? "").trim();
    if (!name) throw new Error("نام ویدیوی ثابت الزامی است");

    const existingSource = processingSources.find((source) => sourceMatchesStaticVideo(source, editingStaticVideo));
    const loop = formData.get("loop") === "true";
    const response = await authFetch(URLs.fastapi.staticVideoById(editingStaticVideo.id), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, loop }),
    });
    if (!response.ok) throw await readApiResponseError(response, "خطا در ویرایش ویدیوی ثابت");

    const updatedPayload: unknown = await response.json().catch(() => null);
    const updatedVideo = parseStaticVideoResponse(updatedPayload);
    if (!updatedVideo) throw new Error("ویدیو ویرایش شد، اما پاسخ ویرایش ویدیوی ثابت معتبر نبود");

    const sourceOptions = parseFormJson(formData, "source_options", DEFAULT_CAMERA_SOURCE_OPTIONS);
    const warnings: string[] = [];
    if (existingSource || sourceOptions.processes.length > 0) {
      try {
        await syncStaticVideoAdvancedOptions(updatedVideo, sourceOptions, existingSource);
      } catch (error) {
        warnings.push(error instanceof Error ? error.message : "همگام‌سازی source پردازشی ویدیو ناموفق بود");
      }
    }

    setStaticVideoModalOpen(false);
    setEditingStaticVideo(null);
    await refreshData();
    if (warnings.length > 0) {
      toastWarning(`ویدیو ویرایش شد، اما ${warnings.join("؛ ")}.`, "ویرایش ناقص");
      return;
    }
    await alertSuccess(sourceOptions.processes.length > 0 ? "ویدیوی ثابت و source پردازشی آن با موفقیت همگام شدند" : "ویدیوی ثابت با موفقیت ویرایش شد", "ویرایش موفق");
  };

  const deleteCamera = async (camera: CameraResponse) => {
    if (!canDelete) {
      toastError(adminOnlyMessage, "دسترسی محدود");
      return;
    }
    const confirmed = await confirmApp(`آیا از حذف دوربین «${camera.name}» اطمینان دارید؟`, "تأیید حذف دوربین");
    if (!confirmed) return;

    const response = await authFetch(URLs.fastapi.cameraById(camera.id), { method: "DELETE" });
    if (!response.ok) {
      toastError((await readApiResponseError(response, "خطا در حذف دوربین")).message, "خطا");
      return;
    }

    await refreshData();
    await alertSuccess("دوربین حذف شد", "حذف موفق");
  };

  const deleteStaticVideo = async (video: StaticVideoResponse) => {
    if (!canDelete) {
      toastError(adminOnlyMessage, "دسترسی محدود");
      return;
    }

    const confirmed = await confirmApp(`آیا از حذف ویدیوی ثابت «${video.name}» اطمینان دارید؟ فایل و رکورد منبع حذف می‌شوند.`, "تأیید حذف ویدیوی ثابت");
    if (!confirmed) return;

    const response = await authFetch(URLs.fastapi.staticVideoById(video.id), {
      method: "DELETE",
    });
    if (!response.ok) {
      toastError((await readApiResponseError(response, "خطا در حذف ویدیوی ثابت")).message, "خطا");
      return;
    }

    if (previewStaticVideo?.source_uri === video.source_uri) setPreviewStaticVideo(null);
    await refreshData();
    await alertSuccess("ویدیوی ثابت حذف شد", "حذف موفق");
  };

  const sectionNameById = useMemo(() => new Map(sections.map((section) => [section.id, section.name])), [sections]);

  const cameraColumns = useMemo<AGGridColumn<CameraResponse>[]>(
    () => [
      { field: "name", headerName: "نام دوربین", minWidth: 180, flex: 1 },
      { field: "camera_number", headerName: "شماره دوربین", width: 130 },
      {
        field: "source_type",
        headerName: "نوع منبع",
        width: 120,
        valueFormatter: (params) => sourceTypeLabel(params.value),
      },
      {
        field: "section",
        headerName: "بخش",
        minWidth: 150,
        valueGetter: (params) => {
          const sectionId = getCameraSectionId(params.data);
          return sectionId ? (sectionNameById.get(sectionId) ?? `بخش ${sectionId}`) : null;
        },
        valueFormatter: (params) => formatNullableText(params.value),
      },
      {
        field: "source_uri",
        headerName: "منبع ویدیو",
        minWidth: 250,
        flex: 1,
        valueFormatter: (params) => maskCameraUrl(params.value),
        tooltipValueGetter: (params) => maskCameraUrl(params.value),
      },
      {
        field: "resolution",
        headerName: "ابعاد فریم",
        width: 130,
        valueGetter: (params) => `${params.data?.frame_width ?? "—"} × ${params.data?.frame_height ?? "—"}`,
      },
      {
        field: "created_at_jalali",
        headerName: "زمان ایجاد",
        minWidth: 165,
        valueFormatter: (params) => formatLocalDateTime(params.value),
      },
      {
        field: "updated_at_jalali",
        headerName: "آخرین ویرایش",
        minWidth: 165,
        valueFormatter: (params) => formatLocalDateTime(params.value),
      },
      {
        field: "actions",
        headerName: "عملیات",
        width: 220,
        pinned: "left",
        sortable: false,
        filter: false,
        cellRenderer: (params: ICellRendererParams<CameraResponse>) => {
          const camera = params.data;
          if (!camera) return null;
          return (
            <div style={{ display: "flex", gap: 6, alignItems: "center", justifyContent: "center", height: "100%" }}>
              <button
                type="button"
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  router.push(`/cameras/${encodeURIComponent(camera.id)}`);
                }}
                style={{
                  background: "rgba(14, 165, 233, 0.14)",
                  border: "1px solid rgba(14, 165, 233, 0.24)",
                  borderRadius: 6,
                  padding: "4px 10px",
                  color: "#0ea5e9",
                  cursor: "pointer",
                  fontFamily: "var(--app-font-family)",
                  fontSize: "var(--app-font-size-sm)",
                  fontWeight: 600,
                }}
              >
                👁️
              </button>
              {canEdit && (
                <TableActionButton
                  action="edit"
                  onClick={() => {
                    setEditingCamera(camera);
                    setEditingStaticVideo(null);
                    setModalMode("edit");
                    setCameraModalOpen(true);
                  }}
                />
              )}
              {canDelete && <TableActionButton action="delete" onClick={() => void deleteCamera(camera)} />}
            </div>
          );
        },
      },
    ],
    [canDelete, canEdit, router, sectionNameById],
  );

  const staticVideoColumns = useMemo<AGGridColumn<StaticVideoResponse>[]>(
    () => [
      { field: "name", headerName: "نام ویدیو", minWidth: 200, flex: 1 },
      {
        field: "filename",
        headerName: "نام فایل",
        minWidth: 220,
        valueGetter: (params) => staticVideoFilename(params.data?.source_uri ?? ""),
      },
      {
        field: "source_uri",
        headerName: "مسیر منبع",
        minWidth: 320,
        flex: 1,
        valueFormatter: (params) => formatNullableText(params.value),
        tooltipValueGetter: (params) => String(params.value ?? ""),
      },
      {
        field: "source_type",
        headerName: "نوع منبع",
        width: 140,
        valueFormatter: (params) => sourceTypeLabel(params.value),
      },
      {
        field: "loop",
        headerName: "پخش تکراری",
        width: 125,
        valueFormatter: (params) => yesNoLabel(params.value),
      },
      {
        field: "processing_status",
        headerName: "وضعیت پردازش",
        minWidth: 155,
        valueFormatter: (params) => staticVideoStatusLabel(params.value),
      },
      {
        field: "is_processed",
        headerName: "پردازش شده",
        width: 135,
        valueFormatter: (params) => yesNoLabel(params.value),
      },
      {
        field: "processing_attempts",
        headerName: "تعداد تلاش",
        width: 125,
        valueFormatter: (params) => Number(params.value ?? 0).toLocaleString("fa-IR"),
      },
      {
        field: "processing_started_at",
        headerName: "شروع پردازش",
        minWidth: 190,
        valueFormatter: (params) => formatLocalDateTime(params.value),
      },
      {
        field: "processing_completed_at",
        headerName: "پایان پردازش",
        minWidth: 190,
        valueFormatter: (params) => formatLocalDateTime(params.value),
      },
      {
        field: "processing_error",
        headerName: "خطای پردازش",
        minWidth: 260,
        flex: 1,
        valueFormatter: (params) => formatNullableText(params.value),
        tooltipValueGetter: (params) => String(params.value ?? ""),
      },
      {
        field: "actions",
        headerName: "عملیات",
        width: 210,
        pinned: "left",
        sortable: false,
        filter: false,
        cellRenderer: (params: ICellRendererParams<StaticVideoResponse>) => {
          const video = params.data;
          if (!video) return null;
          return (
            <div style={{ display: "flex", gap: 6, alignItems: "center", justifyContent: "center", height: "100%" }}>
              <button
                type="button"
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  setPreviewStaticVideo(video);
                }}
                style={{
                  background: "rgba(14, 165, 233, 0.14)",
                  border: "1px solid rgba(14, 165, 233, 0.24)",
                  borderRadius: 6,
                  padding: "4px 10px",
                  color: "#0ea5e9",
                  cursor: "pointer",
                  fontFamily: "var(--app-font-family)",
                  fontSize: "var(--app-font-size-sm)",
                  fontWeight: 700,
                  whiteSpace: "nowrap",
                }}
              >
                ▶ نمایش
              </button>
              {canEdit && (
                <TableActionButton
                  action="edit"
                  onClick={() => {
                    setEditingCamera(null);
                    setEditingStaticVideo(video);
                    setModalMode("edit");
                    setStaticVideoModalOpen(true);
                  }}
                />
              )}
              {canDelete && <TableActionButton action="delete" onClick={() => void deleteStaticVideo(video)} />}
            </div>
          );
        },
      },
    ],
    [canDelete, canEdit, previewStaticVideo?.source_uri],
  );

  const editingCameraSource = useMemo(() => (editingCamera ? (processingSources.find((source) => sourceMatchesCamera(source, editingCamera)) ?? null) : null), [editingCamera, processingSources]);

  const editingStaticVideoSource = useMemo(() => (editingStaticVideo ? (processingSources.find((source) => sourceMatchesStaticVideo(source, editingStaticVideo)) ?? null) : null), [editingStaticVideo, processingSources]);

  const staticVideoDataVersion = useMemo(() => staticVideos.map((video) => `${video.id}:${video.name}:${video.loop ? 1 : 0}:${video.processing_status}`).join("|"), [staticVideos]);

  const isCameraTable = activeTable === "cameras";
  const activeCount = isCameraTable ? cameras.length : staticVideos.length;

  return (
    <Layout title="📷 مدیریت منابع ویدیویی" subtitle="مدیریت دوربین‌های RTSP و ویدیوهای ثابت" showHeader={true} showFooter={true}>
      <style>{`
        .camera-page-tab:hover { transform: translateY(-1px); }
        .camera-page-add:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2); }
      `}</style>

      <div dir="rtl" style={{ width: "100%", flex: 1, minHeight: 0, display: "flex", flexDirection: "column", gap: 6, height: "100%" }}>
        <div
          style={{
            background: isDark ? "rgba(16, 18, 27, 0.7)" : "rgba(255, 255, 255, 0.95)",
            backdropFilter: "blur(12px)",
            border: isDark ? "1px solid rgba(255, 255, 255, 0.1)" : "1px solid rgba(0, 0, 0, 0.1)",
            boxShadow: isDark ? "0 8px 32px rgba(0, 0, 0, 0.3)" : "0 8px 32px rgba(0, 0, 0, 0.08)",
            borderRadius: 16,
            flex: 1,
            minHeight: 0,
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div style={{ padding: "10px 12px", flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
            <div
              role="tablist"
              aria-label="نوع جدول منابع ویدیویی"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: 6,
                padding: 5,
                marginBottom: 10,
                borderRadius: 12,
                border: "1px solid var(--border)",
                background: isDark ? "rgba(255,255,255,0.04)" : "rgba(15,23,42,0.035)",
                flexShrink: 0,
              }}
            >
              {[
                { key: "cameras" as const, label: "دوربین‌ها", icon: "📷", count: cameras.length },
                { key: "static-videos" as const, label: "ویدیوهای ثابت", icon: "🎞️", count: staticVideos.length },
              ].map((tab) => {
                const active = activeTable === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className="camera-page-tab"
                    onClick={() => setActiveTable(tab.key)}
                    style={{
                      minHeight: 40,
                      border: active ? "1px solid rgba(var(--accent-rgb), 0.35)" : "1px solid transparent",
                      borderRadius: 9,
                      background: active ? "rgba(var(--accent-rgb), 0.13)" : "transparent",
                      color: active ? "var(--accent)" : "var(--text-muted)",
                      cursor: "pointer",
                      fontFamily: "var(--app-font-family)",
                      fontWeight: 800,
                      transition: "all 0.18s ease",
                    }}
                  >
                    {tab.icon} {tab.label} ({tab.count.toLocaleString("fa-IR")})
                  </button>
                );
              })}
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, flexWrap: "wrap", gap: 12, flexShrink: 0 }}>
              <div>
                <h2 style={{ fontSize: "1.3rem", fontWeight: 700, color: "var(--accent)", margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
                  <span>{isCameraTable ? "📹" : "🎬"}</span>
                  <span>{isCameraTable ? "لیست دوربین‌ها" : "لیست ویدیوهای ثابت"}</span>
                </h2>
                <p style={{ fontSize: "0.85rem", color: isDark ? "#94a3b8" : "#64748b", marginTop: 4 }}>
                  مجموعاً {activeCount.toLocaleString("fa-IR")} {isCameraTable ? "دوربین" : "ویدیوی ثابت"} ثبت شده است
                </p>
                {!isCameraTable && <p style={{ fontSize: "var(--app-font-size-sm)", color: "var(--text-muted)", margin: "3px 0 0" }}>از ستون عملیات برای پخش، ویرایش نام یا جایگزینی فایل و حذف ویدیوی ثابت استفاده کنید.</p>}
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                {!canCreate && !canEdit && !canDelete && <span style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>{readOnlyRoleMessage}</span>}
                {canCreate && <button
                  type="button"
                  className="camera-page-add"
                  title={isCameraTable ? "افزودن دوربین" : "افزودن ویدیوی ثابت"}
                  onClick={() => {
                    setEditingCamera(null);
                    setEditingStaticVideo(null);
                    setModalMode("create");
                    if (isCameraTable) {
                      setCameraModalOpen(true);
                    } else {
                      setStaticVideoModalOpen(true);
                    }
                  }}
                  style={{
                    padding: "12px 24px",
                    background: "linear-gradient(135deg, #10b981, #059669)",
                    color: "white",
                    border: "none",
                    borderRadius: 12,
                    cursor: "pointer",
                    fontWeight: 600,
                    fontSize: "0.95rem",
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    transition: "all 0.3s ease",
                    opacity: 1,
                    fontFamily: "var(--app-font-family)",
                  }}
                >
                  <span>➕</span>
                  <span>{isCameraTable ? "افزودن دوربین" : "افزودن ویدیوی ثابت"}</span>
                </button>}
              </div>
            </div>

            <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
              {isCameraTable ? (
                <AGGridTable<CameraResponse>
                  key="camera-sources-grid"
                  data={cameras}
                  columns={cameraColumns}
                  title=""
                  getRowId={(row) => row.id}
                  loading={loading}
                  lang="fa"
                  showGridWhenEmpty={true}
                  minGridHeight={420}
                  withPagination={true}
                  pageSize={20}
                  rowModelType="serverSide"
                  serverSideFetch={fetchCameras}
                  serverSideOptions={{ pageSize: 20, maxPageSize: 1000 }}
                  serverSideRefreshKey={serverSideRefreshKey}
                  estimatedRowCount={totalCameras}
                  cacheBlockSize={20}
                  maxBlocksInCache={2}
                  pageSizeOptions={[10, 20, 50, 100]}
                  withSearch={true}
                  withExcelExport={true}
                  withCsvExport={true}
                  withRefresh={true}
                  withColumnFit={true}
                  withSidebar={true}
                  withGrouping={true}
                  withSelection={false}
                  withStats={false}
                  withPivot={false}
                  customStats={<span style={{ display: "none" }} aria-hidden="true" />}
                  showLayoutControls={false}
                  withSavedViews={false}
                  rowHeight={42}
                  headerHeight={34}
                  className="flex-1 min-h-0"
                  onRefresh={refreshData}
                  storageKey="cameras-table-page-v5"
                  autoPersistColumnState={false}
                  autoRestoreColumnState={false}
                  themeMode={isDark ? "dark" : "light"}
                  visualDensity="compact"
                  designVariant="minimal"
                />
              ) : (
                <AGGridTable<StaticVideoResponse>
                  key="static-video-sources-grid"
                  data={staticVideos}
                  dataVersion={staticVideoDataVersion}
                  columns={staticVideoColumns}
                  title=""
                  getRowId={(row) => row.id}
                  loading={loading}
                  lang="fa"
                  showGridWhenEmpty={true}
                  minGridHeight={420}
                  withPagination={true}
                  pageSize={20}
                  pageSizeOptions={[10, 20, 50, 100]}
                  withSearch={true}
                  withExcelExport={true}
                  withCsvExport={true}
                  withRefresh={true}
                  withColumnFit={true}
                  withSidebar={true}
                  withGrouping={true}
                  withSelection={false}
                  withStats={false}
                  withPivot={false}
                  customStats={<span style={{ display: "none" }} aria-hidden="true" />}
                  showLayoutControls={false}
                  withSavedViews={false}
                  rowHeight={42}
                  headerHeight={34}
                  className="flex-1 min-h-0"
                  onRefresh={loadAuxiliaryData}
                  storageKey="static-videos-table-page-v1"
                  autoPersistColumnState={false}
                  autoRestoreColumnState={false}
                  themeMode={isDark ? "dark" : "light"}
                  visualDensity="compact"
                  designVariant="minimal"
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {cameraModalOpen && (
        <CameraModal
          isOpen={cameraModalOpen}
          onClose={() => {
            setCameraModalOpen(false);
            setEditingCamera(null);
          }}
          onSubmit={modalMode === "create" ? createCamera : updateCamera}
          onHealthCheck={checkCameraHealth}
          mode={modalMode}
          camera={editingCamera}
          sourceConfig={editingCameraSource}
          sections={sections}
        />
      )}

      {staticVideoModalOpen && (
        <StaticVideoModal
          isOpen={staticVideoModalOpen}
          onClose={() => {
            setStaticVideoModalOpen(false);
            setEditingStaticVideo(null);
          }}
          onSubmit={modalMode === "create" ? createStaticVideo : updateStaticVideo}
          mode={modalMode}
          staticVideo={editingStaticVideo}
          sourceConfig={editingStaticVideoSource}
        />
      )}

      {previewStaticVideo && (
        <div
          role="presentation"
          onMouseDown={() => setPreviewStaticVideo(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1200,
            display: "grid",
            placeItems: "center",
            padding: 20,
            background: "rgba(2, 6, 23, 0.78)",
            backdropFilter: "blur(6px)",
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label={`نمایش ویدیوی ${previewStaticVideo.name}`}
            onMouseDown={(event) => event.stopPropagation()}
            dir="rtl"
            style={{
              width: "min(960px, 96vw)",
              maxHeight: "92vh",
              overflow: "auto",
              borderRadius: 18,
              border: "1px solid var(--border)",
              background: "var(--surface)",
              boxShadow: "0 28px 80px rgba(0, 0, 0, 0.45)",
              padding: 16,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 12 }}>
              <div>
                <h3 style={{ margin: 0, color: "var(--text)", fontSize: "1.05rem" }}>{previewStaticVideo.name}</h3>
                <p dir="ltr" style={{ margin: "4px 0 0", color: "var(--text-muted)", fontSize: "var(--app-font-size-sm)", wordBreak: "break-all" }}>
                  {staticVideoFilename(previewStaticVideo.source_uri)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewStaticVideo(null)}
                aria-label="بستن ویدیو"
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  border: "1px solid var(--border)",
                  background: "var(--surface-2)",
                  color: "var(--text)",
                  cursor: "pointer",
                  fontSize: 22,
                }}
              >
                ×
              </button>
            </div>
            <video
              key={previewStaticVideo.source_uri}
              controls
              autoPlay
              preload="metadata"
              src={staticVideoMediaUrl(previewStaticVideo.source_uri, URLs.fastapi.base)}
              style={{
                display: "block",
                width: "100%",
                maxHeight: "72vh",
                borderRadius: 12,
                background: "#000",
              }}
            >
              مرورگر شما امکان پخش این فرمت ویدیو را ندارد.
            </video>
          </section>
        </div>
      )}
    </Layout>
  );
}
