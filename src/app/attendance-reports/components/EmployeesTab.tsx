// src/app/attendance-reports/components/EmployeesTab.tsx
"use client";

import dynamic from "next/dynamic";
import { useState, useEffect, useCallback, useMemo, memo, useContext } from "react";
import type { ICellRendererParams, ValueFormatterParams, ValueGetterParams } from "ag-grid-community";
import AGGridTable from "../../components/ui/ag-grid-table";
import { History } from "lucide-react";
import { TableActionButton } from "../../components/ui/TableActionButton";
import { AGGridColumn } from "../../components/ui/ag-grid-table/types";
import type { AGGridServerSideFetch } from "../../components/ui/ag-grid-table/serverSideData";
import type { PersonnelImage, PersonnelWithImages } from "../../components/modals/ImageModal";
import Layout from "../../components/layout/Layout";
import { buildUrl, URLs } from "../../config/urls";
import { authFetch, useAuth } from "../../providers/AuthProvider";
import { canCreatePersonnel, canDeletePersonnel, canEditPersonnel, canManageApplication, canReadApplication, permissionDeniedMessage } from "../../utils/permissions";
import { Card, ActionBtn, DeleteModal } from "./UI";
import { token, topBarStyle } from "../utils/shared";
import { toastError } from "../../utils/alerts";
import { normalizeApiPage } from "../../utils/apiResponse";
import { ThemeCtx } from "../utils/shared";
import { useAlerts } from "../hooks";
import { formatBrowserLocalDateTime } from "../../utils/dateUtils";
import { PERSONNEL_APPEND_IMAGE_FIELD, PERSONNEL_CREATE_IMAGE_FIELD } from "../../utils/personnelMultipart";

const ImageModal = dynamic(() => import("../../components/modals/ImageModal"), {
  ssr: false,
});
const ImportModal = dynamic(() => import("../../components/modals/ImportModal"), {
  ssr: false,
});

const PersonModal = dynamic(() => import("../../components/modals/PersonModal"), {
  ssr: false,
});
const PersonnelShiftAssignmentsModal = dynamic(() => import("../../components/modals/PersonnelShiftAssignmentsModal"), { ssr: false });

// Types
type Personnel = {
  id: number;
  fname: string;
  lname: string;
  national_code: string;
  employee_type: string;
  employee_type_id: number;
  department_id: number | null;
  department_name?: string | null;
  department: Department | null;
  created_at: string;
  degree?: string | null;
  shift_id: number | null;
  shift_name?: string | null;
  shift_start_date?: string | null;
  shift_end_date?: string | null;
};

type PersonnelApiResponse = Omit<Personnel, "department_id" | "department" | "shift_id"> & {
  department_id?: number | Department | null;
  department?: Department | null;
  shift_id?: number | null;
};

type CreatedPersonnelResponse = {
  id: number;
};

type PersonnelUpdatePayload = {
  fname: string;
  lname: string;
  national_code: string;
  employee_type_id: number;
  department_id: number | null;
  degree: string;
};

type Department = {
  id: number;
  section_name: string;
  floor?: string;
  description?: string;
  is_active?: boolean;
  building_id?: number;
};

const parseNullableId = (value: FormDataEntryValue | null): number | null => {
  if (typeof value !== "string" || value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

const normalizePersonnel = (raw: PersonnelApiResponse): Personnel => {
  const nestedDepartment = raw.department ?? (typeof raw.department_id === "object" ? raw.department_id : null);

  return {
    ...raw,
    department_id: typeof raw.department_id === "number" ? raw.department_id : (nestedDepartment?.id ?? null),
    department_name: raw.department_name ?? nestedDepartment?.section_name ?? null,
    department: nestedDepartment,
    shift_id: raw.shift_id ?? null,
  };
};

const readResponseError = async (response: Response, fallback: string): Promise<string> => {
  const payload: unknown = await response.json().catch(() => null);
  if (!payload || typeof payload !== "object") return fallback;

  const record = payload as Record<string, unknown>;
  if (typeof record.detail === "string") return record.detail;
  if (typeof record.message === "string") return record.message;
  if (typeof record.error === "string") return record.error;

  const validationErrors = Array.isArray(record.errors) ? record.errors : Array.isArray(record.detail) ? record.detail : [];

  const messages = validationErrors
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const errorItem = item as Record<string, unknown>;
      if (typeof errorItem.message === "string") return errorItem.message;
      if (typeof errorItem.msg === "string") return errorItem.msg;
      return null;
    })
    .filter((message): message is string => Boolean(message));

  return messages.length > 0 ? messages.join("، ") : fallback;
};

