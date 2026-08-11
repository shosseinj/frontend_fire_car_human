"use client";

import dynamic from "next/dynamic";
import React, { useMemo, useState, useEffect } from "react";
import AGGridTable from "../ui/AGGridTable";
import { useTheme } from "../../providers/ThemeProvider";
import { authFetch } from "@/app/providers/AuthProvider";
import { URLs } from "../../config/urls";
import { logFaceUrl, logVideoUrl } from "../../utils/logMedia";
import { compareDateTimeValues, formatBrowserLocalDateTime } from "../../utils/dateUtils";

const LogDetailModal = dynamic(() => import("../modals/LogDetailModal"), {
  ssr: false,
});

export type ReportData = {
  id: number;
  person: string;
  full_name: string | null;
  confidence: number | null;
  face_image_url: string | null;
  face_image_path?: string | null;
  face_thumbnail?: string | null;
  body_image_url?: string | null;
  body_image_path?: string | null;
  body_thumbnail?: string | null;
  full_frame_url?: string | null;
  full_frame_path?: string | null;
  image_url?: string | null;
  image_path?: string | null;
  video_url: string | null;
  video_path?: string | null;
  unknown_faces_path?: string | null;
  detection_time: string;
  jalali_detection_year?: number;
  jalali_detection_month?: number;
  jalali_detection_day?: number;
  access_granted?: boolean;
  room_id?: number;
  ref_img_id?: number;
  building_name?: string | null;
  section_name?: string | null;
  camera_name?: string | null;
};

interface AGReportTableProps {
  data: ReportData[];
  loading?: boolean;
  title?: string;
  error?: string;
  baseUrl?: string;
}

// Image Modal Component
const ImageModal = ({ logId, onClose, theme }: { logId: number; onClose: () => void; theme: string }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  useEffect(() => {
    const fetchImage = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const url = `${URLs.fastapi.api}/logs/${logId}/face`;
        const response = await authFetch(url, {
          method: "GET",
          headers: {
            Accept: "image/jpeg",
          },
        });

        if (response.ok) {
          const blob = await response.blob();
          const url = URL.createObjectURL(blob);
          setImageUrl(url);
        } else {
          setError("تصویر یافت نشد");
        }
      } catch (err) {
        setError("خطا در بارگذاری تصویر");
      } finally {
        setIsLoading(false);
      }
    };

    fetchImage();

    return () => {
      if (imageUrl) {
        URL.revokeObjectURL(imageUrl);
      }
    };
  }, [logId]);

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(0, 0, 0, 0.9)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
        direction: "ltr",
        cursor: "pointer",
      }}
      onClick={onClose}
    >
      <div
        style={{
          position: "relative",
          maxWidth: "90vw",
          maxHeight: "90vh",
          backgroundColor: "#fff",
          borderRadius: "12px",
          overflow: "hidden",
          boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {isLoading && (
          <div style={{ padding: "40px", textAlign: "center" }}>
            <div
              style={{
                width: "30px",
                height: "30px",
                border: `2px solid ${theme === "dark" ? "rgba(255, 255, 255, 0.2)" : "rgba(0, 0, 0, 0.1)"}`,
                borderTop: `2px solid ${theme === "dark" ? "var(--accent)" : "var(--accent)"}`,
                borderRadius: "50%",
                animation: "spin 1s linear infinite",
                margin: "0 auto 12px auto",
              }}
            />
            <p>در حال بارگذاری تصویر...</p>
          </div>
        )}
        {error && (
          <div style={{ padding: "40px", textAlign: "center", color: "red" }}>
            <p>خطا: {error}</p>
          </div>
        )}
        {!isLoading && !error && imageUrl && (
          <img
            src={imageUrl}
            alt="face"
            decoding="async"
            style={{
              maxWidth: "100%",
              maxHeight: "90vh",
              display: "block",
              objectFit: "contain",
            }}
          />
        )}
      </div>
    </div>
  );
};

