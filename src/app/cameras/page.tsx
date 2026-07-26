"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { ICellRendererParams } from "ag-grid-community";
import Layout from "../components/layout/Layout";
import AGGridTable from "../components/ui/ag-grid-table";
import type { AGGridColumn } from "../components/ui/ag-grid-table/types";
import { TableActionButton } from "../components/ui/TableActionButton";
import CameraModal, { type CameraModalResource } from "../components/modals/CameraModal";
import { URLs, buildUrl } from "../config/urls";
import { authFetch, useAuth } from "../providers/AuthProvider";
import { useTheme } from "../providers/ThemeProvider";
import { readApiResponseError } from "../utils/apiError";
import { alertSuccess, confirmApp, toastError } from "../utils/alerts";
import { formatLocalDateTime, formatNullableText, maskCameraUrl } from "../utils/locationGrid";
import { parsePaginatedResponse } from "../utils/locationApi";
import {
  adminOnlyMessage,
  canDeleteCameras,
  canManageCameras,
  readOnlyRoleMessage,
} from "../utils/permissions";
import { parseSectionResponse, type SectionResponse } from "../types/location";
import {
  getCameraSectionId,
  parseCameraHealthCheckResponse,
  type CameraCreateRequest,
  type CameraHealthCheckResponse,
  type CameraMetadata,
  type CameraResponse,
  type CameraUpdateRequest,
} from "../types/camera";
import { fetchCameraRecords } from "../services/cameraApi";
import {
  parseStaticVideoResponseList,
  staticVideoFilename,
  staticVideoMediaUrl,
  type StaticVideoResponse,
} from "../types/staticVideo";

type TableTab = "cameras" | "static-videos";

const readNumber = (value: FormDataEntryValue | null, fallback: number): number => {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
};

const readMetadata = (value: FormDataEntryValue | null): CameraMetadata => {
  if (typeof value !== "string" || !value.trim()) return {};
  try {
    const parsed: unknown = JSON.parse(value);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as CameraMetadata)
      : {};
  } catch {
    return {};
  }
};

const summarizeRecord = (value: unknown): string => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return "—";
  const entries = Object.entries(value as Record<string, unknown>);
  if (!entries.length) return "—";
  return entries
    .slice(0, 4)
    .map(([key, item]) => `${key}: ${typeof item === "object" ? JSON.stringify(item) : String(item)}`)
    .join(" | ");
};

const sourceTypeLabel = (value: unknown): string =>
  value === "static_video" ? "ویدیوی ثابت" : value === "rtsp" ? "RTSP" : formatNullableText(value);

