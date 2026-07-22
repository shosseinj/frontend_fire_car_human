"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { ICellRendererParams } from "ag-grid-community";
import Layout from "../components/layout/Layout";
import AGGridTable from "../components/ui/ag-grid-table";
import type { AGGridColumn } from "../components/ui/ag-grid-table/types";
import { TableActionButton } from "../components/ui/TableActionButton";
import CameraModal from "../components/modals/CameraModal";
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
import { isSectionResponse, type SectionResponse } from "../types/location";
import {
  getCameraSectionId,
  isCameraTask,
  parseCameraResponseList,
  type CameraCreateRequest,
  type CameraResponse,
  type CameraTask,
  type CameraUpdateRequest,
} from "../types/camera";

const TASK_LABELS: Record<CameraTask, string> = {
  face_recognition: "تشخیص چهره",
  plate_recognition: "تشخیص پلاک",
  fire_smoke: "حریق و دود",
};

const parseTasks = (value: FormDataEntryValue | null): CameraTask[] => {
  if (typeof value !== "string") return [];
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (task): task is CameraTask =>
        task === "face_recognition" ||
        task === "plate_recognition" ||
        task === "fire_smoke",
    );
  } catch {
    return [];
  }
};

const readNumber = (value: FormDataEntryValue | null, fallback: number): number => {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
};

const readCameraTasks = (value: unknown): CameraTask[] =>
  Array.isArray(value) ? value.filter(isCameraTask) : [];

