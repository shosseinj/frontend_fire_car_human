"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Layout from "../../components/layout/Layout";
import VideoPlayer from "../../components/video/VideoPlayer";
import { URLs, buildUrl } from "../../config/urls";
import { authFetch } from "../../providers/AuthProvider";
import { readApiResponseError } from "../../utils/apiError";
import { toastError } from "../../utils/alerts";
import { formatLocalDateTime, formatNullableText, maskCameraUrl } from "../../utils/locationGrid";
import { parsePaginatedResponse } from "../../utils/locationApi";
import { parseSectionResponse, type SectionResponse } from "../../types/location";
import {
  getCameraSectionId,
  type CameraResponse,
} from "../../types/camera";
import { fetchCameraRecords } from "../../services/cameraApi";

const sourceTypeLabel = (value: CameraResponse["source_type"]): string =>
  value === "static_video" ? "ویدیوی ثابت" : "RTSP";

const jsonText = (value: Record<string, unknown>): string => JSON.stringify(value, null, 2);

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
        authFetch(buildUrl(`${URLs.fastapi.sections}/`, { skip: 0, limit: 1000 })),
      ]);
      if (!sectionResponse.ok) throw await readApiResponseError(sectionResponse, "خطا در دریافت بخش‌ها");

      const sectionPayload: unknown = await sectionResponse.json();
      const parsedCamera = cameraRows.find((item) => item.id === cameraId) ?? null;
      if (!parsedCamera) throw new Error("دوربین یافت نشد");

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

  return (
    <Layout title="📹 جزئیات دوربین" subtitle={camera?.name ?? String(cameraId)}>
      <div style={{ padding: 20 }} dir="rtl">
        <button
          type="button"
          onClick={() => router.back()}
          style={{
            border: "1px solid var(--border)",
            background: "var(--surface-card)",
            color: "var(--text)",
            borderRadius: 10,
            padding: "9px 14px",
            cursor: "pointer",
            marginBottom: 16,
          }}
        >
          بازگشت
        </button>

        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: "var(--text-muted)" }}>در حال بارگذاری...</div>
        ) : !camera ? (
          <div style={{ padding: 40, textAlign: "center", color: "var(--text-muted)" }}>دوربین یافت نشد.</div>
        ) : (
          <div style={{ display: "grid", gap: 18 }}>
            <section
              style={{
                background: "var(--surface-card)",
                border: "1px solid var(--border)",
                borderRadius: 18,
                padding: 18,
                minHeight: 360,
              }}
            >
              <VideoPlayer cameraId={camera.source_id} title={camera.name} />
            </section>

            <section
              style={{
                background: "var(--surface-card)",
                border: "1px solid var(--border)",
                borderRadius: 18,
                padding: 20,
              }}
            >
              <h2 style={{ marginTop: 0, color: "var(--text)" }}>مشخصات دوربین</h2>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                  gap: 14,
                }}
              >
                {[
                  ["شناسه", camera.id],
                  ["نام", camera.name],
                  ["نوع منبع", sourceTypeLabel(camera.source_type)],
                  ["بخش", sectionName],
                  ["منبع", maskCameraUrl(camera.source_uri)],
                  ["ابعاد فریم", `${camera.frame_width} × ${camera.frame_height}`],
                  ["زمان ایجاد", formatLocalDateTime(camera.created_at_utc)],
                  ["آخرین ویرایش", formatLocalDateTime(camera.updated_at_utc)],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    style={{
                      background: "var(--surface-soft)",
                      borderRadius: 12,
                      padding: 14,
                      overflowWrap: "anywhere",
                    }}
                  >
                    <div style={{ color: "var(--text-muted)", fontSize: "0.8125rem", marginBottom: 6 }}>{label}</div>
                    <strong style={{ color: "var(--text)" }}>{formatNullableText(value)}</strong>
                  </div>
                ))}
              </div>

              {[
                ["metadata", camera.metadata],
                ["settings_overrides", camera.settings_overrides],
                ["effective_settings", camera.effective_settings],
              ].map(([label, value]) => (
                <div key={String(label)} style={{ marginTop: 18 }}>
                  <div style={{ color: "var(--text-muted)", marginBottom: 8 }}>{String(label)}</div>
                  <pre
                    style={{
                      direction: "ltr",
                      textAlign: "left",
                      background: "var(--surface-soft)",
                      borderRadius: 12,
                      padding: 14,
                      overflow: "auto",
                      color: "var(--text)",
                    }}
                  >
                    {jsonText(value as Record<string, unknown>)}
                  </pre>
                </div>
              ))}
            </section>
          </div>
        )}
      </div>
    </Layout>
  );
}
