// src/app/create-person/page.tsx

"use client";

import dynamic from "next/dynamic";
import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import Layout from "../components/layout/Layout";
import AGGridTable from "../components/ui/ag-grid-table";
import { TableActionButton } from "../components/ui/TableActionButton";
import { AGGridColumn } from "../components/ui/ag-grid-table/types";
import type { AGGridServerSideFetch } from "../components/ui/ag-grid-table/serverSideData";
import { buildUrl, URLs } from "../config/urls";
import { useTheme } from "../providers/ThemeProvider";
import { authFetch, useAuth } from "../providers/AuthProvider";
import { canCreatePersonnel, canDeletePersonnel, canEditPersonnel, canManageApplication, canReadApplication, canReadPersonnel } from "../utils/permissions";
import { alertSuccess, confirmApp, toastError, toastSuccess } from "../utils/alerts";
import { formatBrowserLocalDateTime } from "../utils/dateUtils";
import { normalizeApiPage } from "../utils/apiResponse";
import { PERSONNEL_APPEND_IMAGE_FIELD, PERSONNEL_CREATE_IMAGE_FIELD } from "../utils/personnelMultipart";

const ImageModal = dynamic(() => import("../components/modals/ImageModal"), {
  ssr: false,
});

const ImportModal = dynamic(() => import("../components/modals/ImportModal"), {
  ssr: false,
});

const PersonModal = dynamic(() => import("../components/modals/PersonModal"), {
  ssr: false,
});

// Types matching FastAPI backend
type Personnel = {
  id: number;
  fname: string;
  lname: string;
  national_code: string;
  employee_type: string;
  employee_type_id: number;
  department_id?: number | null;
  department_name?: string | null;
  department: Department | null;
  created_at_jalali: string;
  degree?: string | null;
  shift_id?: number | null;
  shift_name?: string | null;
  shift_start_date?: string | null;
  shift_end_date?: string | null;
};

type PersonnelImage = {
  id: number;
  image_base64: string;
  is_primary?: boolean;
  personnel_id: number;
  uploaded_at: string;
};

type PersonnelWithImages = {
  id: number;
  fname: string;
  lname: string;
  national_code: string;
  employee_type: string;
  employee_type_id: number;
  department: Department | null;
  department_name?: string | null;
  created_at_jalali: string;
  images: PersonnelImage[];
  degree?: string | null;
  shift_id?: number | null;
  shift_name?: string | null;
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
  if (typeof value !== "string" || !value.trim()) return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

const readResponseError = async (response: Response, fallback: string): Promise<string> => {
  const payload: unknown = await response.json().catch(() => null);
  if (!payload || typeof payload !== "object") return fallback;
  const detail = (payload as { detail?: unknown }).detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    const messages = detail.flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const message = (item as { msg?: unknown }).msg;
      return typeof message === "string" ? [message] : [];
    });
    if (messages.length) return messages.join("، ");
  }
  return fallback;
};

// Helper function to get Persian label for employee type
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

