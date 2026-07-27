"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { ICellRendererParams } from "ag-grid-community";
import Layout from "../components/layout/Layout";
import AGGridTable from "../components/ui/ag-grid-table";
import type { AGGridColumn } from "../components/ui/ag-grid-table/types";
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
import { parsePaginatedResponse, parsePolygonJson, parsePolygonPoints } from "../utils/locationApi";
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
  const [sections, setSections] = useState<SectionResponse[]>([]);
  const [cameras, setCameras] = useState<CameraResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [editingRoom, setEditingRoom] = useState<RoomResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [grantModalOpen, setGrantModalOpen] = useState(false);
  const [roomAccessModalOpen, setRoomAccessModalOpen] = useState(false);
  const [polygonRoom, setPolygonRoom] = useState<RoomResponse | null>(null);
  const [polygonSaving, setPolygonSaving] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [roomResponse, sectionResponse, cameraRows] = await Promise.all([
        authFetch(buildUrl(`${URLs.fastapi.rooms}/`, { skip: 0, limit: 1000 })),
        authFetch(buildUrl(`${URLs.fastapi.sections}/`, { skip: 0, limit: 1000 })),
        fetchCameraRecords().catch(() => [] as CameraResponse[]),
      ]);
      if (!roomResponse.ok) throw await readApiResponseError(roomResponse, "خطا در دریافت اماکن");
      if (!sectionResponse.ok) throw await readApiResponseError(sectionResponse, "خطا در دریافت بخش‌ها");
      const [roomPayload, sectionPayload] = await Promise.all([
        roomResponse.json(),
        sectionResponse.json(),
      ]);
      const sectionRows = parsePaginatedResponse(sectionPayload, parseSectionResponse).items;
      const names = new Map(sectionRows.map((section) => [section.id, section.name]));
      setSections(sectionRows);
      setCameras(cameraRows);
      const roomPage = parsePaginatedResponse(roomPayload, parseRoomResponse);
      setTotalRooms(roomPage.total);
      setRooms(
        roomPage.items.map((room) => {
          const savedPolygon = typeof window !== "undefined"
            ? window.localStorage.getItem(`room-polygon-draft:${room.id}`)
            : null;
          return {
            ...room,
            polygon_json: savedPolygon ?? room.polygon_json,
            section_name: room.section_id ? names.get(room.section_id) ?? null : null,
          };
        }),
      );
    } catch (error) {
      setRooms([]);
      setTotalRooms(0);
      setSections([]);
      setCameras([]);
      toastError(error instanceof Error ? error.message : "خطا در دریافت اماکن", "خطا");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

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
        const payload: RoomUpdateRequest = {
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
      await fetchData();
    } finally {
      setSubmitting(false);
    }
  };

  const saveRoomPolygon = async (payload: RoomPolygonSavePayload) => {
    const room = rooms.find((item) => item.id === payload.room_id);
    if (!room?.camera_id) {
      toastError("این مکان camera_id معتبر ندارد و قابل ذخیره نیست.", "خطا");
      return;
    }

    setPolygonSaving(true);
    try {
      const updatePayload: RoomUpdateRequest = {
        room_name: room.name,
        camera_id: room.camera_id,
        description: room.description,
        polygon_points: payload.polygon_points,
      };
      const response = await authFetch(URLs.fastapi.roomById(payload.room_id), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatePayload),
      });
      if (!response.ok) {
        throw await readApiResponseError(response, "خطا در ذخیره مختصات چندضلعی");
      }
      const polygonJson = JSON.stringify(payload.polygon_points);
      setRooms((current) => current.map((item) =>
        item.id === payload.room_id
          ? { ...item, polygon_json: polygonJson, updated_at_utc: payload.updated_at }
          : item,
      ));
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
    await fetchData();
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

  const tableDataVersion = useMemo(
    () => rooms.map((room) => `${room.id}:${room.updated_at_utc}`).join("|"),
    [rooms],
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
            key={`rooms-grid-${tableDataVersion || "empty"}`}
            data={rooms}
            dataVersion={tableDataVersion}
            columns={columns}
            title=""
            loading={loading}
            lang="fa"
            showGridWhenEmpty={true}
            minGridHeight={420}
            withPagination={true}
            pageSize={50}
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
            onRefresh={fetchData}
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
        onAccessChange={fetchData}
      />
      <RoomAccessManagerModal
        isOpen={roomAccessModalOpen}
        onClose={() => setRoomAccessModalOpen(false)}
        onAccessChange={fetchData}
      />
    </Layout>
  );
}
