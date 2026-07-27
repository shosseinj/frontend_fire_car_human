"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Layout from "../../components/layout/Layout";
import VideoPlayer from "../../components/video/VideoPlayer";
import { URLs, buildUrl } from "../../config/urls";
import { authFetch } from "../../providers/AuthProvider";
import { useTheme } from "../../providers/ThemeProvider";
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
  const { theme } = useTheme();
  const activeTheme = theme === "dark" ? "dark" : "light";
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

  const sectionName = useMemo(() => {
    const sectionId = getCameraSectionId(camera);
    if (!sectionId) return "—";
    return sections.find((section) => section.id === sectionId)?.name ?? `بخش ${sectionId}`;
  }, [camera, sections]);

  const isOnline = true;

  return (
    <Layout title="جزئیات دوربین" subtitle={camera?.name ?? String(cameraId)}>
      <section className="camera-page" data-theme={activeTheme} dir="rtl">
        <header className="page-header">
          <div className="page-header__main">
            <button aria-label="بازگشت" className="back-button" onClick={() => router.back()} type="button">
              <ArrowRightIcon size={20} />
            </button>
            <div className="page-header__copy">
              <span>مرکز مانیتورینگ / جزئیات دوربین</span>
              <h1>{camera?.name ?? "جزئیات دوربین"}</h1>
            </div>
          </div>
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
          <main className="product-layout">
            <section className="preview-panel" aria-label="نمای زنده دوربین">
              <div className="preview-panel__topbar">
                <div className="preview-heading">
                  <span className="preview-heading__icon"><CameraIcon size={20} /></span>
                  <div>
                    <span>نمایش زنده</span>
                    <strong>{camera.name}</strong>
                  </div>
                </div>

                <div className="preview-tags" aria-label="مشخصات پخش">
                  <span>{sourceTypeLabel(camera.source_type)}</span>
                  <span>{camera.frame_width} × {camera.frame_height}</span>
                </div>
              </div>

              <div className="video-shell">
                <div className="video-stage">
                  <VideoPlayer cameraId={camera.source_id} title={camera.name} />
                </div>
              </div>
            </section>

            <aside className="details-panel">
              <div className="details-panel__intro">
                <div className="eyebrow-row">
                  <span className="eyebrow">دوربین نظارتی</span>
                  <span className={`service-state ${isOnline ? "is-online" : "is-offline"}`}>
                    <i aria-hidden="true" />
                    {isOnline ? "آنلاین" : "آفلاین"}
                  </span>
                </div>

                <h2>{camera.name}</h2>
                <p>
                  اطلاعات اتصال، محل استقرار و وضعیت سرویس این دوربین را در یک نمای یکپارچه بررسی کنید.
                </p>

                <div className="camera-code">
                  <span>شناسه دوربین</span>
                  <strong>#{camera.id}</strong>
                </div>
              </div>

              <section className="detail-group" aria-labelledby="camera-overview-title">
                <div className="group-heading">
                  <div>
                    <span>اطلاعات اصلی</span>
                    <h3 id="camera-overview-title">مشخصات دوربین</h3>
                  </div>
                </div>

                <div className="choice-grid">
                  <div className="choice-card">
                    <span>شماره دوربین</span>
                    <strong>{formatNullableText(camera.camera_number)}</strong>
                  </div>
                  <div className="choice-card">
                    <span>بخش سازمانی</span>
                    <strong>{formatNullableText(sectionName)}</strong>
                  </div>
                  <div className={`choice-card ${isOnline ? "choice-card--success" : "choice-card--danger"}`}>
                    <span>وضعیت سرویس</span>
                    <strong>{isOnline ? "فعال و در دسترس" : "غیرفعال"}</strong>
                  </div>
                  <div className="choice-card">
                    <span>نوع اتصال</span>
                    <strong>{sourceTypeLabel(camera.source_type)}</strong>
                  </div>
                </div>
              </section>

              <section className="detail-group" aria-labelledby="connection-title">
                <div className="group-heading">
                  <div>
                    <span>اتصال و تصویر</span>
                    <h3 id="connection-title">مشخصات فنی</h3>
                  </div>
                </div>

                <div className="technical-list">
                  <div className="technical-row">
                    <span className="technical-row__icon"><LinkIcon size={18} /></span>
                    <div>
                      <span>آدرس منبع</span>
                      <strong title={maskCameraUrl(camera.source_uri)}>
                        {formatNullableText(maskCameraUrl(camera.source_uri))}
                      </strong>
                    </div>
                  </div>

                  <div className="technical-row">
                    <span className="technical-row__icon"><MonitorIcon size={18} /></span>
                    <div>
                      <span>وضوح تصویر</span>
                      <strong>{camera.frame_width} × {camera.frame_height}</strong>
                    </div>
                  </div>

                  <div className="technical-row">
                    <span className="technical-row__icon"><GridIcon size={18} /></span>
                    <div>
                      <span>شناسه منبع</span>
                      <strong>{formatNullableText(camera.source_id)}</strong>
                    </div>
                  </div>
                </div>
              </section>

              <section className="detail-group" aria-labelledby="history-title">
                <div className="group-heading">
                  <div>
                    <span>سوابق</span>
                    <h3 id="history-title">زمان‌بندی</h3>
                  </div>
                </div>

                <div className="history-grid">
                  <div className="history-item">
                    <CalendarIcon size={18} />
                    <div>
                      <span>تاریخ ایجاد</span>
                      <strong>{formatLocalDateTime(camera.created_at_utc)}</strong>
                    </div>
                  </div>
                  <div className="history-item">
                    <ClockIcon size={18} />
                    <div>
                      <span>آخرین ویرایش</span>
                      <strong>{formatLocalDateTime(camera.updated_at_utc)}</strong>
                    </div>
                  </div>
                </div>
              </section>

              <div className="action-bar">
                <button className="btn btn--primary" type="button">
                  <PencilIcon size={18} />
                  <span>ویرایش اطلاعات</span>
                </button>
                <button aria-label="حذف دوربین" className="btn btn--danger" type="button">
                  <TrashIcon size={18} />
                  <span>حذف</span>
                </button>
              </div>
            </aside>
          </main>
        )}

        <style jsx>{`
          .camera-page {
            --page-bg: var(--background-solid, #f4f6f8);
            --surface: var(--card-bg, #ffffff);
            --surface-subtle: color-mix(in srgb, var(--card-bg, #ffffff) 91%, var(--card-border, #e4e7ec) 9%);
            --surface-raised: color-mix(in srgb, var(--card-bg, #ffffff) 96%, var(--text-primary, #101828) 4%);
            --border: var(--card-border, #e4e7ec);
            --border-strong: color-mix(in srgb, var(--card-border, #e4e7ec) 72%, var(--text-primary, #101828) 28%);
            --text: var(--text-primary, #101828);
            --text-secondary-local: var(--text-secondary, #475467);
            --text-muted-local: var(--text-tertiary, var(--text-secondary, #667085));
            --primary: var(--accent, #2563eb);
            --primary-hover: var(--primary-dark, var(--accent, #1d4ed8));
            --primary-soft: rgba(var(--accent-rgb, 37, 99, 235), 0.1);
            --success: #039855;
            --success-soft: #ecfdf3;
            --danger: #d92d20;
            --danger-soft: #fef3f2;
            --video-bg: #090e17;
            --shadow-card: var(--card-shadow, 0 18px 50px rgba(16, 24, 40, 0.08));
            --shadow-button: 0 8px 18px rgba(var(--accent-rgb, 37, 99, 235), 0.2);

            width: 100%;
            min-height: calc(100dvh - var(--layout-header-height, 80px));
            padding: 24px;
            display: flex;
            flex-direction: column;
            gap: 20px;
            box-sizing: border-box;
            background:
              radial-gradient(circle at 8% 0%, rgba(var(--accent-rgb, 37, 99, 235), 0.07), transparent 26rem),
              var(--page-bg);
            color: var(--text);
            color-scheme: light;
          }

          .camera-page[data-theme="light"] {
            --page-bg: var(--background-solid, #f4f6f8);
            --surface: var(--card-bg, #ffffff);
            --text: var(--text-primary, #101828);
            --text-secondary-local: var(--text-secondary, #475467);
            --text-muted-local: var(--text-tertiary, var(--text-secondary, #667085));
            color-scheme: light;
          }

          .camera-page[data-theme="dark"] {
            --page-bg: var(--background-solid, #14161b);
            --surface: var(--card-bg, #1d2027);
            --surface-subtle: color-mix(in srgb, var(--card-bg, #1d2027) 91%, var(--card-border, #343a46) 9%);
            --surface-raised: color-mix(in srgb, var(--card-bg, #1d2027) 94%, var(--text-primary, #f4f6fa) 6%);
            --border: var(--card-border, #343a46);
            --border-strong: color-mix(in srgb, var(--card-border, #343a46) 70%, var(--text-primary, #f4f6fa) 30%);
            --text: var(--text-primary, #f4f6fa);
            --text-secondary-local: var(--text-secondary, #c3c9d4);
            --text-muted-local: var(--text-tertiary, var(--text-secondary, #8f98a8));
            --primary: var(--accent, #6ea8fe);
            --primary-hover: var(--primary-light, var(--accent, #8bb9ff));
            --primary-soft: rgba(var(--accent-rgb, 110, 168, 254), 0.14);
            --success: #4ade80;
            --success-soft: rgba(34, 197, 94, 0.12);
            --danger: #fb7185;
            --danger-soft: rgba(244, 63, 94, 0.12);
            --video-bg: #05080d;
            --shadow-card: var(--card-shadow, 0 22px 60px rgba(0, 0, 0, 0.32));
            --shadow-button: 0 8px 22px rgba(var(--accent-rgb, 110, 168, 254), 0.2);
            color-scheme: dark;
          }

          .page-header {
            display: flex;
            align-items: center;
            min-height: 48px;
          }

          .page-header__main {
            display: flex;
            align-items: center;
            gap: 14px;
          }

          .back-button {
            width: 42px;
            height: 42px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            flex: 0 0 auto;
            border: 1px solid var(--border);
            border-radius: 12px;
            background: var(--surface);
            color: var(--text-secondary-local);
            cursor: pointer;
            transition: transform 0.18s ease, border-color 0.18s ease, background 0.18s ease;
          }

          .back-button:hover {
            transform: translateX(3px);
            border-color: var(--border-strong);
            background: var(--surface-subtle);
          }

          .page-header__copy span {
            color: var(--text-muted-local);
            font-size: 0.78rem;
            font-weight: 500;
          }

          .page-header__copy h1 {
            margin: 4px 0 0;
            color: var(--text);
            font-size: clamp(1.2rem, 2vw, 1.55rem);
            line-height: 1.25;
          }

          .product-layout {
            min-height: 0;
            display: grid;
            grid-template-columns: minmax(0, 1.42fr) minmax(360px, 0.88fr);
            overflow: hidden;
            border: 1px solid var(--border);
            border-radius: 22px;
            background: var(--surface);
            box-shadow: var(--shadow-card);
          }

          .preview-panel {
            min-width: 0;
            display: flex;
            flex-direction: column;
            padding: 22px;
            background: var(--surface-subtle);
            border-left: 1px solid var(--border);
          }

          .preview-panel__topbar {
            min-height: 44px;
            margin-bottom: 18px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 16px;
          }

          .preview-heading {
            min-width: 0;
            display: flex;
            align-items: center;
            gap: 12px;
          }

          .preview-heading__icon {
            width: 40px;
            height: 40px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            flex: 0 0 auto;
            border: 1px solid var(--border);
            border-radius: 12px;
            background: var(--surface);
            color: var(--primary);
          }

          .preview-heading > div {
            min-width: 0;
          }

          .preview-heading span:not(.preview-heading__icon) {
            display: block;
            color: var(--text-muted-local);
            font-size: 0.74rem;
            font-weight: 600;
          }

          .preview-heading strong {
            display: block;
            max-width: 32rem;
            margin-top: 2px;
            overflow: hidden;
            color: var(--text);
            font-size: 0.95rem;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .preview-tags {
            display: flex;
            align-items: center;
            gap: 8px;
            flex-wrap: wrap;
            justify-content: flex-end;
          }

          .preview-tags span {
            padding: 6px 10px;
            border: 1px solid var(--border);
            border-radius: 8px;
            background: var(--surface);
            color: var(--text-secondary-local);
            font-size: 0.72rem;
            font-weight: 650;
          }

          .video-shell {
            flex: 1;
            min-height: 420px;
            padding: 10px;
            display: flex;
            border: 1px solid var(--border);
            border-radius: 18px;
            background: var(--surface);
          }

          .video-stage {
            position: relative;
            width: 100%;
            min-height: 400px;
            overflow: hidden;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 12px;
            background: var(--video-bg);
          }

          .video-stage :global(> *) {
            width: 100%;
            height: 100%;
          }

          .video-stage :global(video),
          .video-stage :global(canvas),
          .video-stage :global(img) {
            width: 100%;
            height: 100%;
            object-fit: contain;
          }

          .details-panel {
            min-width: 0;
            padding: 28px;
            display: flex;
            flex-direction: column;
            gap: 24px;
            background: var(--surface);
          }

          .details-panel__intro {
            padding-bottom: 22px;
            border-bottom: 1px solid var(--border);
          }

          .eyebrow-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
          }

          .eyebrow {
            color: var(--primary);
            font-size: 0.76rem;
            font-weight: 750;
          }

          .service-state {
            display: inline-flex;
            align-items: center;
            gap: 7px;
            color: var(--text-secondary-local);
            font-size: 0.76rem;
            font-weight: 700;
          }

          .service-state i {
            width: 8px;
            height: 8px;
            border-radius: 50%;
            background: currentColor;
            box-shadow: 0 0 0 4px color-mix(in srgb, currentColor 14%, transparent);
          }

          .service-state.is-online {
            color: var(--success);
          }

          .service-state.is-offline {
            color: var(--danger);
          }

          .details-panel__intro h2 {
            margin: 14px 0 8px;
            color: var(--text);
            font-size: clamp(1.45rem, 2.4vw, 2rem);
            line-height: 1.3;
          }

          .details-panel__intro p {
            margin: 0;
            color: var(--text-muted-local);
            font-size: 0.86rem;
            line-height: 1.9;
          }

          .camera-code {
            margin-top: 18px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
          }

          .camera-code span {
            color: var(--text-muted-local);
            font-size: 0.78rem;
          }

          .camera-code strong {
            color: var(--text);
            font-size: 1rem;
            direction: ltr;
          }

          .detail-group {
            display: flex;
            flex-direction: column;
            gap: 14px;
          }

          .group-heading span {
            color: var(--text-muted-local);
            font-size: 0.72rem;
            font-weight: 550;
          }

          .group-heading h3 {
            margin: 3px 0 0;
            color: var(--text);
            font-size: 0.98rem;
          }

          .choice-grid {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 10px;
          }

          .choice-card {
            min-width: 0;
            min-height: 70px;
            padding: 12px 14px;
            display: flex;
            flex-direction: column;
            justify-content: center;
            gap: 5px;
            border: 1px solid var(--border);
            border-radius: 12px;
            background: var(--surface-subtle);
            transition: border-color 0.18s ease, transform 0.18s ease, background 0.18s ease;
          }

          .choice-card:hover {
            transform: translateY(-1px);
            border-color: var(--border-strong);
            background: var(--surface-raised);
          }

          .choice-card span {
            color: var(--text-muted-local);
            font-size: 0.72rem;
          }

          .choice-card strong {
            overflow: hidden;
            color: var(--text);
            font-size: 0.84rem;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .choice-card--success {
            border-color: color-mix(in srgb, var(--success) 30%, var(--border));
            background: var(--success-soft);
          }

          .choice-card--success strong {
            color: var(--success);
          }

          .choice-card--danger {
            border-color: color-mix(in srgb, var(--danger) 30%, var(--border));
            background: var(--danger-soft);
          }

          .choice-card--danger strong {
            color: var(--danger);
          }

          .technical-list {
            overflow: hidden;
            border: 1px solid var(--border);
            border-radius: 14px;
            background: var(--surface-subtle);
          }

          .technical-row {
            min-width: 0;
            padding: 12px 14px;
            display: flex;
            align-items: center;
            gap: 12px;
          }

          .technical-row + .technical-row {
            border-top: 1px solid var(--border);
          }

          .technical-row__icon {
            width: 34px;
            height: 34px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            flex: 0 0 auto;
            border: 1px solid var(--border);
            border-radius: 10px;
            background: var(--surface);
            color: var(--text-secondary-local);
          }

          .technical-row > div {
            min-width: 0;
            display: flex;
            flex: 1;
            align-items: center;
            justify-content: space-between;
            gap: 14px;
          }

          .technical-row span:not(.technical-row__icon) {
            flex: 0 0 auto;
            color: var(--text-muted-local);
            font-size: 0.75rem;
          }

          .technical-row strong {
            min-width: 0;
            overflow: hidden;
            color: var(--text);
            font-size: 0.8rem;
            direction: ltr;
            text-align: left;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .history-grid {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 10px;
          }

          .history-item {
            min-width: 0;
            padding: 12px;
            display: flex;
            align-items: center;
            gap: 10px;
            border: 1px solid var(--border);
            border-radius: 12px;
            background: var(--surface-subtle);
            color: var(--primary);
          }

          .history-item > div {
            min-width: 0;
            display: flex;
            flex-direction: column;
            gap: 3px;
          }

          .history-item span {
            color: var(--text-muted-local);
            font-size: 0.7rem;
          }

          .history-item strong {
            overflow: hidden;
            color: var(--text);
            font-size: 0.76rem;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .action-bar {
            margin-top: auto;
            padding-top: 4px;
            display: grid;
            grid-template-columns: minmax(0, 1fr) auto;
            gap: 10px;
          }

          .btn {
            height: 46px;
            padding: 0 18px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            border: 1px solid transparent;
            border-radius: 11px;
            font: inherit;
            font-size: 0.84rem;
            font-weight: 700;
            cursor: pointer;
            transition: transform 0.18s ease, background 0.18s ease, border-color 0.18s ease;
          }

          .btn:hover {
            transform: translateY(-1px);
          }

          .btn--primary {
            background: var(--primary);
            color: #ffffff;
            box-shadow: var(--shadow-button);
          }

          .btn--primary:hover {
            background: var(--primary-hover);
          }

          .btn--danger {
            min-width: 96px;
            border-color: color-mix(in srgb, var(--danger) 30%, var(--border));
            background: var(--surface);
            color: var(--danger);
          }

          .btn--danger:hover {
            background: var(--danger-soft);
          }

          .btn--outline {
            margin-top: 6px;
            border-color: var(--border);
            background: var(--surface);
            color: var(--text);
          }

          .btn--outline:hover {
            background: var(--surface-subtle);
          }

          .state-card {
            min-height: 420px;
            display: flex;
            flex: 1;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 14px;
            padding: 40px;
            border: 1px solid var(--border);
            border-radius: 22px;
            background: var(--surface);
            box-shadow: var(--shadow-card);
            text-align: center;
          }

          .state-card strong {
            color: var(--text);
            font-size: 1.05rem;
          }

          .state-card span {
            color: var(--text-muted-local);
            font-size: 0.85rem;
          }

          .state-card__icon {
            width: 62px;
            height: 62px;
            display: flex;
            align-items: center;
            justify-content: center;
            border: 1px solid var(--border);
            border-radius: 18px;
            background: var(--surface-subtle);
            color: var(--text-secondary-local);
          }

          .loader-ring {
            width: 40px;
            height: 40px;
            border: 3px solid var(--border);
            border-top-color: var(--primary);
            border-radius: 50%;
            animation: spin 0.8s linear infinite;
          }

          @keyframes spin {
            to { transform: rotate(360deg); }
          }

          @media (max-width: 1180px) {
            .product-layout {
              grid-template-columns: minmax(0, 1.2fr) minmax(330px, 0.8fr);
            }

            .details-panel {
              padding: 22px;
            }

            .preview-panel {
              padding: 18px;
            }
          }

          @media (max-width: 980px) {
            .product-layout {
              grid-template-columns: 1fr;
              overflow: visible;
            }

            .preview-panel {
              border-left: 0;
              border-bottom: 1px solid var(--border);
            }

            .video-shell {
              min-height: 380px;
            }

            .video-stage {
              min-height: 360px;
            }
          }

          @media (max-width: 640px) {
            .camera-page {
              padding: 14px;
              gap: 14px;
            }

            .page-header__copy span {
              display: none;
            }

            .preview-panel,
            .details-panel {
              padding: 15px;
            }

            .preview-panel__topbar {
              align-items: flex-start;
              flex-direction: column;
            }

            .preview-tags {
              width: 100%;
              justify-content: flex-start;
            }

            .video-shell {
              min-height: 260px;
              padding: 6px;
            }

            .video-stage {
              min-height: 250px;
            }

            .choice-grid,
            .history-grid {
              grid-template-columns: 1fr;
            }

            .technical-row > div {
              align-items: flex-start;
              flex-direction: column;
              gap: 4px;
            }

            .technical-row strong {
              width: 100%;
              text-align: right;
            }

            .action-bar {
              grid-template-columns: 1fr;
            }

            .btn--danger {
              width: 100%;
            }
          }
        `}</style>
      </section>
    </Layout>
  );
}