export default function CamerasPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const canWrite = canManageCameras(user);
  const canDelete = canDeleteCameras(user);

  const [cameras, setCameras] = useState<CameraResponse[]>([]);
  const [sections, setSections] = useState<SectionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [editingCamera, setEditingCamera] = useState<CameraResponse | null>(null);
  const [statusCameraId, setStatusCameraId] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [cameraResponse, sectionResponse] = await Promise.all([
        authFetch(URLs.fastapi.cameras),
        authFetch(buildUrl(`${URLs.fastapi.sections}/`, { offset: 0, limit: 1000 })),
      ]);
      if (!cameraResponse.ok) throw await readApiResponseError(cameraResponse, "خطا در دریافت دوربین‌ها");
      if (!sectionResponse.ok) throw await readApiResponseError(sectionResponse, "خطا در دریافت بخش‌ها");

      const [cameraPayload, sectionPayload] = await Promise.all([
        cameraResponse.json(),
        sectionResponse.json(),
      ]);
      setCameras(parseCameraResponseList(cameraPayload));
      setSections(parsePaginatedResponse(sectionPayload, isSectionResponse).items);
    } catch (error) {
      setCameras([]);
      setSections([]);
      toastError(error instanceof Error ? error.message : "خطا در دریافت دوربین‌ها", "خطا");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const assignCamera = async (cameraId: string, sectionId: number) => {
    const response = await authFetch(URLs.fastapi.assignCameraToSection(sectionId, cameraId), {
      method: "POST",
    });
    if (!response.ok) throw await readApiResponseError(response, "خطا در تخصیص دوربین به بخش");
  };

  const createCamera = async (formData: FormData) => {
    if (!canWrite) throw new Error(adminOnlyMessage);
    const cameraId = String(formData.get("camera_id") ?? "").trim();
    const sourceUri = String(formData.get("source_uri") ?? "").trim();
    const sectionId = Number(formData.get("section_id") ?? 0);
    const payload: CameraCreateRequest = {
      camera_id: cameraId,
      name: String(formData.get("name") ?? "").trim(),
      enabled: formData.get("enabled") === "true",
      tasks: parseTasks(formData.get("tasks")),
      source_uri: sourceUri || null,
      frame_width: readNumber(formData.get("frame_width"), 640),
      frame_height: readNumber(formData.get("frame_height"), 640),
      metadata: {},
    };

    const response = await authFetch(URLs.fastapi.cameras, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw await readApiResponseError(response, "خطا در ایجاد دوربین");

    let assignmentError: Error | null = null;
    if (Number.isInteger(sectionId) && sectionId > 0) {
      try {
        await assignCamera(cameraId, sectionId);
      } catch (error) {
        assignmentError = error instanceof Error ? error : new Error("خطا در تخصیص بخش");
      }
    }

    setModalOpen(false);
    await fetchData();
    if (assignmentError) {
      toastError(
        `دوربین ایجاد شد، اما تخصیص آن به بخش انجام نشد: ${assignmentError.message}`,
        "ایجاد ناقص",
      );
      return;
    }
    await alertSuccess("دوربین با موفقیت ایجاد شد", "ثبت موفق");
  };

  const updateCamera = async (formData: FormData) => {
    if (!canWrite) throw new Error(adminOnlyMessage);
    if (!editingCamera) return;
    const sectionId = Number(formData.get("section_id") ?? 0);
    const sourceMode = String(formData.get("source_uri_mode") ?? "preserve");
    const payload: CameraUpdateRequest = {
      name: String(formData.get("name") ?? "").trim(),
      enabled: formData.get("enabled") === "true",
      tasks: parseTasks(formData.get("tasks")),
      frame_width: readNumber(formData.get("frame_width"), editingCamera.frame_width),
      frame_height: readNumber(formData.get("frame_height"), editingCamera.frame_height),
    };
    if (sourceMode === "replace") {
      payload.source_uri = String(formData.get("source_uri") ?? "").trim() || null;
    } else if (sourceMode === "remove") {
      payload.source_uri = null;
    }

    const currentSectionId = getCameraSectionId(editingCamera);
    if (currentSectionId && (!Number.isInteger(sectionId) || sectionId <= 0)) {
      const nextMetadata = { ...editingCamera.metadata };
      delete nextMetadata.section_id;
      payload.metadata = nextMetadata;
    }

    const response = await authFetch(URLs.fastapi.cameraById(editingCamera.camera_id), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw await readApiResponseError(response, "خطا در ویرایش دوربین");

    let assignmentError: Error | null = null;
    if (Number.isInteger(sectionId) && sectionId > 0 && sectionId !== currentSectionId) {
      try {
        await assignCamera(editingCamera.camera_id, sectionId);
      } catch (error) {
        assignmentError = error instanceof Error ? error : new Error("خطا در تخصیص بخش");
      }
    }

    setModalOpen(false);
    setEditingCamera(null);
    await fetchData();
    if (assignmentError) {
      toastError(
        `اطلاعات دوربین ویرایش شد، اما تغییر بخش انجام نشد: ${assignmentError.message}`,
        "ویرایش ناقص",
      );
      return;
    }
    await alertSuccess("دوربین با موفقیت ویرایش شد", "ویرایش موفق");
  };

  const toggleCamera = async (camera: CameraResponse) => {
    if (!canWrite || statusCameraId) return;
    setStatusCameraId(camera.camera_id);
    try {
      const response = await authFetch(
        camera.enabled
          ? URLs.fastapi.disableCamera(camera.camera_id)
          : URLs.fastapi.enableCamera(camera.camera_id),
        { method: "POST" },
      );
      if (!response.ok) throw await readApiResponseError(response, "خطا در تغییر وضعیت دوربین");
      await fetchData();
      await alertSuccess(
        `دوربین «${camera.name}» ${camera.enabled ? "غیرفعال" : "فعال"} شد`,
        "تغییر وضعیت",
      );
    } catch (error) {
      toastError(error instanceof Error ? error.message : "خطا در تغییر وضعیت", "خطا");
    } finally {
      setStatusCameraId(null);
    }
  };

  const deleteCamera = async (camera: CameraResponse) => {
    if (!canDelete) {
      toastError(adminOnlyMessage, "دسترسی محدود");
      return;
    }
    const confirmed = await confirmApp(`آیا از حذف دوربین «${camera.name}» اطمینان دارید؟`, "تأیید حذف دوربین");
    if (!confirmed) return;
    const response = await authFetch(URLs.fastapi.cameraById(camera.camera_id), { method: "DELETE" });
    if (!response.ok) {
      toastError((await readApiResponseError(response, "خطا در حذف دوربین")).message, "خطا");
      return;
    }
    // 204 No Content: deliberately do not parse a response body.
    await fetchData();
    await alertSuccess("دوربین حذف شد", "حذف موفق");
  };

  const sectionNameById = useMemo(
    () => new Map(sections.map((section) => [section.id, section.name])),
    [sections],
  );

  const columns = useMemo<AGGridColumn<CameraResponse>[]>(
    () => [
      { field: "camera_id", headerName: "شناسه دوربین", minWidth: 170, flex: 1 },
      { field: "name", headerName: "نام دوربین", minWidth: 180, flex: 1 },
      {
        field: "section",
        headerName: "بخش",
        minWidth: 160,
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
        field: "enabled",
        headerName: "وضعیت",
        width: 110,
        fieldType: "boolean",
        valueFormatter: (params) => (params.value ? "فعال" : "غیرفعال"),
      },
      {
        field: "tasks",
        headerName: "وظایف",
        minWidth: 220,
        valueFormatter: (params) => {
          const tasks = readCameraTasks(params.value);
          return tasks.length > 0 ? tasks.map((task) => TASK_LABELS[task]).join("، ") : "فقط پخش";
        },
      },
      {
        field: "resolution",
        headerName: "ابعاد فریم",
        width: 130,
        valueGetter: (params) => `${params.data?.frame_width ?? "—"} × ${params.data?.frame_height ?? "—"}`,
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
        width: 250,
        pinned: "left",
        sortable: false,
        filter: false,
        cellRenderer: (params: ICellRendererParams<CameraResponse>) => {
          const camera = params.data;
          if (!camera) return null;
          if (!canWrite && !canDelete) {
            return (
              <button
                type="button"
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  router.push(`/cameras/${encodeURIComponent(camera.camera_id)}`);
                }}
                style={{
                  background: "rgba(14, 165, 233, 0.14)",
                  border: "1px solid rgba(14, 165, 233, 0.24)",
                  borderRadius: "6px",
                  padding: "4px 10px",
                  color: "#0ea5e9",
                  cursor: "pointer",
                  fontFamily: "var(--app-font-family)",
                  fontSize: "12px",
                  fontWeight: 600,
                }}
              >
                👁️ مشاهده
              </button>
            );
          }
          return (
            <div
              style={{
                display: "flex",
                gap: "6px",
                alignItems: "center",
                justifyContent: "center",
                height: "100%",
              }}
            >
              <button
                type="button"
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  router.push(`/cameras/${encodeURIComponent(camera.camera_id)}`);
                }}
                style={{
                  background: "rgba(14, 165, 233, 0.14)",
                  border: "1px solid rgba(14, 165, 233, 0.24)",
                  borderRadius: "6px",
                  padding: "4px 10px",
                  color: "#0ea5e9",
                  cursor: "pointer",
                  fontFamily: "var(--app-font-family)",
                  fontSize: "12px",
                  fontWeight: 600,
                  transition: "all 0.2s ease",
                }}
              >
                👁️ مشاهده
              </button>
              {canWrite && (
                <button
                  type="button"
                  disabled={statusCameraId !== null}
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    void toggleCamera(camera);
                  }}
                  style={{
                    background: camera.enabled ? "rgba(239, 68, 68, 0.15)" : "rgba(34, 197, 94, 0.15)",
                    border: "none",
                    borderRadius: "6px",
                    padding: "4px 10px",
                    color: camera.enabled ? "#ef4444" : "#22c55e",
                    cursor: statusCameraId === null ? "pointer" : "wait",
                    fontFamily: "var(--app-font-family)",
                    fontSize: "12px",
                    fontWeight: 500,
                    transition: "all 0.2s ease",
                    opacity: statusCameraId !== null && statusCameraId !== camera.camera_id ? 0.55 : 1,
                  }}
                >
                  {statusCameraId === camera.camera_id ? "⏳ ..." : camera.enabled ? "🔴 غیرفعال" : "🟢 فعال"}
                </button>
              )}
              {canWrite && (
                <TableActionButton
                  action="edit"
                  onClick={() => {
                    setEditingCamera(camera);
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
    [canDelete, canWrite, router, sectionNameById, statusCameraId],
  );

  const tableDataVersion = useMemo(
    () => cameras.map((camera) => `${camera.camera_id}:${camera.updated_at_utc}`).join("|"),
    [cameras],
  );

  return (
    <Layout
      title="📷 مدیریت دوربین‌ها"
      subtitle="مدیریت و تنظیمات دوربین‌های نظارتی"
      showHeader={true}
      showFooter={true}
    >
      <style>{`
        .hover-effect:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
        }
      `}</style>

      <div
        dir="rtl"
        style={{
          width: "100%",
          flex: 1,
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
          gap: "6px",
          height: "100%",
        }}
      >
        <div
          style={{
            background: isDark ? "rgba(16, 18, 27, 0.7)" : "rgba(255, 255, 255, 0.95)",
            backdropFilter: "blur(12px)",
            border: isDark
              ? "1px solid rgba(255, 255, 255, 0.1)"
              : "1px solid rgba(0, 0, 0, 0.1)",
            boxShadow: isDark
              ? "0 8px 32px rgba(0, 0, 0, 0.3)"
              : "0 8px 32px rgba(0, 0, 0, 0.08)",
            borderRadius: "16px",
            flex: 1,
            minHeight: 0,
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div style={{ padding: "10px 12px", flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "8px",
                flexWrap: "wrap",
                gap: "12px",
                flexShrink: 0,
              }}
            >
              <div>
                <h2
                  style={{
                    fontSize: "1.3rem",
                    fontWeight: 700,
                    color: "var(--accent)",
                    margin: 0,
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <span>📹</span>
                  <span>لیست دوربین‌ها</span>
                </h2>
                <p style={{ fontSize: "0.85rem", color: isDark ? "#94a3b8" : "#64748b", marginTop: "4px" }}>
                  مجموعاً {cameras.length.toLocaleString("fa-IR")} دوربین در سیستم ثبت شده است
                </p>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                {!canWrite && (
                  <span style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>
                    {readOnlyRoleMessage}
                  </span>
                )}
                <button
                  type="button"
                  className="hover-effect"
                  disabled={!canWrite}
                  title={canWrite ? "افزودن دوربین جدید" : adminOnlyMessage}
                  onClick={() => {
                    setEditingCamera(null);
                    setModalMode("create");
                    setModalOpen(true);
                  }}
                  style={{
                    padding: "12px 24px",
                    background: "linear-gradient(135deg, #10b981, #059669)",
                    color: "white",
                    border: "none",
                    borderRadius: "12px",
                    cursor: canWrite ? "pointer" : "not-allowed",
                    fontWeight: 600,
                    fontSize: "0.95rem",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    transition: "all 0.3s ease",
                    opacity: canWrite ? 1 : 0.55,
                    fontFamily: "var(--app-font-family)",
                  }}
                >
                  <span>➕</span>
                  <span>افزودن دوربین جدید</span>
                </button>
              </div>
            </div>

            <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
              <AGGridTable<CameraResponse>
                key={`cameras-grid-${tableDataVersion || "empty"}`}
                data={cameras}
                dataVersion={tableDataVersion}
                columns={columns}
                title=""
                getRowId={(row) => row.camera_id}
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
                storageKey="cameras-table-page-v4"
                autoPersistColumnState={false}
                autoRestoreColumnState={false}
                themeMode={isDark ? "dark" : "light"}
                visualDensity="compact"
                designVariant="minimal"
              />
            </div>
          </div>
        </div>
      </div>

      <CameraModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingCamera(null);
        }}
        onSubmit={modalMode === "create" ? createCamera : updateCamera}
        mode={modalMode}
        camera={editingCamera}
        sections={sections}
      />
    </Layout>
  );

}
