"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { ICellRendererParams } from "ag-grid-community";
import Layout from "../components/layout/Layout";
import AGGridTable from "../components/ui/ag-grid-table";
import type { AGGridColumn } from "../components/ui/ag-grid-table/types";
import type { AGGridServerSideFetch } from "../components/ui/ag-grid-table/serverSideData";
import { TableActionButton, TableActionGroup } from "../components/ui/TableActionButton";
import CreateAreaRoomModal, { type RoomFormData } from "../components/modals/CreateAreaRoomModal";
import GrantMultipleAccessModal from "../components/modals/GrantMultipleAccessModal";
import RoomAccessManagerModal from "../components/modals/RoomAccessManagerModal";
import RoomPolygonModal, { type RoomPolygonSavePayload } from "../components/modals/RoomPolygonModal";
import { URLs, buildUrl } from "../config/urls";
import { authFetch, useAuth } from "../providers/AuthProvider";
import { useTheme } from "../providers/ThemeProvider";
import { readApiResponseError } from "../utils/apiError";
import { alertSuccess, confirmApp, toastError } from "../utils/alerts";
import { formatLocalDateTime, formatNullableText } from "../utils/locationGrid";
import { parsePaginatedHttpResponse, parsePaginatedResponse, parsePolygonJson, parsePolygonPoints } from "../utils/locationApi";
import { fetchCameraRecords } from "../services/cameraApi";
import type { CameraResponse } from "../types/camera";
import {
  adminOnlyMessage,
  canDeleteRooms,
  canManageRoomAccess,
  canManageRooms,
  readOnlyRoleMessage,
} from "../utils/permissions";
import {
  type RoomCreateRequest,
  type RoomPutRequest,
  type RoomResponse,
  type RoomUpdateRequest,
  type SectionResponse,
  parseRoomResponse,
  parseSectionResponse,
} from "../types/location";

type RoomRow = RoomResponse & { section_name: string | null };

