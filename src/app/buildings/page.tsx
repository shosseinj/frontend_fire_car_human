"use client";

import { useCallback, useMemo, useState } from "react";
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
import { formatLocalDateTime, formatNullableText } from "../utils/locationGrid";
import { nullableTrimmed, parsePaginatedHttpResponse, parsePaginatedResponse } from "../utils/locationApi";
import {
  adminOnlyMessage,
  canCreateBuildings,
  canCreateSections,
  canDeleteBuildings,
  canEditBuildings,
  canReadBuildings,
  canReadSections,
  readOnlyRoleMessage,
} from "../utils/permissions";

import {
  type BuildingCreateRequest,
  type BuildingResponse,
  type BuildingUpdateRequest,
  type SectionCreateRequest,
  type SectionResponse,
  parseBuildingResponse,
  parseSectionResponse,
} from "../types/location";

const BuildingModal = dynamic(() => import("../components/modals/BuildingModal"), { ssr: false });
const SectionModal = dynamic(() => import("../components/modals/SectionModal"), { ssr: false });

type BuildingRow = BuildingResponse;

export default function BuildingsPage() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const isDark = theme === "dark";
  const canCreate = canCreateBuildings(user);
  const canRead = canReadBuildings(user);
  const canEdit = canEditBuildings(user);
  const canDelete = canDeleteBuildings(user);
  const canCreateSection = canCreateSections(user);
  const canReadSectionDetails = canReadSections(user);

  const [buildings, setBuildings] = useState<BuildingRow[]>([]);
  const [totalBuildings, setTotalBuildings] = useState(0);
  const [serverSideRefreshKey, setServerSideRefreshKey] = useState(0);
  const [loading, setLoading] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [editingBuilding, setEditingBuilding] = useState<BuildingResponse | null>(null);
  const [isBuildingModalOpen, setIsBuildingModalOpen] = useState(false);
  const [isSectionModalOpen, setIsSectionModalOpen] = useState(false);
  const [selectedBuilding, setSelectedBuilding] = useState<BuildingResponse | null>(null);

  const fetchBuildings = useCallback<AGGridServerSideFetch<BuildingRow>>(async (request) => {
    const isDerivedRequest = request.purpose === "derived-cache";
    if (!canRead) {
      if (!isDerivedRequest) {
        setBuildings([]);
        setTotalBuildings(0);
        setLoading(false);
      }
      return { rows: [], totalRows: 0, meta: { totalRowsExact: true } };
    }
    if (!isDerivedRequest) setLoading(true);
    try {
      const response = await authFetch(
        buildUrl(`${URLs.fastapi.buildings}/`, {
          search: request.quickFilter || undefined,
          skip: request.skip,
          limit: request.limit,
        }),
        { signal: request.signal },
      );
      if (!response.ok) throw await readApiResponseError(response, "خطا در دریافت ساختمان‌ها");
      const payload = await response.json();
      const page = parsePaginatedHttpResponse(response, payload, parseBuildingResponse);
      if (!isDerivedRequest) {
        setBuildings(page.items);
        setTotalBuildings(page.total);
      }
      return { rows: page.items, totalRows: page.total, meta: { totalRowsExact: page.totalKnown } };
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") throw error;
      if (!isDerivedRequest) {
        setBuildings([]);
        setTotalBuildings(0);
        toastError(error instanceof Error ? error.message : "خطا در دریافت ساختمان‌ها", "خطا");
      }
      throw error;
    } finally {
      if (!isDerivedRequest && !request.signal?.aborted) setLoading(false);
    }
  }, [canRead]);

  const refreshBuildings = useCallback(async () => {
    setServerSideRefreshKey((current) => current + 1);
  }, []);

  const fetchBuildingSections = useCallback(async (building: BuildingRow) => {
    if (!canReadSectionDetails) return [];
    const response = await authFetch(
      buildUrl(`${URLs.fastapi.sections}/`, { building_id: building.id, skip: 0, limit: 1000 }),
    );
    if (!response.ok) throw await readApiResponseError(response, "خطا در دریافت بخش‌های ساختمان");
    return parsePaginatedResponse(await response.json(), parseSectionResponse).items;
  }, [canReadSectionDetails]);

  const createBuilding = async (formData: FormData) => {
    if (!canCreate) throw new Error(adminOnlyMessage);
    const payload: BuildingCreateRequest = {
      name: String(formData.get("name") ?? "").trim(),
      address: nullableTrimmed(formData.get("address")),
      description: nullableTrimmed(formData.get("description")),
    };
    const response = await authFetch(`${URLs.fastapi.buildings}/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw await readApiResponseError(response, "خطا در ایجاد ساختمان");
    setIsBuildingModalOpen(false);
    await refreshBuildings();
    await alertSuccess("ساختمان با موفقیت ایجاد شد", "ثبت موفق");
  };

  const updateBuilding = async (formData: FormData) => {
    if (!canEdit) throw new Error(adminOnlyMessage);
    if (!editingBuilding) return;
    const payload: BuildingUpdateRequest = {
      name: String(formData.get("name") ?? "").trim(),
      address: nullableTrimmed(formData.get("address")),
      description: nullableTrimmed(formData.get("description")),
    };
    const response = await authFetch(URLs.fastapi.buildingById(editingBuilding.id), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw await readApiResponseError(response, "خطا در ویرایش ساختمان");
    setIsBuildingModalOpen(false);
    setEditingBuilding(null);
    await refreshBuildings();
    await alertSuccess("ساختمان با موفقیت ویرایش شد", "ویرایش موفق");
  };

  const createSection = async (formData: FormData) => {
    if (!canCreateSection) throw new Error(adminOnlyMessage);
    const buildingId = String(formData.get("building_id") ?? "").trim();
    const parsedBuildingId = Number(buildingId);
    if (!Number.isInteger(parsedBuildingId) || parsedBuildingId <= 0) {
      throw new Error("انتخاب ساختمان برای ایجاد بخش الزامی است.");
    }
    const payload: SectionCreateRequest = {
      section_name: String(formData.get("name") ?? "").trim(),
      building_id: parsedBuildingId,
      description: nullableTrimmed(formData.get("description")),
    };
    const response = await authFetch(`${URLs.fastapi.sections}/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw await readApiResponseError(response, "خطا در ایجاد بخش");
    setIsSectionModalOpen(false);
    setSelectedBuilding(null);
    await refreshBuildings();
    await alertSuccess("بخش با موفقیت ایجاد شد", "ثبت موفق");
  };

  const deleteBuilding = async (building: BuildingResponse) => {
    if (!canDelete) {
      toastError(adminOnlyMessage, "دسترسی محدود");
      return;
    }
    const confirmed = await confirmApp(
      `آیا از حذف ساختمان «${building.name}» اطمینان دارید؟`,
      "تأیید حذف ساختمان",
    );
    if (!confirmed) return;

    const response = await authFetch(URLs.fastapi.buildingById(building.id), { method: "DELETE" });
    if (!response.ok) {
      toastError((await readApiResponseError(response, "خطا در حذف ساختمان")).message, "خطا");
      return;
    }
    await refreshBuildings();
    await alertSuccess("ساختمان حذف شد", "حذف موفق");
  };

  const columns = useMemo<AGGridColumn<BuildingRow>[]>(
    () => [
      { field: "id", headerName: "شناسه", width: 80, fieldType: "number" },
      { field: "name", headerName: "نام ساختمان", width: 200, tooltipField: "name" },
      {
        field: "address",
        headerName: "آدرس",
        width: 300,
        tooltipField: "address",
        valueFormatter: (params) => formatNullableText(params.value),
      },
      {
        field: "description",
        headerName: "توضیحات",
        width: 280,
        minWidth: 180,
        tooltipField: "description",
        wrapText: true,
        autoHeight: true,
        valueFormatter: (params) => formatNullableText(params.value),
      },
      {
        field: "created_at_jalali",
        headerName: "تاریخ ایجاد",
        width: 170,
        fieldType: "date",
        valueFormatter: (params) => formatLocalDateTime(params.value),
      },
      {
        field: "updated_at_jalali",
        headerName: "آخرین بروزرسانی",
        width: 170,
        fieldType: "date",
        valueFormatter: (params) => formatLocalDateTime(params.value),
      },
      {
        field: "actions",
        headerName: "عملیات",
        width: 285,
        sortable: false,
        filter: false,
        pinned: "left",
        cellRenderer: (params: ICellRendererParams<BuildingRow>) => {
          const building = params.data;
          if (!building) return null;
          if (!canEdit && !canDelete && !canCreateSection) {
            return <span style={{ color: "var(--text-muted)", fontSize: "var(--app-font-size-sm)" }}>فقط مشاهده</span>;
          }
          return (
            <div
              style={{
                display: "flex",
                gap: "8px",
                alignItems: "center",
                justifyContent: "center",
                height: "100%",
              }}
            >
              {canCreateSection && (
                <button
                  type="button"
                  title="افزودن بخش"
                  aria-label="افزودن بخش"
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    setSelectedBuilding(building);
                    setIsSectionModalOpen(true);
                  }}
                  style={{
                    background: "rgba(14, 165, 233, 0.12)",
                    border: "1px solid rgba(14, 165, 233, 0.22)",
                    borderRadius: "4px",
                    padding: "4px 8px",
                    color: "#0ea5e9",
                    cursor: "pointer",
                    fontFamily: "var(--app-font-family)",
                    fontSize: "var(--app-font-size-sm)",
                  }}
                >
                  ➕ افزودن بخش
                </button>
              )}
              {canEdit && (
                <TableActionButton
                  action="edit"
                  onClick={() => {
                    setEditingBuilding(building);
                    setModalMode("edit");
                    setIsBuildingModalOpen(true);
                  }}
                />
              )}
              {canDelete && (
                <TableActionButton action="delete" onClick={() => void deleteBuilding(building)} />
              )}
            </div>
          );
        },
      },
    ],
    [canCreateSection, canDelete, canEdit],
  );

  const sectionColumns = useMemo<AGGridColumn<SectionResponse>[]>(
    () => [
      { field: "id", headerName: "شناسه", width: 80, fieldType: "number" },
      { field: "name", headerName: "نام بخش", minWidth: 180, flex: 1, tooltipField: "name" },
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
    ],
    [],
  );



  return (
    <Layout
      title="🏢 مدیریت ساختمان‌ها"
      subtitle="ایجاد، ویرایش و حذف ساختمان‌ها در سیستم"
      showHeader={true}
      showFooter={false}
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
          height: "100%",
          flex: 1,
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
          gap: "4px",
          padding: "0 4px",
        }}
      >
        <div
          style={{
            background: isDark ? "rgba(16, 18, 27, 0.7)" : "rgba(255, 255, 255, 0.9)",
            backdropFilter: "blur(12px)",
            border: isDark
              ? "1px solid rgba(255, 255, 255, 0.1)"
              : "1px solid rgba(0, 0, 0, 0.1)",
            boxShadow: isDark
              ? "0 8px 32px rgba(0, 0, 0, 0.3)"
              : "0 8px 32px rgba(0, 0, 0, 0.08)",
            borderRadius: "12px",
            flex: 1,
            minHeight: 0,
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div
            style={{
              padding: "12px 16px",
              flex: 1,
              minHeight: 0,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "6px",
                flexWrap: "wrap",
                gap: "8px",
                flexShrink: 0,
              }}
            >
              <div>
                <h2
                  style={{
                    fontSize: "1.2rem",
                    fontWeight: 700,
                    color: "var(--accent)",
                    margin: 0,
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <span>🏢</span>
                  <span>لیست ساختمان‌ها</span>
                </h2>
                <p
                  style={{
                    fontSize: "0.8rem",
                    color: isDark ? "#94a3b8" : "#64748b",
                    marginTop: "2px",
                  }}
                >
                  مجموعاً {totalBuildings.toLocaleString("fa-IR")} ساختمان در سیستم ثبت شده است
                </p>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                {!canCreate && !canEdit && !canDelete && !canCreateSection && (
                  <span style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>
                    {readOnlyRoleMessage}
                  </span>
                )}
                {canCreate && <button
                  type="button"
                  className="hover-effect"
                  title="افزودن ساختمان جدید"
                  onClick={() => {
                    setEditingBuilding(null);
                    setModalMode("create");
                    setIsBuildingModalOpen(true);
                  }}
                  style={{
                    padding: "8px 18px",
                    background: "linear-gradient(135deg, #10b981, #059669)",
                    color: "white",
                    border: "none",
                    borderRadius: "8px",
                    cursor: "pointer",
                    fontWeight: 600,
                    fontSize: "0.85rem",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    transition: "all 0.3s ease",
                    opacity: 1,
                    fontFamily: "var(--app-font-family)",
                  }}
                >
                  <span>➕</span>
                  <span>افزودن ساختمان جدید</span>
                </button>}
              </div>
            </div>

            <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
              <AGGridTable<BuildingRow, SectionResponse>
                data={buildings}
                columns={columns}
                title=""
                loading={loading}
                lang="fa"
                showGridWhenEmpty={true}
                minGridHeight={420}
                withPagination={true}
                pageSize={20}
                rowModelType="serverSide"
                serverSideFetch={fetchBuildings}
                serverSideOptions={{ pageSize: 20, maxPageSize: 1000 }}
                serverSideRefreshKey={serverSideRefreshKey}
                estimatedRowCount={totalBuildings}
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
                className="w-full flex-1 min-h-0"
                onRefresh={refreshBuildings}
                storageKey="buildings-table-page-v4"
                autoPersistColumnState={false}
                autoRestoreColumnState={false}
                themeMode={isDark ? "dark" : "light"}
                visualDensity="compact"
                designVariant="minimal"
                getRowId={(row) => row.id}
                masterDetail={{
                  enabled: canReadSectionDetails,
                  detailColumns: sectionColumns,
                  getDetailRows: fetchBuildingSections,
                  isRowMaster: () => canReadSectionDetails,
                  getDetailRowId: (section) => section.id,
                  emptyMessage: "برای این ساختمان بخشی ثبت نشده است",
                  detailTitle: (building) => `بخش‌های ساختمان «${building.name}»`,
                  detailDescription: (building) =>
                    building.address
                      ? `فهرست بخش‌های ثبت‌شده در ${building.address}`
                      : "فهرست بخش‌های وابسته به این ساختمان",
                  detailEntityLabel: "بخش",
                  
                  detailIcon: "layers",
                  detailRowAutoHeight: true,
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {isBuildingModalOpen && (
        <BuildingModal
          isOpen
          onClose={() => {
            setIsBuildingModalOpen(false);
            setEditingBuilding(null);
          }}
          onSubmit={modalMode === "create" ? createBuilding : updateBuilding}
          mode={modalMode}
          initialData={editingBuilding}
        />
      )}

      {isSectionModalOpen && (
        <SectionModal
          isOpen
          onClose={() => {
            setIsSectionModalOpen(false);
            setSelectedBuilding(null);
          }}
          onSubmit={createSection}
          mode="create"
          buildings={buildings.map(({ id, name }) => ({ id, name }))}
          initialData={selectedBuilding ? { building_id: selectedBuilding.id } : null}
          lockedBuildingId={selectedBuilding?.id ?? null}
        />
      )}
    </Layout>
  );
}