// Helpers
const getEmployeeTypeLabel = (type: string): string => {
  const labels: Record<string, string> = {
    contractor: "پیمانکار",
    customer: "مشتری",
    guest: "مهمان",
    employee: "کارکنان",
    unknown: "ناشناس",
  };
  return labels[type] || type;
};

const getEmployeeTypeStyle = (type: string): { icon: string; color: string; bgColor: string } => {
  const styles: Record<string, { icon: string; color: string; bgColor: string }> = {
    contractor: {
      icon: "🔧",
      color: "#f59e0b",
      bgColor: "rgba(245, 158, 11, 0.15)",
    },
    customer: {
      icon: "🤝",
      color: "#10b981",
      bgColor: "rgba(16, 185, 129, 0.15)",
    },
    guest: {
      icon: "👥",
      color: "var(--accent-2)",
      bgColor: "rgba(var(--accent-rgb), 0.15)",
    },
    employee: {
      icon: "👨‍💼",
      color: "var(--accent)",
      bgColor: "rgba(var(--accent-rgb), 0.15)",
    },
    unknown: {
      icon: "❓",
      color: "#6b7280",
      bgColor: "rgba(107, 114, 128, 0.15)",
    },
  };
  return (
    styles[type] || {
      icon: "🪪",
      color: "var(--accent)",
      bgColor: "rgba(var(--accent-rgb), 0.12)",
    }
  );
};

type EmployeesTabProps = {
  embedded?: boolean;
};

