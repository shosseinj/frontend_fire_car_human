"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { GridReadyEvent } from "ag-grid-community";
import AGGridTable from "../ui/ag-grid-table";
import type { AGGridColumn } from "../ui/ag-grid-table/types";
import styles from "./AppModal.module.css";
import { authFetch } from "@/app/providers/AuthProvider";
import { useTheme } from "@/app/providers/ThemeProvider";
import { URLs } from "@/app/config/urls";

type ShiftPersonnelModalProps = {
  isOpen: boolean;
  onClose: () => void;
  shiftId: number;
  shiftName: string;
};

type PersonnelInShift = {
  personnel_id: number;
  full_name: string;
  national_code: string;
  department_name: string;
  degree: string;
};

export default function ShiftPersonnelModal({
  isOpen,
  onClose,
  shiftId,
  shiftName,
}: ShiftPersonnelModalProps) {
  const { theme } = useTheme();
  const [personnel, setPersonnel] = useState<PersonnelInShift[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchPersonnel = useCallback(async () => {
    if (!shiftId) return;

    setLoading(true);
    setError("");

    try {
      const response = await authFetch(
        `${URLs.fastapi.api}/shifts/${shiftId}/personnel`,
        { cache: "no-store" },
      );

      if (!response.ok) {
        throw new Error("خطا در دریافت لیست پرسنل");
      }

      const data: unknown = await response.json();
      setPersonnel(Array.isArray(data) ? (data as PersonnelInShift[]) : []);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "خطا در دریافت اطلاعات",
      );
      setPersonnel([]);
    } finally {
      setLoading(false);
    }
  }, [shiftId]);

  useEffect(() => {
    if (!isOpen || !shiftId) return;

    const timeoutId = window.setTimeout(() => {
      void fetchPersonnel();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [fetchPersonnel, isOpen, shiftId]);

  const columns = useMemo<AGGridColumn<PersonnelInShift>[]>(
    () => [
      {
        field: "personnel_id",
        headerName: "شناسه پرسنل",
        width: 125,
        minWidth: 115,
        filter: true,
        sortable: true,
      },
      {
        field: "full_name",
        headerName: "نام و نام خانوادگی",
        minWidth: 230,
        flex: 1,
        filter: true,
        sortable: true,
      },
      {
        field: "national_code",
        headerName: "کد ملی",
        width: 155,
        minWidth: 140,
        filter: true,
        sortable: true,
        cellStyle: {
          direction: "ltr",
          textAlign: "center",
        },
      },
      {
        field: "department_name",
        headerName: "بخش",
        minWidth: 190,
        flex: 1,
        filter: true,
        sortable: true,
        valueFormatter: (params) => params.value || "بدون بخش",
      },
      {
        field: "degree",
        headerName: "مدرک",
        width: 165,
        minWidth: 145,
        filter: true,
        sortable: true,
        valueFormatter: (params) => params.value || "بدون مدرک",
      },
    ],
    [],
  );

  const handleGridReady = useCallback(
    (event: GridReadyEvent<PersonnelInShift>) => {
      window.setTimeout(() => {
        event.api.sizeColumnsToFit();
      }, 100);
    },
    [],
  );

  if (!isOpen) return null;

  return (
    <div
      className={styles.overlay}
      role="presentation"
      onMouseDown={onClose}
      style={{
        padding: "clamp(10px, 1.5vw, 22px)",
      }}
    >
      <section
        className={`${styles.modalCard} ${styles.modalLarge} app-modal-card`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="shift-personnel-title"
        onMouseDown={(event) => event.stopPropagation()}
        style={{
          width: "min(98vw, 1780px)",
          maxWidth: "98vw",
          height: "min(94vh, 1080px)",
          maxHeight: "94vh",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        <header
          className={styles.header}
          style={{
            flex: "0 0 auto",
            paddingInline: "clamp(18px, 2vw, 30px)",
          }}
        >
          <div className={styles.headerCopy}>
            <span className={styles.eyebrow}>پرسنل شیفت</span>

            <h2 id="shift-personnel-title" className={styles.title}>
              {shiftName}
            </h2>

            <p className={styles.description}>
              فقط پرسنل اختصاص‌داده‌شده به این شیفت نمایش داده می‌شوند.
            </p>
          </div>

          <button
            type="button"
            className={styles.closeButton}
            onClick={onClose}
            aria-label="بستن"
          >
            ×
          </button>
        </header>

        <div
          className={styles.body}
          style={{
            flex: "1 1 auto",
            display: "flex",
            flexDirection: "column",
            minHeight: 0,
            overflow: "hidden",
            padding: "clamp(14px, 1.7vw, 24px)",
          }}
        >
          {error && (
            <div
              className={styles.errorState}
              role="alert"
              style={{
                flex: "0 0 auto",
                marginBottom: "14px",
              }}
            >
              {error}
            </div>
          )}

          <div
            style={{
              flex: "1 1 auto",
              width: "100%",
              minHeight: 0,
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            <AGGridTable<PersonnelInShift>
              data={personnel}
              columns={columns}
              title=""
              loading={loading}
              lang="fa"
              withPagination={true}
              pageSize={20}
              pageSizeOptions={[10, 20, 50, 100]}
              withSearch={true}
              withExcelExport={false}
              withCsvExport={false}
              withRefresh={false}
              withColumnFit={false}
              withSidebar={false}
              withGrouping={false}
              withPivot={false}
              withSavedViews={false}
              withSelection={false}
              withStats={false}
              rowHeight={46}
              headerHeight={42}
              minGridHeight={560}
              className="h-full min-h-0"
              onGridReady={handleGridReady}
              storageKey={`shift-${shiftId}-personnel-table-search-only-v2`}
              autoPersistColumnState={false}
              autoRestoreColumnState={false}
              persistQuickFilter={false}
              themeMode={theme === "dark" ? "dark" : "light"}
              visualDensity="compact"
              designVariant="minimal"
              getRowId={(row) => row.personnel_id}
            />
          </div>
        </div>

        <footer
          className={styles.footer}
          style={{
            flex: "0 0 auto",
            paddingInline: "clamp(18px, 2vw, 30px)",
          }}
        >
          <button
            type="button"
            className={styles.secondaryAction}
            onClick={onClose}
          >
            بستن
          </button>
        </footer>
      </section>
    </div>
  );
}