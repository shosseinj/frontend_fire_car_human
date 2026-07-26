"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Layout from "../../components/layout/Layout";
import VideoPlayer from "../../components/video/VideoPlayer";
import { URLs, buildUrl } from "../../config/urls";
import { authFetch } from "../../providers/AuthProvider";
import { readApiResponseError } from "../../utils/apiError";
import { toastError } from "../../utils/alerts";
import {
  formatLocalDateTime,
  formatNullableText,
  maskCameraUrl,
} from "../../utils/locationGrid";
import { parsePaginatedResponse } from "../../utils/locationApi";
import {
  parseSectionResponse,
  type SectionResponse,
} from "../../types/location";
import {
  getCameraSectionId,
  type CameraResponse,
} from "../../types/camera";
import { fetchCameraRecords } from "../../services/cameraApi";

type IconProps = {
  size?: number;
  className?: string;
};

const sourceTypeLabel = (value: CameraResponse["source_type"]): string =>
  value === "rtsp" ? "RTSP" : value === "usb" ? "USB" : "سایر";

function ArrowRightIcon({ size = 18, className }: IconProps) {
  return (
    <svg aria-hidden="true" className={className} fill="none" height={size} viewBox="0 0 24 24" width={size}>
      <path d="M19 12H5m0 0 6 6m-6-6 6-6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
    </svg>
  );
}