const EmployeesTab = memo(({ embedded = true }: EmployeesTabProps) => {
  const { isDark } = useContext(ThemeCtx);
  const { user } = useAuth();
  const canCreate = canCreatePersonnel(user);
  const canEdit = canEditPersonnel(user);
  const canDelete = canDeletePersonnel(user);
  const canManageApp = canManageApplication(user);
  const canViewImages = canReadApplication(user);
  const { showSuccess, showError, AlertsUI } = useAlerts();

  const [personnel, setPersonnel] = useState<Personnel[]>([]);
  const [totalPersonnel, setTotalPersonnel] = useState(0);
  const [serverSideRefreshKey, setServerSideRefreshKey] = useState(0);
  const personnelById = useMemo(() => new Map(personnel.map((person: Personnel) => [person.id, person] as const)), [personnel]);
  const [loading, setLoading] = useState(false);

  const [isPersonModalOpen, setIsPersonModalOpen] = useState(false);
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [selectedPersonnel, setSelectedPersonnel] = useState<PersonnelWithImages | null>(null);
  const [editingPerson, setEditingPerson] = useState<Personnel | null>(null);
  const [shiftDetailsPerson, setShiftDetailsPerson] = useState<Personnel | null>(null);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  const [deleteConfirm, setDeleteConfirm] = useState<{
    show: boolean;
    personnelId: number | null;
    personnelName: string;
    type: "person" | "image";
    imageId?: number;
  }>({
    show: false,
    personnelId: null,
    personnelName: "",
    type: "person",
  });

  const BASE_URL = URLs.fastapi.api;

  // Server-paginated personnel list
  const fetchPersonnel = useCallback<AGGridServerSideFetch<Personnel>>(
    async (request) => {
      const isDerivedRequest = request.purpose === "derived-cache";
      try {
        if (!isDerivedRequest) setLoading(true);
        const response = await authFetch(
          buildUrl(`${BASE_URL}/personnel/`, {
            search: request.quickFilter || undefined,
            skip: request.skip,
            limit: request.limit,
          }),
          {
            method: "GET",
            headers: { "Content-Type": "application/json" },
            signal: request.signal,
          },
        );
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        const page = normalizeApiPage<PersonnelApiResponse>(response, await response.json());
        const rows = page.items.map(normalizePersonnel);
        if (!isDerivedRequest) {
          setPersonnel(rows);
          setTotalPersonnel(page.total);
        }
        return { rows, totalRows: page.total, meta: { totalRowsExact: page.totalKnown } };
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") throw err;
        if (!isDerivedRequest) {
          console.error("Error fetching personnel:", err);
          toastError("خطا در دریافت لیست افراد", "خطا");
        }
        throw err;
      } finally {
        if (!isDerivedRequest && !request.signal?.aborted) setLoading(false);
      }
    },
    [BASE_URL],
  );

  const refreshPersonnel = useCallback(async () => {
    setServerSideRefreshKey((current) => current + 1);
  }, []);

  const fetchPersonnelWithImages = useCallback(
    async (id: number) => {
      try {
        const person = personnel.find((item) => item.id === id);
        if (!person) {
          throw new Error("Personnel record was not found in the current list");
        }

        const response = await authFetch(URLs.fastapi.personnelImagesReadOnly(id), {
          method: "GET",
          headers: { Accept: "application/json" },
        });
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

        const images: PersonnelImage[] = await response.json();
        setSelectedPersonnel({ ...person, images });
        setIsImageModalOpen(true);
      } catch (err) {
        console.error("Error fetching personnel images:", err);
        toastError("خطا در دریافت تصاویر", "خطا");
      }
    },
    [personnel, BASE_URL],
  );

  const handleImportSuccess = () => {
    void refreshPersonnel();
    showSuccess("لیست اشخاص با موفقیت به‌روزرسانی شد!");
  };

  const handleCreatePersonnel = async (formData: FormData) => {
    if (!canCreate) throw new Error(permissionDeniedMessage);
    try {
      const shiftId = parseNullableId(formData.get("shift_id"));
      const shiftStartDate = String(formData.get("shift_start_date") ?? "").trim();
      const shiftEndDate = String(formData.get("shift_end_date") ?? "").trim();

      if (shiftId !== null && (!shiftStartDate || !shiftEndDate)) {
        throw new Error("تاریخ شروع و پایان تخصیص شیفت الزامی است");
      }
      if (shiftId === null) {
        formData.delete("shift_id");
        formData.delete("shift_start_date");
        formData.delete("shift_end_date");
      }

      const response = await authFetch(`${BASE_URL}/personnel/with-images`, {
        method: "POST",
        body: formData,
      });
      if (!response.ok) {
        throw new Error(await readResponseError(response, `HTTP error! status: ${response.status}`));
      }

      const created = (await response.json()) as CreatedPersonnelResponse;
      await refreshPersonnel();
      return created;
    } catch (err: unknown) {
      showError(err instanceof Error ? err.message : "خطا در ایجاد شخص");
      throw err;
    }
  };

  const handleUpdatePersonnel = async (formData: FormData) => {
    if (!canEdit) throw new Error(permissionDeniedMessage);
    if (!editingPerson) return;
    try {
      const fname = formData.get("fname") as string;
      const lname = formData.get("lname") as string;
      const national_code = formData.get("national_code") as string;
      const employeeTypeId = parseNullableId(formData.get("employee_type_id"));
      const degree = String(formData.get("degree") ?? "").trim();
      const departmentId = parseNullableId(formData.get("department_id"));

      if (!fname || !lname || !national_code) {
        throw new Error("فیلدهای نام، نام خانوادگی و کد ملی الزامی هستند");
      }
      if (employeeTypeId === null) {
        throw new Error("انتخاب نوع افراد الزامی است");
      }

      const payload: PersonnelUpdatePayload = {
        fname,
        lname,
        national_code,
        employee_type_id: employeeTypeId,
        department_id: departmentId,
        degree,
      };

      const response = await authFetch(`${BASE_URL}/personnel/${editingPerson.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        throw new Error(await readResponseError(response, `HTTP error! status: ${response.status}`));
      }

      // Use the PUT response immediately instead of waiting only for the
      // server-side AG Grid cache to invalidate. This prevents the old row from
      // staying visible after a successful edit.
      const updatedResponse = (await response.json()) as PersonnelApiResponse;
      const departmentChanged = departmentId !== editingPerson.department_id;
      const updatedPerson = normalizePersonnel({
        ...updatedResponse,
        department_id: departmentId,
        department: departmentChanged ? null : editingPerson.department,
        shift_id: editingPerson.shift_id,
      });

      setPersonnel((current) =>
        current.map((person) => (person.id === updatedPerson.id ? updatedPerson : person)),
      );
      showSuccess("شخص با موفقیت به‌روزرسانی شد!");
      setIsPersonModalOpen(false);
      setEditingPerson(null);
      await refreshPersonnel();
      return true;
    } catch (err: unknown) {
      showError(err instanceof Error ? err.message : "خطا در به‌روزرسانی شخص");
      throw err;
    }
  };

  const handleAddImages = async (formData: FormData) => {
    if (!canManageApp) throw new Error(permissionDeniedMessage);
    if (!selectedPersonnel) return;
    try {
      const uploadData = new FormData();
      formData.forEach((value, key) => uploadData.append(key === PERSONNEL_CREATE_IMAGE_FIELD ? PERSONNEL_APPEND_IMAGE_FIELD : key, value));
      const response = await authFetch(`${BASE_URL}/personnel/${selectedPersonnel.id}/images`, {
        method: "POST",
        body: uploadData,
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || `HTTP error! status: ${response.status}`);
      }
      showSuccess("تصاویر با موفقیت اضافه شدند!");
      await fetchPersonnelWithImages(selectedPersonnel.id);
      return true;
    } catch (err: unknown) {
      showError(err instanceof Error ? err.message : "خطا در افزودن تصاویر");
      throw err;
    }
  };

  const handleDeletePersonnel = useCallback(async () => {
    if (!canDelete) {
      showError(permissionDeniedMessage);
      return;
    }
    if (!deleteConfirm.personnelId) return;
    try {
      const response = await authFetch(`${BASE_URL}/personnel/${deleteConfirm.personnelId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || `HTTP error! status: ${response.status}`);
      }
      showSuccess(`شخص "${deleteConfirm.personnelName}" با موفقیت حذف شد!`);
      setDeleteConfirm({
        show: false,
        personnelId: null,
        personnelName: "",
        type: "person",
      });
      void refreshPersonnel();
    } catch (err: unknown) {
      showError(err instanceof Error ? err.message : "خطا در حذف شخص");
      setDeleteConfirm({
        show: false,
        personnelId: null,
        personnelName: "",
        type: "person",
      });
    }
  }, [canDelete, deleteConfirm, BASE_URL, showSuccess, showError, fetchPersonnel]);

  const handleDeleteImage = useCallback(async (imageId: number) => {
    if (!canManageApp) throw new Error(permissionDeniedMessage);
    const response = await authFetch(URLs.fastapi.personnelImage(imageId), { method: "DELETE" });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || `HTTP error! status: ${response.status}`);
    }

    // The backend returns 204 No Content. Keep the open modal in sync
    // immediately instead of waiting for it to close and reload.
    setSelectedPersonnel((current) =>
      current
        ? {
            ...current,
            images: current.images.filter((image) => image.id !== imageId),
          }
        : current,
    );
  }, [canManageApp]);

  const openCreateModal = () => {
    if (!canCreate) return;
    setModalMode("create");
    setEditingPerson(null);
    setIsPersonModalOpen(true);
  };

  const openEditModal = (person: Personnel) => {
    if (!canEdit) return;
    setModalMode("edit");
    setEditingPerson(person);
    setIsPersonModalOpen(true);
  };

  const openImagesModal = useCallback(
    (person: Personnel) => {
      if (!canViewImages) return;
      void fetchPersonnelWithImages(person.id);
    },
    [canViewImages, fetchPersonnelWithImages],
  );

  const openShiftDetailsModal = useCallback((person: Personnel) => {
    if (!canManageApp) return;
    setShiftDetailsPerson(person);
  }, [canManageApp]);

  const openDeletePersonnelConfirm = (person: Personnel) => {
    if (!canDelete) return;
    setDeleteConfirm({
      show: true,
      personnelId: person.id,
      personnelName: `${person.fname} ${person.lname}`.trim(),
      type: "person",
    });
  };

  // Columns
  const columns = useMemo<AGGridColumn<Personnel>[]>(
    () => [
      {
        field: "fullName",
        headerName: "نام و نام خانوادگی",
        width: 200,
        filter: true,
        sortable: true,
        valueGetter: (params: ValueGetterParams<Personnel>) => {
          const data = params.data;
          if (!data) return "";
          return `${data.fname || ""} ${data.lname || ""}`.trim();
        },
      },
      {
        field: "national_code",
        headerName: "کد ملی",
        width: 120,
        filter: true,
        sortable: true,
        enableValue: true,
        aggFunc: "count",
        defaultAggFunc: "count",
      },
      {
        field: "employee_type",
        headerName: "نوع",
        width: 130,
        filter: true,
        sortable: true,
        valueGetter: (params: ValueGetterParams<Personnel>) => getEmployeeTypeLabel(params.data?.employee_type || "unknown"),
        cellRenderer: (params: ICellRendererParams<Personnel, string>) => {
          const type = params.data?.employee_type || "unknown";
          const { icon, color, bgColor } = getEmployeeTypeStyle(type);
          const label = getEmployeeTypeLabel(type);
          return (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                justifyContent: "center",
              }}
            >
              <span style={{ fontSize: "1rem" }}>{icon}</span>
              <span
                style={{
                  color,
                  background: bgColor,
                  padding: "4px 8px",
                  borderRadius: "6px",
                  fontWeight: 500,
                }}
              >
                {label}
              </span>
            </div>
          );
        },
      },
      {
        field: "degree",
        headerName: "مدرک تحصیلی",
        width: 145,
        filter: true,
        sortable: true,
        valueGetter: (params: ValueGetterParams<Personnel>) => params.data?.degree || "—",
      },
      {
        field: "department_name",
        headerName: "محل خدمت",
        width: 150,
        filter: true,
        sortable: true,
        valueGetter: (params: ValueGetterParams<Personnel>) => params.data?.department_name || params.data?.department?.section_name || "—",
      },
      {
        field: "shift_name",
        headerName: "شیفت",
        width: 150,
        filter: true,
        sortable: true,
        valueGetter: (params: ValueGetterParams<Personnel>) => params.data?.shift_name || "—",
      },
      {
        field: "images",
        headerName: "تصاویر",
        width: 100,
        filter: false,
        sortable: false,
        cellRenderer: (params: ICellRendererParams<Personnel>) => {
          const person = params.data;
          if (!person) return null;
          if (!canViewImages) return <span style={{ color: "var(--text-muted)" }}>—</span>;
          return (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                height: "100%",
              }}
            >
              <button
                className="images-btn"
                data-person-id={person.id}
                style={{
                  background: "rgba(var(--accent-rgb), 0.2)",
                  border: "none",
                  borderRadius: "4px",
                  padding: "4px 8px",
                  color: "var(--accent-2)",
                  cursor: "pointer",
                  fontSize: "var(--app-font-size-sm)",
                  fontWeight: 500,
                }}
              >
                🖼️ تصاویر
              </button>
            </div>
          );
        },
      },
      {
        field: "created_at",
        headerName: "تاریخ ایجاد",
        width: 150,
        filter: true,
        sortable: true,
        fieldType: "date",
        valueFormatter: (params: ValueFormatterParams<Personnel, string>) => formatBrowserLocalDateTime(params.value, { placeholder: "" }),
      },
      {
        field: "id",
        headerName: "عملیات",
        width: 200,
        filter: false,
        sortable: false,
        pinned: "left",
        cellRenderer: (params: ICellRendererParams<Personnel>) => {
          const person = params.data;
          if (!person) return null;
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
              {canManageApp && <TableActionButton action="edit" icon={<History size={16} aria-hidden="true" />} label="تاریخچه شیفت ها" title="تاریخچه شیفت ها" className="personnel-shifts-btn" data-person-id={person.id} />}
              {canEdit && <TableActionButton action="edit" className="edit-btn" data-person-id={person.id} />}
              {canDelete && <TableActionButton action="delete" className="delete-btn" data-person-id={person.id} data-person-name={`${person.fname || ""} ${person.lname || ""}`.trim()} />}
              {!canManageApp && !canEdit && !canDelete && <span style={{ color: "var(--text-muted)" }}>—</span>}
            </div>
          );
        },
      },
    ],
    [canDelete, canEdit, canManageApp, canViewImages, isDark],
  );

  // Event delegation
  useEffect(() => {
    const handleGridClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;

      if (canEdit && target.classList.contains("edit-btn")) {
        const personId = target.getAttribute("data-person-id");
        if (personId) {
          const person = personnelById.get(Number(personId));
          if (person) openEditModal(person);
        }
      }

      if (canDelete && target.classList.contains("delete-btn")) {
        const personId = target.getAttribute("data-person-id");
        const personName = target.getAttribute("data-person-name");
        if (personId && personName) {
          const person = personnelById.get(Number(personId));
          if (person) openDeletePersonnelConfirm(person);
        }
      }

      const shiftDetailsButton = target.closest<HTMLButtonElement>(".personnel-shifts-btn");
      if (canManageApp && shiftDetailsButton) {
        const personId = shiftDetailsButton.getAttribute("data-person-id");
        if (personId) {
          const person = personnelById.get(Number(personId));
          if (person) openShiftDetailsModal(person);
        }
      }

      if (canViewImages && target.classList.contains("images-btn")) {
        const personId = target.getAttribute("data-person-id");
        if (personId) {
          const person = personnelById.get(Number(personId));
          if (person) openImagesModal(person);
        }
      }
    };

    document.addEventListener("click", handleGridClick);
    return () => document.removeEventListener("click", handleGridClick);
  }, [canDelete, canEdit, canManageApp, canViewImages, personnelById, openImagesModal, openShiftDetailsModal]);

  // ─── Content (بدون Layout) ──────────────────────────────────────
  const content = (
    <div className="employees-tab-root">
      <style>{`
        .employees-tab-root {
          height: 100%;
          min-height: 0;
          display: flex;
          flex-direction: column;
          gap: ${token.gap};
          overflow: hidden;
        }

        .employees-topbar {
          flex-shrink: 0;
          width: 100%;
        }

        .employees-topbar__content {
          width: 100%;
          min-width: 0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
        }

        .employees-topbar__title-block {
          min-width: 0;
          flex: 1;
        }

        .employees-topbar__title {
          margin: 0;
          font-size: clamp(0.96rem, 1.2vw, 1.1rem);
          font-weight: 800;
          line-height: 1.6;
          color: ${isDark ? "#f1f5f9" : "#0f172a"};
        }

        .employees-topbar__subtitle {
          margin: 2px 0 0;
          font-size: clamp(0.72rem, 1vw, 0.8rem);
          line-height: 1.7;
          color: ${token.muted};
        }

        .employees-topbar__actions {
          flex: 0 0 auto;
          display: flex;
          align-items: center;
          justify-content: flex-end;
          flex-wrap: wrap;
          gap: 10px;
        }

        .employees-grid-card {
          min-height: clamp(420px, calc(100vh - 310px), 760px);
          overflow: hidden;
        }

        .employees-grid-card :global(.ag-root-wrapper),
        .employees-grid-card :global(.ag-theme-quartz),
        .employees-grid-card :global(.ag-theme-alpine) {
          min-width: 0;
        }

        .employees-grid-card :global(.ag-header-cell-label) {
          min-width: 0;
        }

        .employees-grid-card :global(.ag-cell) {
          min-width: 0;
        }

        @media (max-width: 1200px) {
          .employees-grid-card {
            min-height: clamp(400px, calc(100vh - 330px), 680px);
          }
        }

        @media (max-width: 900px) {
          .employees-tab-root {
            gap: 10px;
          }

          .employees-topbar__content {
            align-items: stretch;
            flex-direction: column;
          }

          .employees-topbar__actions {
            width: 100%;
            justify-content: stretch;
          }

          .employees-topbar__actions > * {
            flex: 1 1 220px;
          }

          .employees-grid-card {
            padding: 10px !important;
            min-height: clamp(420px, calc(100vh - 360px), 640px);
          }
        }

        @media (max-width: 640px) {
          .employees-tab-root {
            overflow: visible;
          }

          .employees-topbar__actions {
            flex-direction: column;
          }

          .employees-topbar__actions > * {
            width: 100%;
            flex: 0 0 auto;
          }

          .employees-grid-card {
            padding: 8px !important;
            min-height: 520px;
            border-radius: 14px !important;
          }
        }

        @media (max-width: 420px) {
          .employees-topbar__title {
            font-size: 0.92rem;
          }

          .employees-topbar__subtitle {
            font-size: var(--app-font-size-sm);
          }

          .employees-grid-card {
            min-height: 560px;
          }
        }
      `}</style>

      {AlertsUI}
      {/* هدر داخلی (فقط در حالت embedded) */}
      {embedded && (
        <div className="employees-topbar" style={topBarStyle(isDark)}>
          <div className="employees-topbar__content">
            <div className="employees-topbar__actions">
              {canManageApp && <ActionBtn gradient="linear-gradient(135deg, #8b5cf6, #6d28d9)" shadow="rgba(139, 92, 246, 0.30)" onClick={() => setIsImportModalOpen(true)}>
                📊 وارد کردن گروهی
              </ActionBtn>}
              {canCreate && <ActionBtn gradient="linear-gradient(135deg, #10b981, #059669)" shadow="rgba(16, 185, 129, 0.30)" onClick={openCreateModal}>
                ➕ افزودن شخص جدید
              </ActionBtn>}
            </div>
          </div>
        </div>
      )}

      <Card className="employees-grid-card" style={{ padding: "12px", flex: 1, minHeight: 0 }}>
        <AGGridTable<Personnel>
          data={personnel}
          columns={columns}
          getRowId={(row) => row.id}
          title=""
          loading={loading}
          lang="fa"
          withPagination
          pageSize={20}
          rowModelType="serverSide"
          serverSideFetch={fetchPersonnel}
          serverSideOptions={{ pageSize: 20, maxPageSize: 1000 }}
          serverSideRefreshKey={serverSideRefreshKey}
          estimatedRowCount={totalPersonnel}
          cacheBlockSize={20}
          maxBlocksInCache={2}
          pageSizeOptions={[10, 20, 50, 100]}
          withSearch
          withExcelExport
          withCsvExport
          withRefresh
          withColumnFit
          withSidebar
          withGrouping
          withSelection
          withStats={false}
          rowHeight={56}
          headerHeight={40}
          className="h-full"
          onRefresh={refreshPersonnel}
          storageKey="employees-tab-table"
          autoPersistColumnState
          autoRestoreColumnState
          themeMode={isDark ? "dark" : "light"}
          visualDensity="comfortable"
          designVariant="elevated"
        />
      </Card>

      {/* Modals */}
      {isPersonModalOpen && ((modalMode === "create" && canCreate) || (modalMode === "edit" && canEdit)) && (
        <PersonModal
          isOpen
          onClose={() => {
            setIsPersonModalOpen(false);
            setEditingPerson(null);
          }}
          onSubmit={async (formData) => {
            const isAddImagesOnly = formData.get("isAddImagesOnly") === "true";
            if (isAddImagesOnly) {
              await refreshPersonnel();
              const resultStr = formData.get("result");
              return resultStr ? JSON.parse(resultStr.toString()) : undefined;
            }
            if (modalMode === "create") {
              return handleCreatePersonnel(formData);
            } else {
              return handleUpdatePersonnel(formData);
            }
          }}
          mode={modalMode}
          initialData={
            editingPerson
              ? {
                  id: editingPerson.id,
                  fname: editingPerson.fname,
                  lname: editingPerson.lname,
                  national_code: editingPerson.national_code,
                  employee_type: editingPerson.employee_type,
                  employee_type_id: editingPerson.employee_type_id,
                  department_id: editingPerson.department_id,
                  department_name: editingPerson.department_name || null,
                  created_at: editingPerson.created_at,
                  degree: editingPerson.degree || null,
                }
              : null
          }
        />
      )}

      {canManageApp && shiftDetailsPerson && (
        <PersonnelShiftAssignmentsModal
          isOpen
          personnel={{
            id: shiftDetailsPerson.id,
            fname: shiftDetailsPerson.fname,
            lname: shiftDetailsPerson.lname,
            national_code: shiftDetailsPerson.national_code,
          }}
          onClose={() => setShiftDetailsPerson(null)}
        />
      )}

      {canViewImages && selectedPersonnel && (
        <ImageModal
          isOpen={isImageModalOpen}
          onClose={() => {
            setIsImageModalOpen(false);
            setSelectedPersonnel(null);
          }}
          personnel={selectedPersonnel}
          onAddImages={handleAddImages}
          onDeleteImage={handleDeleteImage}
          canAddImages={canManageApp}
          canDeleteImages={canManageApp}
          baseUrl={BASE_URL}
          onImageAdded={() => {
            if (selectedPersonnel) {
              fetchPersonnelWithImages(selectedPersonnel.id);
            }
          }}
        />
      )}

      {canManageApp && isImportModalOpen && <ImportModal isOpen onClose={() => setIsImportModalOpen(false)} onImportSuccess={handleImportSuccess} baseUrl={BASE_URL} updateExisting={false} skipInvalidRows />}

      {canDelete && deleteConfirm.show && deleteConfirm.type === "person" && (
        <DeleteModal
          show={deleteConfirm.show}
          name={deleteConfirm.personnelName}
          entity="شخص"
          onConfirm={handleDeletePersonnel}
          onCancel={() =>
            setDeleteConfirm({
              show: false,
              personnelId: null,
              personnelName: "",
              type: "person",
            })
          }
        />
      )}
    </div>
  );

  // اگر embedded=false باشد، با Layout برگردان (برای استفاده مستقل)
  if (!embedded) {
    return (
      <Layout title="➕ مدیریت اشخاص" subtitle="ایجاد، ویرایش و حذف اشخاص در سیستم تشخیص چهره" showHeader showFooter={false}>
        {content}
      </Layout>
    );
  }

  return content;
});

EmployeesTab.displayName = "EmployeesTab";
export default EmployeesTab;
