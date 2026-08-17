"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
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
import { alertSuccess, confirmApp, toastError } from "../utils/alerts";
import { formatLocalDateTime, formatNullableText, maskCameraUrl } from "../utils/locationGrid";
import { nullableTrimmed, parsePaginatedHttpResponse, parsePaginatedResponse } from "../utils/locationApi";
import { adminOnlyMessage, canCreateSections, canDeleteSections, canEditSections, canReadBuildings, canReadCameras, canReadSections, readOnlyRoleMessage } from "../utils/permissions";
import { type BuildingResponse, type SectionCreateRequest, type SectionResponse, type SectionUpdateRequest, parseBuildingResponse, parseSectionResponse } from "../types/location";
import { parseCameraResponseList, type CameraResponse } from "../types/camera";

const SectionModal = dynamic(() => import("../components/modals/SectionModal"), { ssr: false });

type SectionRow = SectionResponse & {
  building_name: string | null;
};

function SectionsPageContent() {
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const canCreate = canCreateSections(user);
  const canRead = canReadSections(user);
  const canEdit = canEditSections(user);
  const canDelete = canDeleteSections(user);
  const canLoadBuildings = canReadBuildings(user);
  const canReadCameraDetails = canReadCameras(user);

  const initialBuildingId = Number(searchParams.get("building_id"));
  const [sections, setSections] = useState<SectionRow[]>([]);
  const [totalSections, setTotalSections] = useState(0);
  const [serverSideRefreshKey, setServerSideRefreshKey] = useState(0);
  const [buildings, setBuildings] = useState<BuildingResponse[]>([]);
  const buildingsRef = useRef<BuildingResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const buildingFilter = Number.isInteger(initialBuildingId) && initialBuildingId > 0 ? initialBuildingId : 0;
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [editingSection, setEditingSection] = useState<SectionResponse | null>(null);

  const fetchBuildings = useCallback(async (): Promise<BuildingResponse[]> => {
    if (!canLoadBuildings) {
      buildingsRef.current = [];
      setBuildings([]);
      return [];
    }
    const response = await authFetch(buildUrl(`${URLs.fastapi.buildings}/`, { skip: 0, limit: 1000 }));
    if (!response.ok) throw await readApiResponseError(response, "خطا در دریافت ساختمان‌ها");
    const payload: unknown = await response.json();
    const items = parsePaginatedResponse(payload, parseBuildingResponse).items;
    buildingsRef.current = items;
    setBuildings(items);
    return items;
  }, [canLoadBuildings]);

  const fetchSections = useCallback<AGGridServerSideFetch<SectionRow>>(async (request) => {
    const isDerivedRequest = request.purpose === "derived-cache";
    if (!canRead) {
      if (!isDerivedRequest) {
        setSections([]);
        setTotalSections(0);
        setLoading(false);
      }
      return { rows: [], totalRows: 0, meta: { totalRowsExact: true } };
    }
    if (!isDerivedRequest) setLoading(true);
    try {
      const response = await authFetch(
        buildUrl(`${URLs.fastapi.sections}/`, {
          search: request.quickFilter || undefined,
          skip: request.skip,
          limit: request.limit,
          building_id: buildingFilter || undefined,
        }),
        { signal: request.signal },
      );
      if (!response.ok) throw await readApiResponseError(response, "خطا در دریافت بخش‌ها");
      const page = parsePaginatedHttpResponse(response, await response.json(), parseSectionResponse);
      const buildingNames = new Map(buildingsRef.current.map((building) => [building.id, building.name]));
      const rows = page.items.map((section) => ({
        ...section,
        building_name: section.building_id ? (buildingNames.get(section.building_id) ?? null) : null,
      }));
      if (!isDerivedRequest) {
        setSections(rows);
        setTotalSections(page.total);
      }
      return { rows, totalRows: page.total, meta: { totalRowsExact: page.totalKnown } };
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") throw error;
      if (!isDerivedRequest) {
        setSections([]);
        setTotalSections(0);
        toastError(error instanceof Error ? error.message : "خطا در دریافت بخش‌ها", "خطا");
      }
      throw error;
    } finally {
      if (!isDerivedRequest && !request.signal?.aborted) setLoading(false);
    }
  }, [buildingFilter, canRead]);

  const refreshSections = useCallback(async () => {
    setServerSideRefreshKey((current) => current + 1);
  }, []);

  const fetchSectionCameras = useCallback(async (section: SectionRow) => {
    if (!canReadCameraDetails) return [];
    const response = await authFetch(URLs.fastapi.sectionCameras(section.id));
    if (!response.ok) throw await readApiResponseError(response, "خطا در دریافت دوربین‌های بخش");
    return parseCameraResponseList(await response.json());
  }, [canReadCameraDetails]);

  useEffect(() => {
    void fetchBuildings()
      .catch((error: unknown) => {
        buildingsRef.current = [];
        toastError(error instanceof Error ? error.message : "خطا در دریافت ساختمان‌ها", "خطا");
        setBuildings([]);
      })
      .finally(() => setServerSideRefreshKey((current) => current + 1));
  }, [fetchBuildings]);

  const createSection = async (formData: FormData) => {
    if (!canCreate) throw new Error(adminOnlyMessage);
    const buildingId = String(formData.get("building_id") ?? "").trim();
    const parsedBuildingId = Number(buildingId);
    if (!Number.isInteger(parsedBuildingId) || parsedBuildingId <= 0) {
      throw new Error("انتخاب ساختمان برای ایجاد بخش الزامی است.");
    }
    const payload: SectionCreateRequest = {
      section_name: String(formData.get("name") ?? "").trim(),
      building_id: parsedBuildingId,
      floor: nullableTrimmed(formData.get("floor")),
      description: nullableTrimmed(formData.get("description")),
    };
    const response = await authFetch(`${URLs.fastapi.sections}/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw await readApiResponseError(response, "خطا در ایجاد بخش");
    setModalOpen(false);
    await refreshSections();
    await alertSuccess("بخش با موفقیت ایجاد شد", "ثبت موفق");
  };

  const updateSection = async (formData: FormData) => {
    if (!canEdit) throw new Error(adminOnlyMessage);
    if (!editingSection) return;
    const buildingId = String(formData.get("building_id") ?? "").trim();
    const payload: SectionUpdateRequest = {
      section_name: String(formData.get("name") ?? "").trim(),
      building_id: buildingId ? Number(buildingId) : null,
      floor: nullableTrimmed(formData.get("floor")),
      description: nullableTrimmed(formData.get("description")),
    };
    const response = await authFetch(URLs.fastapi.sectionById(editingSection.id), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw await readApiResponseError(response, "خطا در ویرایش بخش");
    setModalOpen(false);
    setEditingSection(null);
    await refreshSections();
    await alertSuccess("بخش با موفقیت ویرایش شد", "ویرایش موفق");
  };

  const deleteSection = async (section: SectionResponse) => {
    if (!canDelete) {
      toastError(adminOnlyMessage, "دسترسی محدود");
      return;
    }
    const confirmed = await confirmApp(`آیا از حذف بخش «${section.name}» اطمینان دارید؟`, "تأیید حذف بخش");
    if (!confirmed) return;
    const response = await authFetch(URLs.fastapi.sectionById(section.id), { method: "DELETE" });
    if (!response.ok) {
      toastError((await readApiResponseError(response, "خطا در حذف بخش")).message, "خطا");
      return;
    }
    await refreshSections();
    await alertSuccess("بخش حذف شد", "حذف موفق");
  };

  const columns = useMemo<AGGridColumn<SectionRow>[]>(
    () => [
      { field: "id", headerName: "شناسه", width: 80, fieldType: "number" },
      { field: "name", headerName: "نام بخش", minWidth: 190, flex: 1, tooltipField: "name" },
      {
        field: "building_name",
        headerName: "ساختمان",
        minWidth: 180,
        valueFormatter: (params) => formatNullableText(params.value),
      },
      {
        field: "floor",
        headerName: "طبقه",
        minWidth: 130,
        valueFormatter: (params) => formatNullableText(params.value),
      },
      {
        field: "description",
        headerName: "توضیحات",
        minWidth: 220,
        flex: 1,
        wrapText: true,
        autoHeight: true,
        valueFormatter: (params) => formatNullableText(params.value),
      },
      {
        field: "created_at_jalali",
        headerName: "تاریخ ایجاد",
        minWidth: 170,
        fieldType: "date",
        valueFormatter: (params) => formatLocalDateTime(params.value),
      },
      {
        field: "updated_at_jalali",
        headerName: "آخرین بروزرسانی",
        minWidth: 170,
        fieldType: "date",
        valueFormatter: (params) => formatLocalDateTime(params.value),
      },
      {
        field: "actions",
        headerName: "عملیات",
        width: 130,
        pinned: "left",
        sortable: false,
        filter: false,
        cellRenderer: (params: ICellRendererParams<SectionRow>) => {
          const section = params.data;
          if (!section) return null;
          if (!canEdit && !canDelete) {
            return <span style={{ color: "var(--text-muted)", fontSize: "var(--app-font-size-sm)" }}>فقط مشاهده</span>;
          }
          return (
            <div style={{ display: "flex", gap: "8px", alignItems: "center", justifyContent: "center", height: "100%" }}>
              {canEdit && (
                <TableActionButton
                  action="edit"
                  onClick={() => {
                    setEditingSection(section);
                    setModalMode("edit");
                    setModalOpen(true);
                  }}
                />
              )}
              {canDelete && <TableActionButton action="delete" onClick={() => void deleteSection(section)} />}
            </div>
          );
        },
      },
    ],
    [canDelete, canEdit],
  );

  const cameraColumns = useMemo<AGGridColumn<CameraResponse>[]>(
    () => [
      { field: "name", headerName: "نام دوربین", minWidth: 180, flex: 1 },
      { field: "camera_number", headerName: "شماره دوربین", width: 130 },
      {
        field: "source_uri",
        headerName: "منبع",
        minWidth: 240,
        valueFormatter: (params) => maskCameraUrl(params.value),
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
        valueFormatter: (params) => (Array.isArray(params.value) && params.value.length > 0 ? params.value.join("، ") : "فقط پخش"),
      },
    ],
    [],
  );



  return (
    <Layout title="📍 مدیریت بخش‌ها" subtitle="مدیریت بخش‌های ساختمان‌ها" showHeader={true} showFooter={true}>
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
            background: isDark ? "rgba(16, 18, 27, 0.7)" : "rgba(255, 255, 255, 0.9)",
            backdropFilter: "blur(12px)",
            border: isDark ? "1px solid rgba(255, 255, 255, 0.1)" : "1px solid rgba(0, 0, 0, 0.1)",
            boxShadow: isDark ? "0 8px 32px rgba(0, 0, 0, 0.3)" : "0 8px 32px rgba(0, 0, 0, 0.1)",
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
                  <span>📋</span>
                  <span>لیست بخش‌ها</span>
                </h2>
                <p style={{ fontSize: "0.85rem", color: isDark ? "#94a3b8" : "#64748b", marginTop: "4px" }}>مجموعاً {totalSections.toLocaleString("fa-IR")} بخش در سیستم ثبت شده است</p>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                {!canCreate && !canEdit && !canDelete && <span style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>{readOnlyRoleMessage}</span>}
                {canCreate && <button
                  type="button"
                  className="hover-effect"
                  title="افزودن بخش جدید"
                  onClick={() => {
                    setEditingSection(null);
                    setModalMode("create");
                    setModalOpen(true);
                  }}
                  style={{
                    padding: "12px 24px",
                    background: "linear-gradient(135deg, #10b981, #059669)",
                    color: "white",
                    border: "none",
                    borderRadius: "10px",
                    cursor: "pointer",
                    fontWeight: 600,
                    fontSize: "0.95rem",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    transition: "all 0.3s ease",
                    opacity: 1,
                    fontFamily: "var(--app-font-family)",
                  }}
                >
                  <span>➕</span>
                  <span>افزودن بخش جدید</span>
                </button>}
              </div>
            </div>

            <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
              <AGGridTable<SectionRow, CameraResponse>
                data={sections}
                columns={columns}
                title=""
                getRowId={(row) => row.id}
                masterDetail={{
                  enabled: canReadCameraDetails,
                  detailColumns: cameraColumns,
                  getDetailRows: fetchSectionCameras,
                  isRowMaster: () => canReadCameraDetails,
                  getDetailRowId: (camera) => String(camera.id),
                  emptyMessage: "دوربینی به این بخش اختصاص داده نشده است",
                  detailTitle: (section) => `دوربین‌های بخش «${section.name}»`,
                  detailDescription: (section) => (section.building_name ? `دوربین‌های مرتبط در ساختمان ${section.building_name}` : "فهرست دوربین‌های وابسته به این بخش"),
                  detailEntityLabel: "دوربین",
                  detailIcon: "camera",
                  detailRowAutoHeight: true,
                }}
                loading={loading}
                lang="fa"
                showGridWhenEmpty={true}
                minGridHeight={420}
                withPagination={true}
                pageSize={20}
                rowModelType="serverSide"
                serverSideFetch={fetchSections}
                serverSideOptions={{ pageSize: 20, maxPageSize: 1000 }}
                serverSideRefreshKey={serverSideRefreshKey}
                estimatedRowCount={totalSections}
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
                onRefresh={refreshSections}
                storageKey="sections-table-page-v4"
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

      {modalOpen && (
      <SectionModal
        isOpen
        onClose={() => {
          setModalOpen(false);
          setEditingSection(null);
        }}
        onSubmit={modalMode === "create" ? createSection : updateSection}
        mode={modalMode}
        buildings={buildings.map(({ id, name }) => ({ id, name }))}
        initialData={
          editingSection
            ? {
                id: editingSection.id,
                name: editingSection.name,
                building_id: editingSection.building_id,
                floor: editingSection.floor,
                description: editingSection.description,
              }
            : buildingFilter
              ? { building_id: buildingFilter }
              : null
        }
      />
      )}
    </Layout>
  );
}

export default function SectionsPage() {
  return (
    <Suspense
      fallback={
        <Layout title="مدیریت بخش‌ها" subtitle="در حال آماده‌سازی صفحه">
          <div style={{ minHeight: "60vh", display: "grid", placeItems: "center", color: "var(--text-secondary)" }}>در حال بارگذاری بخش‌ها...</div>
        </Layout>
      }
    >
      <SectionsPageContent />
    </Suspense>
  );
}