// Video Modal Component
const VideoModal = ({ logId, onClose, theme }: { logId: number; onClose: () => void; theme: string }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);

  useEffect(() => {
    const fetchVideo = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const url = `${URLs.fastapi.api}/logs/${logId}/video`;
        const response = await authFetch(url, {
          method: "GET",
          headers: {
            Accept: "video/mp4",
          },
        });

        if (response.ok) {
          const blob = await response.blob();
          const url = URL.createObjectURL(blob);
          setVideoUrl(url);
        } else {
          setError("ویدئو یافت نشد");
        }
      } catch (err) {
        setError("خطا در بارگذاری ویدئو");
      } finally {
        setIsLoading(false);
      }
    };

    fetchVideo();

    return () => {
      if (videoUrl) {
        URL.revokeObjectURL(videoUrl);
      }
    };
  }, [logId]);

  const getDownloadUrl = () => logVideoUrl({ id: logId });

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(0, 0, 0, 0.9)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
        direction: "ltr",
      }}
      onClick={onClose}
    >
      <div
        style={{
          position: "relative",
          width: "80%",
          maxWidth: "800px",
          backgroundColor: "#000",
          borderRadius: "12px",
          overflow: "hidden",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          style={{
            position: "absolute",
            top: "10px",
            right: "10px",
            background: "rgba(0, 0, 0, 0.5)",
            border: "none",
            borderRadius: "50%",
            width: "36px",
            height: "36px",
            fontSize: "1.25rem",
            cursor: "pointer",
            color: "#fff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1,
            transition: "background 0.2s ease",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "rgba(0, 0, 0, 0.8)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "rgba(0, 0, 0, 0.5)";
          }}
        >
          ✕
        </button>
        {isLoading && (
          <div style={{ padding: "40px", textAlign: "center" }}>
            <div
              style={{
                width: "30px",
                height: "30px",
                border: "2px solid rgba(255, 255, 255, 0.2)",
                borderTop: "2px solid #fff",
                borderRadius: "50%",
                animation: "spin 1s linear infinite",
                margin: "0 auto 12px auto",
              }}
            />
            <p style={{ color: "white" }}>در حال بارگذاری ویدئو...</p>
          </div>
        )}
        {error && (
          <div style={{ padding: "40px", textAlign: "center", color: "red" }}>
            <p>خطا: {error}</p>
            <p style={{ fontSize: "var(--app-font-size-sm)", marginTop: "8px", color: "white" }}>برای مشاهده ویدئو، روی دکمه دانلود کلیک کنید</p>
            <a
              href={getDownloadUrl() ?? undefined}
              download={`video_${logId}.mp4`}
              style={{
                display: "inline-block",
                marginTop: "12px",
                padding: "8px 16px",
                backgroundColor: "var(--accent)",
                color: "white",
                textDecoration: "none",
                borderRadius: "6px",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              📥 دانلود ویدئو
            </a>
          </div>
        )}
        {!isLoading && !error && videoUrl && (
          <video
            controls
            style={{
              width: "100%",
              height: "auto",
              display: "block",
            }}
          >
            <source src={videoUrl} type="video/mp4" />
            مرورگر شما از پخش ویدئو پشتیبانی نمی‌کند.
            <a href={videoUrl} download={`video_${logId}.mp4`}>
              دانلود ویدئو
            </a>
          </video>
        )}
      </div>
    </div>
  );
};

const AGReportTable: React.FC<AGReportTableProps> = ({ data, loading = false, title = "گزارش", error = "" }) => {
  const { theme } = useTheme();
  const [selectedLogForDetails, setSelectedLogForDetails] = useState<ReportData | null>(null);
  const [detailInitialFocus, setDetailInitialFocus] = useState<"face" | "body">("face");

  const rowData = useMemo(() => data, [data]);
  const dataById = useMemo(() => new Map(data.map((item) => [item.id, item] as const)), [data]);

  useEffect(() => {
    const handleIconClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;

      const faceThumb = target.closest(".ag-report-face-thumb");
      if (faceThumb) {
        const detectionId = faceThumb.getAttribute("data-id");
        if (detectionId) {
          e.preventDefault();
          e.stopPropagation();
          const log = dataById.get(Number.parseInt(detectionId, 10));
          if (log) {
            setDetailInitialFocus("body");
            setSelectedLogForDetails(log);
          }
        }
        return;
      }

      const detailIcon = target.closest(".ag-report-detail-btn");
      if (detailIcon) {
        const detectionId = detailIcon.getAttribute("data-id");
        if (detectionId) {
          e.preventDefault();
          e.stopPropagation();
          const log = dataById.get(Number.parseInt(detectionId, 10));
          if (log) {
            setDetailInitialFocus("face");
            setSelectedLogForDetails(log);
          }
        }
        return;
      }
    };

    document.addEventListener("click", handleIconClick);
    return () => {
      document.removeEventListener("click", handleIconClick);
    };
  }, [dataById]);

  const columnDefs = useMemo(
    () => [
      {
        field: "person",
        headerName: "کد ملی",
        width: 140,
        filter: true,
        sortable: true,
        valueFormatter: (params: any) => {
          if (!params.value) return "---";
          return params.value === "Unknown" || params.value?.startsWith("Unknown") ? "مهمان/ناشناس" : params.value;
        },
      },
      {
        field: "full_name",
        headerName: "نام و نام خانوادگی",
        width: 180,
        filter: true,
        sortable: true,
        valueFormatter: (params: any) => {
          return params.value || "---";
        },
      },
      {
        field: "building_name",
        headerName: "ساختمان",
        width: 150,
        filter: true,
        sortable: true,
        valueFormatter: (params: any) => {
          return params.value || "---";
        },
      },
      {
        field: "section_name",
        headerName: "بخش",
        width: 150,
        filter: true,
        sortable: true,
        valueFormatter: (params: any) => {
          return params.value || "---";
        },
      },
      {
        field: "camera_name",
        headerName: "دوربین",
        width: 150,
        filter: true,
        sortable: true,
        valueFormatter: (params: any) => {
          return params.value || "---";
        },
      },
      {
        field: "confidence",
        headerName: "سطح اعتماد",
        fieldType: "number",
        width: 130,
        filter: true,
        sortable: true,
        valueFormatter: (params: any) => {
          if (params.value == null) return "نامشخص";
          return `${(Number(params.value) * 100).toFixed(1)}%`;
        },
        cellStyle: (params: any) => {
          const confidence = params.value;
          if (confidence === null) return { color: "#94a3b8", fontWeight: "500" };
          let color = "#ef4444";
          if (confidence > 0.7) color = "#22c55e";
          else if (confidence > 0.4) color = "#eab308";
          return { color, fontWeight: "700" };
        },
      },
      {
        field: "log_type",
        headerName: "نوع لاگ",
        width: 130,
        filter: true,
        sortable: true,
        valueFormatter: (params: any) => {
          if (!params.value) return "—";
          const types: Record<string, string> = {
            face_detection: "تشخیص چهره",
            access_granted: "ورود موفق",
            access_denied: "ورود ناموفق",
            unknown: "ناشناس",
          };
          return types[params.value] || params.value;
        },
        cellStyle: (params: any) => {
          const val = params.value;
          if (val === "access_grated" || val === "face_detection") return { color: "#22c55e", fontWeight: "600" };
          if (val === "access_denied") return { color: "#ef4444", fontWeight: "600" };
          return { color: "#94a3b8" };
        },
      },
      {
        field: "detection_time",
        headerName: "تاریخ و زمان تشخیص",
        width: 200,
        filter: true,
        sortable: true,
        comparator: compareDateTimeValues,
        valueFormatter: (params: any) =>
          formatBrowserLocalDateTime(params.value, {
            placeholder: "---",
            options: {
              year: "numeric",
              month: "2-digit",
              day: "2-digit",
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            },
          }),
      },
      {
        field: "face_image_url",
        headerName: "چهره",
        width: 110,
        filter: false,
        sortable: false,
        cellRenderer: (params: any) => {
          const log = params.data as ReportData;
          const thumb = logFaceUrl(log);
          return `
            <button class="ag-report-face-thumb" data-id="${log.id}" style="width:100%;height:100%;min-height:44px;border:0;background:transparent;display:flex;align-items:center;justify-content:center;cursor:${thumb ? "pointer" : "default"};padding:4px" title="نمایش تصویر بدن / فریم کامل">
              ${thumb ? `<img src="${thumb}" alt="تصویر چهره" loading="lazy" decoding="async" style="width:42px;height:42px;border-radius:10px;object-fit:cover;border:1px solid var(--app-border);box-shadow:0 2px 8px rgba(0,0,0,.12)" />` : `<span style="color:var(--app-muted);font-size: var(--app-font-size-xs)">بدون تصویر</span>`}
            </button>
          `;
        },
      },
      {
        field: "id",
        headerName: "جزئیات",
        width: 105,
        filter: false,
        sortable: false,
        cellRenderer: (params: any) => {
          const detectionId = params.value;
          return `
            <div style="display:flex;align-items:center;justify-content:center;height:100%;width:100%;padding:4px;">
              <button class="ag-report-detail-btn" data-id="${detectionId}" style="border:1px solid rgba(var(--accent-rgb),.24);border-radius:9px;background:rgba(var(--accent-rgb),.14);color:var(--accent);padding:5px 10px;font-size: var(--app-font-size-2xs);font-weight:700;cursor:pointer;">جزئیات</button>
            </div>
          `;
        },
      },
    ],
    [],
  );

  return (
    <>
      <style>
        {`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}
      </style>

      <AGGridTable
        rowData={rowData}
        columnDefs={columnDefs}
        getRowId={(row: ReportData) => row.id}
        title={title}
        loading={loading}
        rowCount={data.length}
        height="100%"
        enableFilter={true}
        enableSorting={true}
        enablePagination={true}
        paginationPageSize={20}
        showSearch={true}
        searchPlaceholder="جستجو در کد ملی، نام، ساختمان، بخش، دوربین..."
        error={error}
      />

      {selectedLogForDetails && (
        <LogDetailModal
          isOpen
          log={selectedLogForDetails}
          initialFocus={detailInitialFocus}
          onClose={() => setSelectedLogForDetails(null)}
          title={detailInitialFocus === "body" ? "تصویر بدن و جزئیات لاگ" : "جزئیات کامل لاگ"}
        />
      )}
    </>
  );
};

export default AGReportTable;