// Helper function to get icon and color for employee type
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
      color: "#a855f7",
      bgColor: "rgba(168, 85, 247, 0.15)",
    },
    employee: {
      icon: "👨‍💼",
      color: "#3b82f6",
      bgColor: "rgba(59, 130, 246, 0.15)",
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

export default function CreatePersonPage() {
  const router = useRouter();
  const { theme } = useTheme();
  const { user } = useAuth();
  const canCreate = canCreatePersonnel(user);
  const canRead = canReadPersonnel(user);
  const canEdit = canEditPersonnel(user);
  const canDelete = canDeletePersonnel(user);
  const canManageImages = canManageApplication(user);
  const canViewImages = canReadApplication(user);
  const canImport = canManageApplication(user);

  // State for personnel data
  const [personnel, setPersonnel] = useState<Personnel[]>([]);
  const [totalPersonnel, setTotalPersonnel] = useState(0);
  const [serverSideRefreshKey, setServerSideRefreshKey] = useState(0);
  const personnelById = useMemo(() => new Map(personnel.map((person: Personnel) => [person.id, person] as const)), [personnel]);
  const [loading, setLoading] = useState(false);

  // Modal state
  const [isPersonModalOpen, setIsPersonModalOpen] = useState(false);
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [selectedPersonnel, setSelectedPersonnel] = useState<PersonnelWithImages | null>(null);
  const [editingPerson, setEditingPerson] = useState<Personnel | null>(null);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const BASE_URL = URLs.fastapi.api;

  // Server-paginated personnel list
  const fetchPersonnel = useCallback<AGGridServerSideFetch<Personnel>>(async (request) => {
    const isDerivedRequest = request.purpose === "derived-cache";
    if (!canRead) {
      if (!isDerivedRequest) {
        setPersonnel([]);
        setTotalPersonnel(0);
        setLoading(false);
      }
      return { rows: [], totalRows: 0, meta: { totalRowsExact: true } };
    }
    try {
      if (!isDerivedRequest) setLoading(true);
      const response = await authFetch(
        buildUrl(`${URLs.fastapi.personnel}/`, {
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
      const page = normalizeApiPage<Personnel>(response, await response.json());
      if (!isDerivedRequest) {
        setPersonnel(page.items);
        setTotalPersonnel(page.total);
      }
      return { rows: page.items, totalRows: page.total, meta: { totalRowsExact: page.totalKnown } };
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") throw error;
      if (!isDerivedRequest) {
        console.error("Error fetching personnel:", error);
        toastError("خطا در دریافت لیست افراد", "خطا");
      }
      throw error;
    } finally {
      if (!isDerivedRequest && !request.signal?.aborted) setLoading(false);
    }
  }, [canRead]);

  const refreshPersonnel = useCallback(async () => {
    setServerSideRefreshKey((current) => current + 1);
  }, []);

  // Fetch single personnel with images
  const fetchPersonnelWithImages = async (id: number) => {
    try {
      const [personResponse, imagesResponse] = await Promise.all([authFetch(`${URLs.fastapi.personnel}/${id}`, { method: "GET" }), authFetch(URLs.fastapi.personnelImagesReadOnly(id), { method: "GET" })]);

      if (!personResponse.ok) {
        throw new Error(`HTTP error! status: ${personResponse.status}`);
      }
      if (!imagesResponse.ok) {
        throw new Error(`HTTP error! status: ${imagesResponse.status}`);
      }

      const [personData, images] = await Promise.all([personResponse.json(), imagesResponse.json()]);
      setSelectedPersonnel({ ...personData, images: Array.isArray(images) ? images : [] });
      setIsImageModalOpen(true);
    } catch (error) {
      console.error("Error fetching personnel with images:", error);
      toastError("خطا در دریافت تصاویر", "خطا");
    }
  };

  const handleImportSuccess = () => {
    void refreshPersonnel();
    toastSuccess("لیست اشخاص با موفقیت به‌روزرسانی شد!");
  };

  // Handle create personnel
  const handleCreatePersonnel = async (formData: FormData) => {
    if (!canCreate) throw new Error("شما مجوز ایجاد پرسنل را ندارید.");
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

      const result = await response.json();
      await refreshPersonnel();
      return result;
    } catch (error) {
      console.error("Error creating personnel:", error);
      toastError(error instanceof Error ? error.message : "خطا در ایجاد شخص", "خطا");
      throw error;
    }
  };

  // Handle update personnel
  const handleUpdatePersonnel = async (formData: FormData) => {
    if (!canEdit) throw new Error("شما مجوز ویرایش پرسنل را ندارید.");
    if (!editingPerson) return;
    try {
      const fname = String(formData.get("fname") ?? "").trim();
      const lname = String(formData.get("lname") ?? "").trim();
      const nationalCode = String(formData.get("national_code") ?? "").trim();
      const employeeTypeId = parseNullableId(formData.get("employee_type_id"));
      const degree = String(formData.get("degree") ?? "").trim();
      const departmentId = parseNullableId(formData.get("department_id"));

      if (!fname || !lname || !nationalCode) {
        throw new Error("فیلدهای نام، نام خانوادگی و کد ملی الزامی هستند");
      }
      if (employeeTypeId === null) {
        throw new Error("انتخاب نوع افراد الزامی است");
      }

      const response = await authFetch(`${BASE_URL}/personnel/${editingPerson.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fname,
          lname,
          national_code: nationalCode,
          employee_type_id: employeeTypeId,
          department_id: departmentId,
          degree,
        }),
      });

      if (!response.ok) {
        throw new Error(await readResponseError(response, `HTTP error! status: ${response.status}`));
      }

      setIsPersonModalOpen(false);
      setEditingPerson(null);
      await refreshPersonnel();
      await alertSuccess("شخص با موفقیت به‌روزرسانی شد!", "ویرایش موفق");
    } catch (error) {
      console.error("Error updating personnel:", error);
      toastError(error instanceof Error ? error.message : "خطا در به‌روزرسانی شخص", "خطا");
      throw error;
    }
  };

  // Handle delete personnel
  const handleDeletePersonnel = async (personId: number, personnelName: string) => {
    if (!canDelete) return;
    const confirmed = await confirmApp(`آیا از حذف شخص "${personnelName}" اطمینان دارید؟`, "تأیید حذف شخص");
    if (!confirmed) return;

    try {
      const response = await authFetch(`${BASE_URL}/personnel/${personId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || `HTTP error! status: ${response.status}`);
      }

      void refreshPersonnel();
      await alertSuccess(`شخص "${personnelName}" با موفقیت حذف شد!`, "حذف موفق");
    } catch (error) {
      console.error("Error deleting personnel:", error);
      toastError(error instanceof Error ? error.message : "خطا در حذف شخص", "خطا");
    }
  };

  // Handle delete image
  const handleDeleteImage = async (imageId: number) => {
    if (!canManageImages) return;
    const confirmed = await confirmApp("آیا از حذف این تصویر اطمینان دارید؟", "تأیید حذف تصویر");
    if (!confirmed) return;

    try {
      const response = await authFetch(URLs.fastapi.personnelImage(imageId), {
        method: "DELETE",
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || `HTTP error! status: ${response.status}`);
      }

      if (selectedPersonnel) {
        await fetchPersonnelWithImages(selectedPersonnel.id);
      }

      await alertSuccess("تصویر با موفقیت حذف شد!", "حذف موفق");
    } catch (error) {
      console.error("Error deleting image:", error);
      toastError(error instanceof Error ? error.message : "خطا در حذف تصویر", "خطا");
    }
  };

  // Handle add images to existing personnel
  const handleAddImages = async (formData: FormData) => {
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

      const result = await response.json();
      console.log("Images added:", result);

      await fetchPersonnelWithImages(selectedPersonnel.id);
      toastSuccess("تصاویر با موفقیت اضافه شدند!");
    } catch (error) {
      console.error("Error adding images:", error);
      toastError(error instanceof Error ? error.message : "خطا در افزودن تصاویر", "خطا");
      throw error;
    }
  };

  // Open create modal
  const openCreateModal = () => {
    setModalMode("create");
    setEditingPerson(null);
    setIsPersonModalOpen(true);
  };

  // Open edit modal
  const openEditModal = (person: Personnel) => {
    setModalMode("edit");
    setEditingPerson(person);
    setIsPersonModalOpen(true);
  };

  // Open images modal
  const openImagesModal = (person: Personnel) => {
    fetchPersonnelWithImages(person.id);
  };

  // Open delete confirmation for personnel
  const openDeletePersonnelConfirm = (person: Personnel) => {
    void handleDeletePersonnel(person.id, `${person.fname} ${person.lname}`.trim());
  };

  // Open delete confirmation for image
  const openDeleteImageConfirm = (imageId: number) => {
    void handleDeleteImage(imageId);
  };

  // Column definitions for AG Grid (با استفاده از JSX به جای HTML string)
  const columns: AGGridColumn<Personnel>[] = [
    {
      field: "id",
      headerName: "شناسه",
      width: 80,
      filter: true,
      sortable: true,
    },
    {
      field: "fullName",
      headerName: "نام و نام خانوادگی",
      width: 200,
      filter: true,
      sortable: true,
      valueGetter: (params: any) => {
        const data = params.data as Personnel;
        return `${data.fname || ""} ${data.lname || ""}`.trim();
      },
    },
    {
      field: "national_code",
      headerName: "کد ملی",
      width: 120,
      filter: true,
      sortable: true,
    },
    {
      field: "employee_type",
      headerName: "نوع",
      width: 130,
      filter: true,
      sortable: true,
      cellRenderer: (params: any) => {
        const type = params.value;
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
      valueGetter: (params: any) => params.data.degree || "—",
    },
    {
      field: "department_name",
      headerName: "محل خدمت",
      width: 150,
      filter: true,
      sortable: true,
      valueGetter: (params: any) => {
        return params.data.department_name || params.data.department?.section_name || "—";
      },
    },
    {
      field: "shift_name",
      headerName: "شیفت",
      width: 150,
      filter: true,
      sortable: true,
      valueGetter: (params: any) => params.data.shift_name || "—",
    },
    {
      field: "images", // ✅ اضافه کردن field الزامی
      headerName: "تصاویر",
      width: 100,
      filter: false,
      sortable: false,
      cellRenderer: (params: any) => {
        const person = params.data as Personnel;
        if (!person) return null;
        if (!canViewImages) return <span style={{ color: "var(--text-muted)", fontSize: "var(--app-font-size-sm)" }}>—</span>;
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
                background: "rgba(168, 85, 247, 0.2)",
                border: "none",
                borderRadius: "4px",
                padding: "4px 8px",
                color: "#a855f7",
                cursor: "pointer",
                fontFamily: "var(--app-font-family)",
                fontSize: "var(--app-font-size-sm)",
              }}
            >
              🖼️ تصاویر
            </button>
          </div>
        );
      },
    },
    {
      field: "created_at_jalali",
      headerName: "تاریخ ایجاد",
      width: 150,
      filter: true,
      sortable: true,
      fieldType: "date",
      valueFormatter: (params: any) => formatBrowserLocalDateTime(params.value, { placeholder: "" }),
    },
    {
      field: "id",
      headerName: "عملیات",
      width: 112,
      filter: false,
      sortable: false,
      pinned: "left",
      cellRenderer: (params: any) => {
        const person = params.data as Personnel;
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
            {canEdit && <TableActionButton action="edit" className="edit-btn" data-person-id={person.id} />}
            {canDelete && <TableActionButton action="delete" className="delete-btn" data-person-id={person.id} data-person-name={`${person.fname || ""} ${person.lname || ""}`.trim()} />}
            {!canEdit && !canDelete && <span style={{ color: "var(--text-muted)", fontSize: "var(--app-font-size-sm)" }}>فقط مشاهده</span>}
          </div>
        );
      },
    },
  ];

  // Handle button clicks in grid
  useEffect(() => {
    const handleGridClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;

      if (canEdit && target.classList.contains("edit-btn")) {
        const personId = target.getAttribute("data-person-id");
        if (personId) {
          const person = personnelById.get(Number(personId));
          if (person) {
            openEditModal(person);
          }
        }
      }

      if (canDelete && target.classList.contains("delete-btn")) {
        const personId = target.getAttribute("data-person-id");
        const personName = target.getAttribute("data-person-name");
        if (personId && personName) {
          openDeletePersonnelConfirm({
            id: Number(personId),
            fname: personName.split(" ")[0] || "",
            lname: personName.split(" ").slice(1).join(" ") || "",
            national_code: "",
            employee_type: "نامشخص",
            employee_type_id: 0,
            department_id: null,
            department: null,
            created_at_jalali: "",
          });
        }
      }

      if (canViewImages && target.classList.contains("images-btn")) {
        const personId = target.getAttribute("data-person-id");
        if (personId) {
          const person = personnelById.get(Number(personId));
          if (person) {
            openImagesModal(person);
          }
        }
      }
    };

    document.addEventListener("click", handleGridClick);
    return () => document.removeEventListener("click", handleGridClick);
  }, [canDelete, canEdit, canViewImages, personnelById]);

  const isDark = theme === "dark";

  return (
    <Layout title="➕ مدیریت اشخاص" subtitle="ایجاد، ویرایش و حذف اشخاص در سیستم تشخیص چهره" showHeader={true} showFooter={true}>
      <style>
        {`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
          .hover-effect:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
          }
          .fade-in {
            animation: slideIn 0.3s ease-out;
          }
          @keyframes slideIn {
            from { opacity: 0; transform: translateY(-10px); }
            to { opacity: 1; transform: translateY(0); }
          }
        `}
      </style>

      <div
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
          <div
            style={{
              padding: "10px 12px",
              flex: 1,
              minHeight: 0,
              display: "flex",
              flexDirection: "column",
            }}
          >
            {/* Header */}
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
                    fontWeight: "700",
                    color: isDark ? "#00d4ff" : "#3b82f6",
                    margin: 0,
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <span>📋</span>
                  <span>لیست اشخاص</span>
                </h2>
                <p
                  style={{
                    fontSize: "0.85rem",
                    color: isDark ? "#94a3b8" : "#64748b",
                    marginTop: "4px",
                  }}
                >
                  مجموعاً {personnel.length} شخص در سیستم ثبت شده است
                </p>
              </div>

              <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                {canImport && <button
                  onClick={() => setIsImportModalOpen(true)}
                  className="hover-effect"
                  style={{
                    padding: "12px 24px",
                    background: "linear-gradient(135deg, #8b5cf6, #6d28d9)",
                    color: "white",
                    border: "none",
                    borderRadius: "10px",
                    cursor: "pointer",
                    fontWeight: "600",
                    fontSize: "0.95rem",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    transition: "all 0.3s ease",
                  }}
                >
                  <span>📊</span>
                  <span>وارد کردن از اکسل</span>
                </button>}

                {canCreate && <button
                  onClick={openCreateModal}
                  className="hover-effect"
                  style={{
                    padding: "12px 24px",
                    background: "linear-gradient(135deg, #10b981, #059669)",
                    color: "white",
                    border: "none",
                    borderRadius: "10px",
                    cursor: "pointer",
                    fontWeight: "600",
                    fontSize: "0.95rem",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    transition: "all 0.3s ease",
                  }}
                >
                  <span>➕</span>
                  <span>افزودن شخص جدید</span>
                </button>}
              </div>
            </div>

            {/* Info box */}
            <div
              style={{
                marginBottom: "6px",
                padding: "10px 16px",
                background: "rgba(59, 130, 246, 0.1)",
                border: "1px solid rgba(59, 130, 246, 0.2)",
                borderRadius: "12px",
                display: "flex",
                alignItems: "center",
                gap: "10px",
                fontSize: "var(--app-font-size-sm)",
                color: isDark ? "#60a5fa" : "#3b82f6",
                flexShrink: 0,
              }}
            >
              <span>ℹ️</span>
              <span>مدیریت اشخاص ثبت‌شده در سیستم. برای افزودن شخص جدید، روی دکمه "افزودن شخص جدید" کلیک کنید.</span>
            </div>

            {/* Grid */}
            <div
              style={{
                flex: 1,
                minHeight: 0,
                display: "flex",
                flexDirection: "column",
              }}
            >
              <AGGridTable<Personnel>
                data={personnel}
                columns={columns}
                getRowId={(row) => row.id}
                title=""
                loading={loading}
                lang="fa"
                withPagination={true}
                pageSize={20}
                rowModelType="serverSide"
                serverSideFetch={fetchPersonnel}
                serverSideOptions={{ pageSize: 20, maxPageSize: 1000 }}
                serverSideRefreshKey={serverSideRefreshKey}
                estimatedRowCount={totalPersonnel}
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
                rowHeight={42}
                headerHeight={34}
                className="flex-1 min-h-0"
                onRefresh={refreshPersonnel}
                storageKey="personnel-table"
                autoPersistColumnState={true}
                autoRestoreColumnState={true}
                themeMode={isDark ? "dark" : "light"}
                visualDensity="compact"
                designVariant="minimal"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Person Modal for Create/Edit */}
      {isPersonModalOpen && (
        <PersonModal
          isOpen={isPersonModalOpen}
          onClose={() => {
            setIsPersonModalOpen(false);
            setEditingPerson(null);
          }}
          onSubmit={async (formData: FormData) => {
            // Check if this is an "add images only" operation
            const isAddImagesOnly = formData.get("isAddImagesOnly") === "true";

            if (isAddImagesOnly) {
              await refreshPersonnel();
              const resultStr = formData.get("result");
              return resultStr ? JSON.parse(resultStr.toString()) : undefined;
            }

            // Otherwise, handle normal create/edit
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
                  department_id: editingPerson.department_id || null,
                  department_name: editingPerson.department_name || null,
                  created_at_jalali: editingPerson.created_at_jalali,
                  degree: editingPerson.degree || null,
                }
              : null
          }
        />
      )}

      {/* Image Modal for Viewing/Adding Images */}
      {selectedPersonnel && (
        <ImageModal
          isOpen={isImageModalOpen}
          onClose={() => {
            setIsImageModalOpen(false);
            setSelectedPersonnel(null);
          }}
          personnel={selectedPersonnel}
          onAddImages={handleAddImages}
          onDeleteImage={openDeleteImageConfirm}
          canAddImages={canManageImages}
          canDeleteImages={canManageImages}
          baseUrl={BASE_URL}
          onImageAdded={() => {
            // Refresh the personnel data to show new images
            if (selectedPersonnel) {
              fetchPersonnelWithImages(selectedPersonnel.id);
            }
          }}
        />
      )}

      {isImportModalOpen && canImport && <ImportModal isOpen onClose={() => setIsImportModalOpen(false)} onImportSuccess={handleImportSuccess} baseUrl={BASE_URL} updateExisting={false} skipInvalidRows={true} />}
    </Layout>
  );
}