export default function RoomsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const canWrite = canManageRooms(user);
  const canDelete = canDeleteRooms(user);
  const canAccess = canManageRoomAccess(user);

  const [rooms, setRooms] = useState<RoomRow[]>([]);
  const [totalRooms, setTotalRooms] = useState(0);
  const [serverSideRefreshKey, setServerSideRefreshKey] = useState(0);
  const [sections, setSections] = useState<SectionResponse[]>([]);
  const [cameras, setCameras] = useState<CameraResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [editingRoom, setEditingRoom] = useState<RoomResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [grantModalOpen, setGrantModalOpen] = useState(false);
  const [roomAccessModalOpen, setRoomAccessModalOpen] = useState(false);
  const [polygonRoom, setPolygonRoom] = useState<RoomResponse | null>(null);
  const [polygonSaving, setPolygonSaving] = useState(false);

  const loadOptions = useCallback(async (signal?: AbortSignal) => {
    try {
      const [sectionResponse, cameraRows] = await Promise.all([
        authFetch(buildUrl(`${URLs.fastapi.sections}/`, { skip: 0, limit: 1000 }), { signal }),
        fetchCameraRecords({ signal }).catch(() => [] as CameraResponse[]),
      ]);
      if (!sectionResponse.ok) throw await readApiResponseError(sectionResponse, "خطا در دریافت بخش‌ها");
      setSections(parsePaginatedResponse(await sectionResponse.json(), parseSectionResponse).items);
      setCameras(cameraRows);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      toastError(error instanceof Error ? error.message : "خطا در دریافت اطلاعات کمکی اماکن", "خطا");
    }
  }, []);

  const fetchData = useCallback<AGGridServerSideFetch<RoomRow>>(async (request) => {
    const isDerivedRequest = request.purpose === "derived-cache";
    if (!isDerivedRequest) setLoading(true);
    try {
      const response = await authFetch(
        buildUrl(`${URLs.fastapi.rooms}/`, {
          search: request.quickFilter || undefined,
          skip: request.skip,
          limit: request.limit,
        }),
        { signal: request.signal },
      );
      if (!response.ok) throw await readApiResponseError(response, "خطا در دریافت اماکن");
      const page = parsePaginatedHttpResponse(response, await response.json(), parseRoomResponse);
      const names = new Map(sections.map((section) => [section.id, section.name]));
      const rows = page.items.map((room) => ({
        ...room,
        section_name: room.section_id ? names.get(room.section_id) ?? null : null,
      }));
      if (!isDerivedRequest) {
        setRooms(rows);
        setTotalRooms(page.total);
      }
      return { rows, totalRows: page.total, meta: { totalRowsExact: page.totalKnown } };
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") throw error;
      if (!isDerivedRequest) {
        setRooms([]);
        setTotalRooms(0);
        toastError(error instanceof Error ? error.message : "خطا در دریافت اماکن", "خطا");
      }
      throw error;
    } finally {
      if (!isDerivedRequest && !request.signal?.aborted) setLoading(false);
    }
  }, [sections]);

  const refreshData = useCallback(async () => {
    setServerSideRefreshKey((current) => current + 1);
    await loadOptions();
  }, [loadOptions]);

  useEffect(() => {
    const controller = new AbortController();
    void loadOptions(controller.signal);
    return () => controller.abort();
  }, [loadOptions]);

  const submitRoom = async (formData: RoomFormData) => {
    if (!canWrite) throw new Error(adminOnlyMessage);
    if (modalMode === "create" && !formData.camera_id) {
      throw new Error("انتخاب دوربین برای ثبت اماکن الزامی است.");
    }
    setSubmitting(true);
    try {
      if (modalMode === "create") {
        const cameraId = formData.camera_id;
        if (!cameraId) {
          throw new Error("انتخاب دوربین برای ثبت اماکن الزامی است.");
        }
        const payload: RoomCreateRequest = {
          room_name: formData.name,
          camera_id: cameraId,
          description: formData.description,
          polygon_points: parsePolygonPoints(formData.polygon_json),
        };
        const response = await authFetch(`${URLs.fastapi.rooms}/`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!response.ok) throw await readApiResponseError(response, "خطا در ایجاد اماکن");
        await alertSuccess("اماکن با موفقیت ایجاد شد", "ثبت موفق");
      } else if (editingRoom) {
        // Room update intentionally contains only fields exposed by edit mode.
        // Camera and polygon are managed outside this form and must not leak
        // from the existing room object into the update request.
        const payload: RoomPutRequest = {
          room_name: formData.name,
          description: formData.description,
        };
        const response = await authFetch(URLs.fastapi.roomById(editingRoom.id), {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!response.ok) throw await readApiResponseError(response, "خطا در ویرایش اماکن");
        await alertSuccess("اماکن با موفقیت ویرایش شد", "ویرایش موفق");
      }
      setModalOpen(false);
      setEditingRoom(null);
      await refreshData();
    } finally {
      setSubmitting(false);
    }
  };

  const saveRoomPolygon = async (payload: RoomPolygonSavePayload) => {
    setPolygonSaving(true);
    try {
      const updatePayload: RoomUpdateRequest = {
        polygon_points: payload.polygon_points,
      };
      const response = await authFetch(URLs.fastapi.roomById(payload.room_id), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatePayload),
      });
      if (!response.ok) {
        throw await readApiResponseError(response, "خطا در ذخیره مختصات چندضلعی");
      }

      const updatedRoom = parseRoomResponse(await response.json());
      if (!updatedRoom) {
        throw new Error("پاسخ ذخیره چندضلعی از سرور معتبر نیست.");
      }
      await refreshData();
      setPolygonRoom(null);
      await alertSuccess("مختصات چندضلعی با موفقیت ذخیره شد", "ذخیره موفق");
    } catch (error) {
      toastError(error instanceof Error ? error.message : "خطا در ذخیره چندضلعی", "خطا");
    } finally {
      setPolygonSaving(false);
    }
  };

  const deleteRoom = async (room: RoomResponse) => {
    if (!canDelete) {
      toastError(adminOnlyMessage, "دسترسی محدود");
      return;
    }
    const confirmed = await confirmApp(`آیا از حذف اماکن «${room.name}» اطمینان دارید؟`, "تأیید حذف");
    if (!confirmed) return;
    const response = await authFetch(URLs.fastapi.roomById(room.id), { method: "DELETE" });
    if (!response.ok) {
      toastError((await readApiResponseError(response, "خطا در حذف اماکن")).message, "خطا");
      return;
    }
    await refreshData();
    await alertSuccess("اماکن حذف شد", "حذف موفق");
  };

  const columns = useMemo<AGGridColumn<RoomRow>[]>(
    () => [
      { field: "id", headerName: "شناسه", width: 90, fieldType: "number" },
      { field: "name", headerName: "نام اماکن", minWidth: 190, flex: 1 },
      {
        field: "section_name",
        headerName: "بخش",
        minWidth: 170,
        valueFormatter: (params) => formatNullableText(params.value),
      },
      {
        field: "description",
        headerName: "توضیحات",
        minWidth: 220,
        flex: 1,
        valueFormatter: (params) => formatNullableText(params.value),
      },
      {
        field: "polygon_json",
        headerName: "چندضلعی",
        minWidth: 140,
        valueFormatter: (params) => {
          const count = parsePolygonJson(typeof params.value === "string" ? params.value : null).length;
          return count > 0 ? `${count.toLocaleString("fa-IR")} نقطه` : "—";
        },
        tooltipValueGetter: (params) => (typeof params.value === "string" ? params.value : "مختصاتی ثبت نشده است"),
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
        width: 190,
        pinned: "left",
        sortable: false,
        filter: false,
        cellRenderer: (params: ICellRendererParams<RoomRow>) => {
          const room = params.data;
          if (!room) return null;
          return (
            <TableActionGroup>
              <button
                type="button"
                title="نمایش و ویرایش چندضلعی روی دوربین"
                aria-label="ویرایش چندضلعی"
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  setPolygonRoom(room);
                }}
                style={{
                  width: 30,
                  height: 30,
                  display: "grid",
                  placeItems: "center",
                  borderRadius: 7,
                  border: "1px solid rgba(74,108,247,.35)",
                  background: "rgba(74,108,247,.12)",
                  color: "var(--accent)",
                  cursor: "pointer",
                }}
              >
                ◇
              </button>
              <TableActionButton
                action="edit"
                disabled={!canWrite}
                onClick={() => {
                  setEditingRoom(room);
                  setModalMode("edit");
                  setModalOpen(true);
                }}
              />
              <TableActionButton
                action="delete"
                disabled={!canDelete}
                onClick={() => void deleteRoom(room)}
              />
            </TableActionGroup>
          );
        },
      },
    ],
    [canDelete, canWrite],
  );



  return (
    <Layout
      title="🏢 مدیریت اماکن"
      subtitle="ایجاد، ویرایش و مدیریت اماکن و دسترسی‌ها"
      showHeader={true}
      showFooter={true}
    >
      <style>{`
        .rooms-page-hover:hover {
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
          padding: "8px",
        }}
      >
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
              <span>📋</span>
              <span>لیست اماکن</span>
              <span style={{ fontSize: "0.9rem", color: "#94a3b8" }}>
                (مجموعاً {totalRooms.toLocaleString("fa-IR")} مورد)
              </span>
            </h2>
          </div>

          <div
            style={{
              display: "flex",
              gap: "10px",
              flexWrap: "wrap",
              alignItems: "center",
            }}
          >
            {!canWrite && (
              <span style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>
                {readOnlyRoleMessage}
              </span>
            )}

            <button
              type="button"
              className="rooms-page-hover"
              onClick={() => {
                if (!canWrite) {
                  toastError(adminOnlyMessage, "دسترسی محدود");
                  return;
                }
                router.push("/areas");
              }}
              disabled={!canWrite}
              title={canWrite ? "تعریف ناحیه جدید" : adminOnlyMessage}
              style={{
                padding: "10px 20px",
                background: "var(--accent-gradient)",
                color: "white",
                border: "none",
                borderRadius: "8px",
                cursor: canWrite ? "pointer" : "not-allowed",
                fontWeight: 600,
                fontSize: "0.9rem",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                transition: "all 0.3s ease",
                opacity: canWrite ? 1 : 0.55,
                fontFamily: "var(--app-font-family)",
              }}
            >
              🗺️ تعریف ناحیه جدید
            </button>

            <button
              type="button"
              className="rooms-page-hover"
              onClick={() => {
                if (!canAccess) {
                  toastError(adminOnlyMessage, "دسترسی محدود");
                  return;
                }
                setGrantModalOpen(true);
              }}
              disabled={!canAccess}
              title={canAccess ? "مدیریت دسترسی کارکنان" : adminOnlyMessage}
              style={{
                padding: "10px 20px",
                background: "linear-gradient(135deg, #22c55e, #16a34a)",
                color: "white",
                border: "none",
                borderRadius: "8px",
                cursor: canAccess ? "pointer" : "not-allowed",
                fontWeight: 600,
                fontSize: "0.9rem",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                transition: "all 0.3s ease",
                opacity: canAccess ? 1 : 0.55,
                fontFamily: "var(--app-font-family)",
              }}
            >
              🎯 مدیریت دسترسی کارکنان
            </button>

            <button
              type="button"
              className="rooms-page-hover"
              onClick={() => {
                if (!canAccess) {
                  toastError(adminOnlyMessage, "دسترسی محدود");
                  return;
                }
                setRoomAccessModalOpen(true);
              }}
              disabled={!canAccess}
              title={canAccess ? "مدیریت دسترسی اماکن" : adminOnlyMessage}
              style={{
                padding: "10px 20px",
                background: "var(--accent-gradient)",
                color: "white",
                border: "none",
                borderRadius: "8px",
                cursor: canAccess ? "pointer" : "not-allowed",
                fontWeight: 600,
                fontSize: "0.9rem",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                transition: "all 0.3s ease",
                opacity: canAccess ? 1 : 0.55,
                fontFamily: "var(--app-font-family)",
              }}
            >
              🏢 مدیریت دسترسی اماکن
            </button>
          </div>
        </div>

        <div
          style={{
            background: isDark
              ? "rgba(16, 18, 27, 0.7)"
              : "rgba(255, 255, 255, 0.9)",
            backdropFilter: "blur(12px)",
            border: isDark
              ? "1px solid rgba(255, 255, 255, 0.1)"
              : "1px solid rgba(0, 0, 0, 0.1)",
            boxShadow: isDark
              ? "0 8px 32px rgba(0, 0, 0, 0.3)"
              : "0 8px 32px rgba(0, 0, 0, 0.1)",
            borderRadius: "16px",
            padding: "8px",
            flex: 1,
            minHeight: 0,
            display: "flex",
            flexDirection: "column",
          }}
        >
          <AGGridTable<RoomRow>
            data={rooms}
            columns={columns}
            title=""
            loading={loading}
            lang="fa"
            showGridWhenEmpty={true}
            minGridHeight={420}
            withPagination={true}
            pageSize={50}
            rowModelType="serverSide"
            serverSideFetch={fetchData}
            serverSideOptions={{ pageSize: 50, maxPageSize: 1000 }}
            serverSideRefreshKey={serverSideRefreshKey}
            estimatedRowCount={totalRooms}
            cacheBlockSize={50}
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
            className="w-full flex-1 min-h-0"
            onRefresh={refreshData}
            storageKey="rooms-table-page-v4"
            autoPersistColumnState={false}
            autoRestoreColumnState={false}
            themeMode={isDark ? "dark" : "light"}
            visualDensity="compact"
            designVariant="minimal"
            getRowId={(row) => row.id}
          />
        </div>
      </div>

      <RoomPolygonModal
        room={polygonRoom}
        cameras={cameras}
        saving={polygonSaving}
        onClose={() => setPolygonRoom(null)}
        onSave={saveRoomPolygon}
      />

      <CreateAreaRoomModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingRoom(null);
        }}
        onSubmit={submitRoom}
        mode={modalMode}
        initialData={editingRoom}
        sections={sections}
        cameras={cameras.map((camera) => ({
          id: camera.id,
          name: camera.name,
          section_id: camera.section_id,
          source_type: camera.source_type,
        }))}
        isSubmitting={submitting}
      />

      <GrantMultipleAccessModal
        isOpen={grantModalOpen}
        onClose={() => setGrantModalOpen(false)}
        onAccessChange={refreshData}
      />
      <RoomAccessManagerModal
        isOpen={roomAccessModalOpen}
        onClose={() => setRoomAccessModalOpen(false)}
        onAccessChange={refreshData}
      />
    </Layout>
  );
}