export default function CamerasPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const canWrite = canManageCameras(user);
  const canDelete = canDeleteCameras(user);

  const [activeTable, setActiveTable] = useState<TableTab>("cameras");
  const [cameras, setCameras] = useState<CameraResponse[]>([]);
  const [staticVideos, setStaticVideos] = useState<StaticVideoResponse[]>([]);
  const [sections, setSections] = useState<SectionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [editingCamera, setEditingCamera] = useState<CameraResponse | null>(null);
  const [editingStaticVideo, setEditingStaticVideo] = useState<StaticVideoResponse | null>(null);
  const [previewStaticVideo, setPreviewStaticVideo] = useState<StaticVideoResponse | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const errors: string[] = [];

    try {
      const [cameraResult, staticVideoResponse, sectionResponse] = await Promise.all([
        fetchCameraRecords()
          .then((items) => ({ ok: true as const, items }))
          .catch((error: unknown) => ({ ok: false as const, error })),
        authFetch(URLs.fastapi.staticVideos),
        authFetch(buildUrl(`${URLs.fastapi.sections}/`, { skip: 0, limit: 1000 })),
      ]);

      if (cameraResult.ok) {
        setCameras(
          cameraResult.items.filter((camera) => camera.source_type !== "static_video"),
        );
      } else {
        setCameras([]);
        errors.push(cameraResult.error instanceof Error ? cameraResult.error.message : "خطا در دریافت دوربین‌ها");
      }

      if (staticVideoResponse.ok) {
        const payload: unknown = await staticVideoResponse.json();
        setStaticVideos(parseStaticVideoResponseList(payload));
      } else {
        setStaticVideos([]);
        errors.push((await readApiResponseError(staticVideoResponse, "خطا در دریافت ویدیوهای ثابت")).message);
      }

      if (sectionResponse.ok) {
        const payload: unknown = await sectionResponse.json();
        setSections(parsePaginatedResponse(payload, parseSectionResponse).items);
      } else {
        setSections([]);
        errors.push((await readApiResponseError(sectionResponse, "خطا در دریافت بخش‌ها")).message);
      }

      if (errors.length) toastError(errors.join("\n"), "خطا در همگام‌سازی");
    } catch (error) {
      setCameras([]);
      setStaticVideos([]);
      setSections([]);
      toastError(error instanceof Error ? error.message : "خطا در دریافت منابع ویدیویی", "خطا");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const checkCameraHealth = async (sourceUri: string): Promise<CameraHealthCheckResponse> => {
    const response = await authFetch(URLs.fastapi.cameraHealthCheck, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ camera_url: sourceUri }),
    });
    if (!response.ok) throw await readApiResponseError(response, "خطا در بررسی اتصال دوربین");

    const payload: unknown = await response.json();
    const health = parseCameraHealthCheckResponse(payload);
    if (!health) throw new Error("پاسخ health-check دوربین معتبر نیست");
    return health;
  };

  const createCamera = async (formData: FormData) => {
    if (!canWrite) throw new Error(adminOnlyMessage);
    
    const sourceUri = String(formData.get("source_uri") ?? "").trim();
    const sectionId = Number(formData.get("section_id") ?? 0);
    const metadata = readMetadata(formData.get("metadata_json"));
    if (Number.isInteger(sectionId) && sectionId > 0) metadata.section_id = sectionId;
    else delete metadata.section_id;

    if (!sourceUri) throw new Error("آدرس منبع دوربین الزامی است");

    const payload: CameraCreateRequest = {
      name: String(formData.get("name") ?? "").trim(),
      source_uri: sourceUri,
      frame_width: readNumber(formData.get("frame_width"), 640),
      frame_height: readNumber(formData.get("frame_height"), 640),
      source_type: "rtsp",
      metadata,
    };

    const response = await authFetch(URLs.fastapi.cameras, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw await readApiResponseError(response, "خطا در ایجاد دوربین");

    setModalOpen(false);
    setActiveTable("cameras");
    await fetchData();
    await alertSuccess("دوربین با موفقیت ایجاد شد", "ثبت موفق");
  };

  const createStaticVideo = async (formData: FormData) => {
    if (!canWrite) throw new Error(adminOnlyMessage);
    const file = formData.get("file");
    if (!(file instanceof File)) throw new Error("فایل ویدیوی ثابت انتخاب نشده است");
    const name = String(formData.get("name") ?? "").trim();
    const upload = new FormData();
    upload.set("file", file);

    const response = await authFetch(
      buildUrl(URLs.fastapi.staticVideos, { name: name || undefined }),
      { method: "POST", body: upload },
    );
    if (!response.ok) throw await readApiResponseError(response, "خطا در آپلود ویدیوی ثابت");

    setModalOpen(false);
    setActiveTable("static-videos");
    await fetchData();
    await alertSuccess("ویدیوی ثابت با موفقیت آپلود شد", "ثبت موفق");
  };

  const handleCreateSubmit = async (formData: FormData, resource: CameraModalResource) => {
    if (resource === "static-video") return createStaticVideo(formData);
    return createCamera(formData);
  };

  const updateCamera = async (formData: FormData) => {
    if (!canWrite) throw new Error(adminOnlyMessage);
    if (!editingCamera) return;

    const sectionId = Number(formData.get("section_id") ?? 0);
    const sourceMode = String(formData.get("source_uri_mode") ?? "preserve");
    const metadata = readMetadata(formData.get("metadata_json"));
    if (Number.isInteger(sectionId) && sectionId > 0) metadata.section_id = sectionId;
    else delete metadata.section_id;

    const payload: CameraUpdateRequest = {
      name: String(formData.get("name") ?? "").trim(),
      frame_width: readNumber(formData.get("frame_width"), editingCamera.frame_width),
      frame_height: readNumber(formData.get("frame_height"), editingCamera.frame_height),
      source_type: "rtsp",
      metadata,
    };
    if (sourceMode === "replace") {
      payload.source_uri = String(formData.get("source_uri") ?? "").trim() || null;
    } else if (sourceMode === "remove") {
      payload.source_uri = null;
    }

    const response = await authFetch(URLs.fastapi.cameraBySourceUri(editingCamera.source_id), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw await readApiResponseError(response, "خطا در ویرایش دوربین");

    setModalOpen(false);
    setEditingCamera(null);
    await fetchData();
    await alertSuccess("دوربین با موفقیت ویرایش شد", "ویرایش موفق");
  };

  const updateStaticVideo = async (formData: FormData) => {
    if (!canWrite) throw new Error(adminOnlyMessage);
    if (!editingStaticVideo) return;

    const name = String(formData.get("name") ?? "").trim();
    if (!name) throw new Error("نام ویدیوی ثابت الزامی است");

    const payload = new FormData();
    payload.set("name", name);
    const replacementFile = formData.get("file");
    if (replacementFile instanceof File && replacementFile.size > 0) {
      payload.set("file", replacementFile);
    }

    const response = await authFetch(
      URLs.fastapi.staticVideoBySourceUri(editingStaticVideo.source_uri),
      { method: "PATCH", body: payload },
    );
    if (!response.ok) throw await readApiResponseError(response, "خطا در ویرایش ویدیوی ثابت");

    setModalOpen(false);
    setEditingStaticVideo(null);
    await fetchData();
    await alertSuccess("ویدیوی ثابت با موفقیت ویرایش شد", "ویرایش موفق");
  };

  const handleEditSubmit = async (formData: FormData, resource: CameraModalResource) => {
    if (resource === "static-video") return updateStaticVideo(formData);
    return updateCamera(formData);
  };

  const deleteCamera = async (camera: CameraResponse) => {
    if (!canDelete) {
      toastError(adminOnlyMessage, "دسترسی محدود");
      return;
    }
    const confirmed = await confirmApp(
      `آیا از حذف دوربین «${camera.name}» اطمینان دارید؟`,
      "تأیید حذف دوربین",
    );
    if (!confirmed) return;

    const response = await authFetch(URLs.fastapi.cameraBySourceUri(camera.source_id), { method: "DELETE" });
    if (!response.ok) {
      toastError((await readApiResponseError(response, "خطا در حذف دوربین")).message, "خطا");
      return;
    }

    await fetchData();
    await alertSuccess("دوربین حذف شد", "حذف موفق");
  };

  const deleteStaticVideo = async (video: StaticVideoResponse) => {
    if (!canDelete) {
      toastError(adminOnlyMessage, "دسترسی محدود");
      return;
    }

    const confirmed = await confirmApp(
      `آیا از حذف ویدیوی ثابت «${video.name}» اطمینان دارید؟ فایل و رکورد منبع حذف می‌شوند.`,
      "تأیید حذف ویدیوی ثابت",
    );
    if (!confirmed) return;

    const response = await authFetch(URLs.fastapi.staticVideoBySourceUri(video.source_uri), {
      method: "DELETE",
    });
    if (!response.ok) {
      toastError((await readApiResponseError(response, "خطا در حذف ویدیوی ثابت")).message, "خطا");
      return;
    }

    if (previewStaticVideo?.source_uri === video.source_uri) setPreviewStaticVideo(null);
    await fetchData();
    await alertSuccess("ویدیوی ثابت حذف شد", "حذف موفق");
  };

  const sectionNameById = useMemo(
    () => new Map(sections.map((section) => [section.id, section.name])),
    [sections],
  );

  const cameraColumns = useMemo<AGGridColumn<CameraResponse>[]>(
    () => [
      { field: "id", headerName: "شناسه دوربین", minWidth: 120, flex: 1 },
      { field: "name", headerName: "نام دوربین", minWidth: 180, flex: 1 },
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
          return sectionId ? sectionNameById.get(sectionId) ?? `بخش ${sectionId}` : null;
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
        field: "metadata",
        headerName: "متادیتا",
        minWidth: 220,
        valueFormatter: (params) => summarizeRecord(params.value),
        tooltipValueGetter: (params) => JSON.stringify(params.value ?? {}, null, 2),
      },
      {
        field: "settings_overrides",
        headerName: "تنظیمات اختصاصی",
        minWidth: 220,
        valueFormatter: (params) => summarizeRecord(params.value),
        tooltipValueGetter: (params) => JSON.stringify(params.value ?? {}, null, 2),
      },
      {
        field: "effective_settings",
        headerName: "تنظیمات مؤثر",
        minWidth: 220,
        valueFormatter: (params) => summarizeRecord(params.value),
        tooltipValueGetter: (params) => JSON.stringify(params.value ?? {}, null, 2),
      },
      {
        field: "created_at_utc",
        headerName: "زمان ایجاد",
        minWidth: 165,
        valueFormatter: (params) => formatLocalDateTime(params.value),
      },
      {
        field: "updated_at_utc",
        headerName: "آخرین ویرایش",
        minWidth: 165,
        valueFormatter: (params) => formatLocalDateTime(params.value),
      },
      {
        field: "actions",
        headerName: "عملیات",
        width: 150,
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
                👁️ مشاهده
              </button>
              {canWrite && (
                <TableActionButton
                  action="edit"
                  onClick={() => {
                    setEditingCamera(camera);
                    setEditingStaticVideo(null);
                    setModalMode("edit");
                    setModalOpen(true);
                  }}
                />
              )}
              {canDelete && <TableActionButton action="delete" onClick={() => void deleteCamera(camera)} />}
            </div>
          );
        },
      },
    ],
    [canDelete, canWrite, router, sectionNameById],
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
              {canWrite && (
                <TableActionButton
                  action="edit"
                  onClick={() => {
                    setEditingCamera(null);
                    setEditingStaticVideo(video);
                    setModalMode("edit");
                    setModalOpen(true);
                  }}
                />
              )}
              {canDelete && (
                <TableActionButton action="delete" onClick={() => void deleteStaticVideo(video)} />
              )}
            </div>
          );
        },
      },
    ],
    [canDelete, canWrite, previewStaticVideo?.source_uri],
  );

  const cameraDataVersion = useMemo(
    () => cameras.map((camera) => `${camera.id}:${camera.updated_at_utc}`).join("|"),
    [cameras],
  );
  const staticVideoDataVersion = useMemo(
    () => staticVideos.map((video) => `${video.source_uri}:${video.name}`).join("|"),
    [staticVideos],
  );

  const isCameraTable = activeTable === "cameras";
  const activeCount = isCameraTable ? cameras.length : staticVideos.length;

  return (
    <Layout
      title="📷 مدیریت منابع ویدیویی"
      subtitle="مدیریت دوربین‌های RTSP و ویدیوهای ثابت"
      showHeader={true}
      showFooter={true}
    >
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
              {([
                { key: "cameras" as const, label: "دوربین‌ها", icon: "📷", count: cameras.length },
                { key: "static-videos" as const, label: "ویدیوهای ثابت", icon: "🎞️", count: staticVideos.length },
              ]).map((tab) => {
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
                {!isCameraTable && (
                  <p style={{ fontSize: "var(--app-font-size-sm)", color: "var(--text-muted)", margin: "3px 0 0" }}>
                    از ستون عملیات برای پخش، ویرایش نام یا جایگزینی فایل و حذف ویدیوی ثابت استفاده کنید.
                  </p>
                )}
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                {!canWrite && <span style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>{readOnlyRoleMessage}</span>}
                <button
                  type="button"
                  className="camera-page-add"
                  disabled={!canWrite}
                  title={canWrite ? "افزودن منبع جدید" : adminOnlyMessage}
                  onClick={() => {
                    setEditingCamera(null);
                    setEditingStaticVideo(null);
                    setModalMode("create");
                    setModalOpen(true);
                  }}
                  style={{
                    padding: "12px 24px",
                    background: "linear-gradient(135deg, #10b981, #059669)",
                    color: "white",
                    border: "none",
                    borderRadius: 12,
                    cursor: canWrite ? "pointer" : "not-allowed",
                    fontWeight: 600,
                    fontSize: "0.95rem",
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    transition: "all 0.3s ease",
                    opacity: canWrite ? 1 : 0.55,
                    fontFamily: "var(--app-font-family)",
                  }}
                >
                  <span>➕</span>
                  <span>{isCameraTable ? "افزودن دوربین" : "افزودن ویدیوی ثابت"}</span>
                </button>
              </div>
            </div>

            <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
              {isCameraTable ? (
                <AGGridTable<CameraResponse>
                  data={cameras}
                  dataVersion={cameraDataVersion}
                  columns={cameraColumns}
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
                  onRefresh={fetchData}
                  storageKey="cameras-table-page-v5"
                  autoPersistColumnState={false}
                  autoRestoreColumnState={false}
                  themeMode={isDark ? "dark" : "light"}
                  visualDensity="compact"
                  designVariant="minimal"
                />
              ) : (
                <AGGridTable<StaticVideoResponse>
                  data={staticVideos}
                  dataVersion={staticVideoDataVersion}
                  columns={staticVideoColumns}
                  title=""
                  getRowId={(row) => row.source_uri}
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
                  onRefresh={fetchData}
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

      <CameraModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingCamera(null);
          setEditingStaticVideo(null);
        }}
        onSubmit={modalMode === "create" ? handleCreateSubmit : handleEditSubmit}
        onHealthCheck={checkCameraHealth}
        mode={modalMode}
        camera={editingCamera}
        staticVideo={editingStaticVideo}
        sections={sections}
        initialResource={activeTable === "static-videos" ? "static-video" : "camera"}
      />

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