function CameraIcon({ size = 20, className }: IconProps) {
  return (
    <svg aria-hidden="true" className={className} fill="none" height={size} viewBox="0 0 24 24" width={size}>
      <path d="M14.5 6 13 4h-2L9.5 6H6a3 3 0 0 0-3 3v7a3 3 0 0 0 3 3h12a3 3 0 0 0 3-3V9a3 3 0 0 0-3-3h-3.5Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8" />
      <circle cx="12" cy="12.5" r="3.2" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function GridIcon({ size = 18, className }: IconProps) {
  return (
    <svg aria-hidden="true" className={className} fill="none" height={size} viewBox="0 0 24 24" width={size}>
      <rect height="6" rx="1.5" stroke="currentColor" strokeWidth="1.8" width="6" x="4" y="4" />
      <rect height="6" rx="1.5" stroke="currentColor" strokeWidth="1.8" width="6" x="14" y="4" />
      <rect height="6" rx="1.5" stroke="currentColor" strokeWidth="1.8" width="6" x="4" y="14" />
      <rect height="6" rx="1.5" stroke="currentColor" strokeWidth="1.8" width="6" x="14" y="14" />
    </svg>
  );
}

function LinkIcon({ size = 18, className }: IconProps) {
  return (
    <svg aria-hidden="true" className={className} fill="none" height={size} viewBox="0 0 24 24" width={size}>
      <path d="M9.5 14.5 14.5 9.5" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
      <path d="m7.8 16.2-1.1 1.1a3.54 3.54 0 1 1-5-5l3.1-3.1a3.54 3.54 0 0 1 5 0" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" transform="translate(3 0)" />
      <path d="m16.2 7.8 1.1-1.1a3.54 3.54 0 1 1 5 5l-3.1 3.1a3.54 3.54 0 0 1-5 0" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" transform="translate(-3 0)" />
    </svg>
  );
}

function MonitorIcon({ size = 18, className }: IconProps) {
  return (
    <svg aria-hidden="true" className={className} fill="none" height={size} viewBox="0 0 24 24" width={size}>
      <rect height="13" rx="2.5" stroke="currentColor" strokeWidth="1.8" width="18" x="3" y="4" />
      <path d="M8 21h8M12 17v4" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
    </svg>
  );
}

function CalendarIcon({ size = 18, className }: IconProps) {
  return (
    <svg aria-hidden="true" className={className} fill="none" height={size} viewBox="0 0 24 24" width={size}>
      <rect height="17" rx="2.5" stroke="currentColor" strokeWidth="1.8" width="18" x="3" y="4" />
      <path d="M7 2v4m10-4v4M3 9h18" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
    </svg>
  );
}

function ClockIcon({ size = 18, className }: IconProps) {
  return (
    <svg aria-hidden="true" className={className} fill="none" height={size} viewBox="0 0 24 24" width={size}>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 7v5l3 2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );
}

function PencilIcon({ size = 18, className }: IconProps) {
  return (
    <svg aria-hidden="true" className={className} fill="none" height={size} viewBox="0 0 24 24" width={size}>
      <path d="m14.7 5.3 4 4M5 19l3.6-.8L19 7.8a2.12 2.12 0 0 0-3-3L5.8 15.2 5 19Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );
}

function TrashIcon({ size = 18, className }: IconProps) {
  return (
    <svg aria-hidden="true" className={className} fill="none" height={size} viewBox="0 0 24 24" width={size}>
      <path d="M4 7h16M9 3h6l1 4H8l1-4Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
      <path d="m7 7 1 14h8l1-14M10 11v6m4-6v6" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
    </svg>
  );
}

export default function CameraDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const cameraId = Number(decodeURIComponent(params.id));

  const [camera, setCamera] = useState<CameraResponse | null>(null);
  const [sections, setSections] = useState<SectionResponse[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchCamera = useCallback(async () => {
    setLoading(true);
    try {
      if (!Number.isInteger(cameraId) || cameraId <= 0) {
        throw new Error("شناسه دوربین معتبر نیست");
      }

      const [cameraRows, sectionResponse] = await Promise.all([
        fetchCameraRecords({ cache: "no-store" }),
        authFetch(
          buildUrl(`${URLs.fastapi.sections}/`, {
            skip: 0,
            limit: 1000,
          }),
        ),
      ]);

      if (!sectionResponse.ok) {
        throw await readApiResponseError(sectionResponse, "خطا در دریافت بخش‌ها");
      }

      const sectionPayload: unknown = await sectionResponse.json();
      const parsedCamera = cameraRows.find((item) => item.id === cameraId) ?? null;

      if (!parsedCamera) {
        throw new Error("دوربین یافت نشد");
      }

      setCamera(parsedCamera);
      setSections(parsePaginatedResponse(sectionPayload, parseSectionResponse).items);
    } catch (error) {
      setCamera(null);
      toastError(error instanceof Error ? error.message : "خطا در دریافت دوربین", "خطا");
    } finally {
      setLoading(false);
    }
  }, [cameraId]);

  useEffect(() => {
    void fetchCamera();
  }, [fetchCamera]);

  useEffect(() => {
    const previousBodyOverflow = document.body.style.overflow;
    const previousHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousHtmlOverflow;
    };
  }, []);

  const sectionName = useMemo(() => {
    const sectionId = getCameraSectionId(camera);
    if (!sectionId) return "—";
    return sections.find((section) => section.id === sectionId)?.name ?? `بخش ${sectionId}`;
  }, [camera, sections]);

  const isOnline = true;

  return (
    <Layout title="جزئیات دوربین" subtitle={camera?.name ?? String(cameraId)}>
      <section className="camera-page" dir="rtl">
        <header className="page-header">
          <div className="page-header__main">
            <button aria-label="بازگشت" className="back-button" onClick={() => router.back()} type="button">
              <ArrowRightIcon size={20} />
            </button>
            <div className="page-header__copy">
              <span>مرکز مانیتورینگ</span>
              <h1>{camera?.name ?? "جزئیات دوربین"}</h1>
            </div>
          </div>

          {camera && (
            <div className="badges">
              <div className={`badge ${isOnline ? "badge--online" : "badge--offline"}`}>
                <span className="dot dot--pulse" />
                {isOnline ? "آنلاین" : "آفلاین"}
              </div>
              <div className="badge badge--id">
                <span>شناسه:</span>
                <strong>#{camera.id}</strong>
              </div>
            </div>
          )}
        </header>

        {loading ? (
          <div className="state-card" role="status">
            <div className="loader-ring" />
            <strong>در حال دریافت اطلاعات</strong>
            <span>لطفاً چند لحظه صبر کنید...</span>
          </div>
        ) : !camera ? (
          <div className="state-card state-card--error">
            <div className="state-card__icon">
              <CameraIcon size={32} />
            </div>
            <strong>دوربین موردنظر پیدا نشد</strong>
            <span>شناسه دوربین یا سطح دسترسی خود را بررسی کنید.</span>
            <button className="btn btn--outline" onClick={() => router.back()} type="button">
              بازگشت به صفحه قبل
            </button>
          </div>
        ) : (
          <main className="workspace">
            <article className="viewer-card">
              <header className="viewer-card__header">
                <div className="viewer-title">
                  <div className="viewer-title__icon">
                    <CameraIcon size={20} />
                  </div>
                  <div>
                    <span>پخش زنده</span>
                    <strong>{camera.name}</strong>
                  </div>
                </div>
                <div className="viewer-meta">
                  <span>{sourceTypeLabel(camera.source_type)}</span>
                  <span>{camera.frame_width} × {camera.frame_height}</span>
                </div>
              </header>

              <div className="video-stage">
                <VideoPlayer cameraId={camera.source_id} title={camera.name} />
                <div className="live-badge">
                  <span className="dot" />
                  پخش زنده
                </div>
              </div>

              <footer className="viewer-card__footer">
                <div className="viewer-stat">
                  <span>شماره دوربین</span>
                  <strong>{formatNullableText(camera.camera_number)}</strong>
                </div>
                <div className="viewer-stat">
                  <span>بخش سازمانی</span>
                  <strong>{formatNullableText(sectionName)}</strong>
                </div>
                <div className="viewer-stat viewer-stat--success">
                  <span>وضعیت سرویس</span>
                  <strong>{isOnline ? "فعال و در دسترس" : "غیرفعال"}</strong>
                </div>
              </footer>
            </article>

            <aside className="details-column">
              <section className="detail-section">
                <div className="section-title">
                  <div className="section-title__icon">
                    <CameraIcon size={18} />
                  </div>
                  <div>
                    <span>مشخصات</span>
                    <strong>اطلاعات اصلی</strong>
                  </div>
                </div>

                <div className="camera-identity">
                  <div className="camera-identity__avatar">
                    <CameraIcon size={24} />
                    <span className={`status-dot ${isOnline ? "is-online" : "is-offline"}`} />
                  </div>
                  <div className="camera-identity__copy">
                    <h2>{camera.name}</h2>
                    <p>دوربین شماره {formatNullableText(camera.camera_number)}</p>
                  </div>
                </div>
              </section>

              <section className="detail-section">
                <div className="section-title">
                  <div className="section-title__icon">
                    <MonitorIcon size={18} />
                  </div>
                  <div>
                    <span>فنی</span>
                    <strong>اتصال و تصویر</strong>
                  </div>
                </div>

                <div className="info-grid">
                  <div className="info-item">
                    <div className="info-item__icon"><LinkIcon size={18} /></div>
                    <div className="info-item__copy">
                      <span>آدرس منبع</span>
                      <strong title={maskCameraUrl(camera.source_uri)}>{formatNullableText(maskCameraUrl(camera.source_uri))}</strong>
                    </div>
                  </div>
                  <div className="info-item">
                    <div className="info-item__icon"><MonitorIcon size={18} /></div>
                    <div className="info-item__copy">
                      <span>وضوح تصویر</span>
                      <strong>{camera.frame_width} × {camera.frame_height}</strong>
                    </div>
                  </div>
                  <div className="info-item">
                    <div className="info-item__icon"><CameraIcon size={18} /></div>
                    <div className="info-item__copy">
                      <span>پروتکل</span>
                      <strong>{sourceTypeLabel(camera.source_type)}</strong>
                    </div>
                  </div>
                  <div className="info-item">
                    <div className="info-item__icon"><GridIcon size={18} /></div>
                    <div className="info-item__copy">
                      <span>شناسه منبع</span>
                      <strong>{formatNullableText(camera.source_id)}</strong>
                    </div>
                  </div>
                </div>
              </section>

              <section className="detail-section">
                <div className="section-title">
                  <div className="section-title__icon">
                    <ClockIcon size={18} />
                  </div>
                  <div>
                    <span>سوابق</span>
                    <strong>زمان ایجاد و تغییر</strong>
                  </div>
                </div>

                <div className="timeline-grid">
                  <div className="timeline-item">
                    <CalendarIcon size={18} />
                    <div>
                      <span>تاریخ ایجاد</span>
                      <strong>{formatLocalDateTime(camera.created_at_utc)}</strong>
                    </div>
                  </div>
                  <div className="timeline-item">
                    <ClockIcon size={18} />
                    <div>
                      <span>آخرین ویرایش</span>
                      <strong>{formatLocalDateTime(camera.updated_at_utc)}</strong>
                    </div>
                  </div>
                </div>
              </section>

              <div className="action-card">
                <button className="btn btn--primary" type="button">
                  <PencilIcon size={18} />
                  <span>ویرایش اطلاعات</span>
                </button>
                <button className="btn btn--danger" type="button">
                  <TrashIcon size={18} />
                  <span>حذف</span>
                </button>
              </div>
            </aside>
          </main>
        )}

        <style jsx>{`
          .camera-page {
            --color-bg: #f8fafc;
            --color-surface: #ffffff;
            --color-surface-hover: #f1f5f9;
            --color-border: #e2e8f0;
            --color-text: #0f172a;
            --color-text-muted: #64748b;
            --color-primary: #3b82f6;
            --color-primary-hover: #2563eb;
            --color-success: #10b981;
            --color-success-bg: #d1fae5;
            --color-danger: #f43f5e;
            --color-danger-bg: #ffe4e6;
            --radius-sm: 8px;
            --radius-md: 12px;
            --radius-lg: 16px;
            --shadow-sm: 0 1px 2px 0 rgb(0 0 0 / 0.05);
            --shadow-md: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);

            width: 100%;
            min-height: calc(100dvh - var(--layout-header-height, 80px));
            background-color: var(--color-bg);
            color: var(--color-text);
            display: flex;
            flex-direction: column;
            padding: 24px;
            gap: 24px;
            box-sizing: border-box;
          }

          .page-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            flex-wrap: wrap;
            gap: 16px;
          }

          .page-header__main {
            display: flex;
            align-items: center;
            gap: 16px;
          }

          .back-button {
            display: flex;
            align-items: center;
            justify-content: center;
            width: 40px;
            height: 40px;
            border-radius: var(--radius-md);
            border: 1px solid var(--color-border);
            background: var(--color-surface);
            color: var(--color-text-muted);
            cursor: pointer;
            transition: all 0.2s ease;
          }

          .back-button:hover {
            background: var(--color-surface-hover);
            color: var(--color-text);
            border-color: var(--color-text-muted);
            transform: translateX(4px);
          }

          .page-header__copy span {
            font-size: 0.875rem;
            color: var(--color-text-muted);
            font-weight: 500;
          }

          .page-header__copy h1 {
            margin: 4px 0 0;
            font-size: 1.5rem;
            font-weight: 700;
            color: var(--color-text);
            line-height: 1.2;
          }

          .badges {
            display: flex;
            gap: 12px;
          }

          .badge {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 6px 12px;
            border-radius: 999px;
            font-size: 0.875rem;
            font-weight: 600;
          }

          .badge--online {
            background: var(--color-success-bg);
            color: var(--color-success);
          }

          .badge--offline {
            background: var(--color-danger-bg);
            color: var(--color-danger);
          }

          .badge--id {
            background: var(--color-surface);
            border: 1px solid var(--color-border);
            color: var(--color-text-muted);
          }

          .badge--id strong {
            color: var(--color-text);
            margin-right: 4px;
          }

          .dot {
            width: 8px;
            height: 8px;
            border-radius: 50%;
            background: currentColor;
          }

          .dot--pulse {
            animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
          }

          .workspace {
            display: grid;
            grid-template-columns: 1.5fr 1fr;
            gap: 24px;
            flex: 1;
            min-height: 0;
          }

          .viewer-card {
            background: var(--color-surface);
            border-radius: var(--radius-lg);
            border: 1px solid var(--color-border);
            box-shadow: var(--shadow-sm);
            display: flex;
            flex-direction: column;
            overflow: hidden;
          }

          .viewer-card__header {
            padding: 16px 20px;
            border-bottom: 1px solid var(--color-border);
            display: flex;
            align-items: center;
            justify-content: space-between;
            background: var(--color-surface);
          }

          .viewer-title {
            display: flex;
            align-items: center;
            gap: 12px;
          }

          .viewer-title__icon {
            width: 36px;
            height: 36px;
            border-radius: var(--radius-md);
            background: #eff6ff;
            color: var(--color-primary);
            display: flex;
            align-items: center;
            justify-content: center;
          }

          .viewer-title span {
            font-size: 0.75rem;
            color: var(--color-text-muted);
            font-weight: 500;
          }

          .viewer-title strong {
            display: block;
            font-size: 1rem;
            font-weight: 600;
            color: var(--color-text);
          }

          .viewer-meta {
            display: flex;
            gap: 8px;
          }

          .viewer-meta span {
            font-size: 0.75rem;
            padding: 4px 10px;
            background: var(--color-surface-hover);
            border-radius: var(--radius-sm);
            color: var(--color-text-muted);
            font-weight: 600;
            border: 1px solid var(--color-border);
          }

          .video-stage {
            flex: 1;
            background: #0f172a;
            position: relative;
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 300px;
          }

          .video-stage :global(> *) {
            width: 100%;
            height: 100%;
            object-fit: contain;
          }

          .live-badge {
            position: absolute;
            top: 16px;
            right: 16px;
            z-index: 10;
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 6px 12px;
            border-radius: 999px;
            background: rgba(15, 23, 42, 0.75);
            backdrop-filter: blur(8px);
            border: 1px solid rgba(255, 255, 255, 0.1);
            color: #ffffff;
            font-size: 0.75rem;
            font-weight: 700;
            letter-spacing: 0.025em;
          }

          .live-badge .dot {
            background: #ef4444;
            box-shadow: 0 0 0 2px rgba(239, 68, 68, 0.3);
            animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
          }

          .viewer-card__footer {
            padding: 16px 20px;
            border-top: 1px solid var(--color-border);
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 16px;
            background: #fafafa;
          }

          .viewer-stat {
            display: flex;
            flex-direction: column;
            gap: 4px;
          }

          .viewer-stat span {
            font-size: 0.75rem;
            color: var(--color-text-muted);
            font-weight: 500;
          }

          .viewer-stat strong {
            font-size: 0.875rem;
            font-weight: 600;
            color: var(--color-text);
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }

          .viewer-stat--success strong {
            color: var(--color-success);
          }

          .details-column {
            display: flex;
            flex-direction: column;
            gap: 16px;
            overflow-y: auto;
            padding-left: 4px;
          }

          .details-column::-webkit-scrollbar {
            width: 6px;
          }

          .details-column::-webkit-scrollbar-track {
            background: transparent;
          }

          .details-column::-webkit-scrollbar-thumb {
            background: #cbd5e1;
            border-radius: 999px;
          }

          .details-column::-webkit-scrollbar-thumb:hover {
            background: #94a3b8;
          }

          .detail-section {
            background: var(--color-surface);
            border: 1px solid var(--color-border);
            border-radius: var(--radius-lg);
            padding: 20px;
            box-shadow: var(--shadow-sm);
          }

          .section-title {
            display: flex;
            align-items: center;
            gap: 10px;
            margin-bottom: 16px;
          }

          .section-title__icon {
            width: 32px;
            height: 32px;
            border-radius: var(--radius-md);
            background: var(--color-surface-hover);
            color: var(--color-text-muted);
            display: flex;
            align-items: center;
            justify-content: center;
          }

          .section-title > div {
            display: flex;
            flex-direction: column;
          }

          .section-title span {
            font-size: 0.75rem;
            color: var(--color-text-muted);
            font-weight: 500;
          }

          .section-title strong {
            font-size: 0.95rem;
            font-weight: 600;
            color: var(--color-text);
          }

          .camera-identity {
            display: flex;
            align-items: center;
            gap: 16px;
            padding: 16px;
            background: linear-gradient(135deg, #eff6ff 0%, #ffffff 100%);
            border: 1px solid #dbeafe;
            border-radius: var(--radius-md);
          }

          .camera-identity__avatar {
            width: 48px;
            height: 48px;
            border-radius: var(--radius-md);
            background: white;
            border: 1px solid #dbeafe;
            color: var(--color-primary);
            display: flex;
            align-items: center;
            justify-content: center;
            position: relative;
            flex-shrink: 0;
          }

          .camera-identity__avatar .status-dot {
            position: absolute;
            bottom: -2px;
            right: -2px;
            width: 12px;
            height: 12px;
            border-radius: 50%;
            border: 2px solid white;
          }

          .camera-identity__avatar .status-dot.is-online {
            background: var(--color-success);
          }

          .camera-identity__avatar .status-dot.is-offline {
            background: var(--color-danger);
          }

          .camera-identity__copy h2 {
            margin: 0;
            font-size: 1.1rem;
            font-weight: 700;
            color: var(--color-text);
          }

          .camera-identity__copy p {
            margin: 4px 0 0;
            font-size: 0.875rem;
            color: var(--color-text-muted);
          }

          .info-grid {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 12px;
          }

          .info-item {
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 12px;
            background: var(--color-surface-hover);
            border-radius: var(--radius-md);
            border: 1px solid transparent;
            transition: all 0.2s ease;
          }

          .info-item:hover {
            border-color: var(--color-border);
            background: var(--color-surface);
            transform: translateY(-1px);
          }

          .info-item__icon {
            width: 32px;
            height: 32px;
            border-radius: var(--radius-sm);
            background: var(--color-surface);
            border: 1px solid var(--color-border);
            color: var(--color-text-muted);
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
          }

          .info-item__copy {
            display: flex;
            flex-direction: column;
            min-width: 0;
          }

          .info-item__copy span {
            font-size: 0.75rem;
            color: var(--color-text-muted);
            margin-bottom: 2px;
            font-weight: 500;
          }

          .info-item__copy strong {
            font-size: 0.875rem;
            font-weight: 600;
            color: var(--color-text);
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }

          .timeline-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 12px;
          }

          .timeline-item {
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 12px;
            background: var(--color-surface-hover);
            border-radius: var(--radius-md);
            transition: all 0.2s ease;
          }

          .timeline-item:hover {
            background: var(--color-surface);
            border: 1px solid var(--color-border);
          }

          .timeline-item svg {
            color: var(--color-primary);
            flex-shrink: 0;
          }

          .timeline-item > div {
            display: flex;
            flex-direction: column;
            min-width: 0;
          }

          .timeline-item span {
            font-size: 0.75rem;
            color: var(--color-text-muted);
            font-weight: 500;
          }

          .timeline-item strong {
            font-size: 0.875rem;
            font-weight: 600;
            color: var(--color-text);
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }

          .action-card {
            display: flex;
            gap: 12px;
            margin-top: auto;
          }

          .btn {
            height: 44px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            border-radius: var(--radius-md);
            font-size: 0.875rem;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s ease;
            border: 1px solid transparent;
            font-family: inherit;
          }

          .btn--primary {
            flex: 1;
            background: var(--color-primary);
            color: white;
            box-shadow: 0 4px 6px -1px rgba(59, 130, 246, 0.2);
          }

          .btn--primary:hover {
            background: var(--color-primary-hover);
            transform: translateY(-1px);
            box-shadow: 0 6px 8px -1px rgba(59, 130, 246, 0.3);
          }

          .btn--danger {
            flex: 0 0 100px;
            background: var(--color-surface);
            color: var(--color-danger);
            border-color: #fecaca;
          }

          .btn--danger:hover {
            background: var(--color-danger-bg);
            transform: translateY(-1px);
          }

          .btn--outline {
            margin-top: 8px;
            padding: 0 20px;
            background: var(--color-surface);
            color: var(--color-text);
            border: 1px solid var(--color-border);
          }

          .btn--outline:hover {
            background: var(--color-surface-hover);
            border-color: var(--color-text-muted);
          }

          .state-card {
            flex: 1;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 16px;
            background: var(--color-surface);
            border: 1px solid var(--color-border);
            border-radius: var(--radius-lg);
            padding: 40px;
            text-align: center;
            box-shadow: var(--shadow-sm);
          }

          .state-card strong {
            font-size: 1.1rem;
            color: var(--color-text);
          }

          .state-card span {
            font-size: 0.875rem;
            color: var(--color-text-muted);
          }

          .state-card__icon {
            width: 64px;
            height: 64px;
            border-radius: var(--radius-lg);
            background: var(--color-surface-hover);
            color: var(--color-text-muted);
            display: flex;
            align-items: center;
            justify-content: center;
          }

          .loader-ring {
            width: 40px;
            height: 40px;
            border: 3px solid var(--color-border);
            border-top-color: var(--color-primary);
            border-radius: 50%;
            animation: spin 0.8s linear infinite;
          }

          @keyframes spin {
            to { transform: rotate(360deg); }
          }

          @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.5; }
          }

          @media (max-width: 1024px) {
            .workspace {
              grid-template-columns: 1fr;
            }
            .video-stage {
              min-height: 400px;
            }
            .details-column {
              display: grid;
              grid-template-columns: repeat(2, 1fr);
              gap: 16px;
              overflow-y: visible;
            }
            .action-card {
              grid-column: 1 / -1;
            }
          }

          @media (max-width: 640px) {
            .camera-page {
              padding: 16px;
              gap: 16px;
            }
            .page-header {
              flex-direction: column;
              align-items: flex-start;
            }
            .badges {
              width: 100%;
              justify-content: flex-start;
            }
            .details-column {
              grid-template-columns: 1fr;
            }
            .viewer-card__footer {
              grid-template-columns: 1fr;
              gap: 12px;
            }
            .info-grid, .timeline-grid {
              grid-template-columns: 1fr;
            }
            .btn--danger {
              flex: 1;
            }
          }
        `}</style>
      </section>
    </Layout>
  );
}