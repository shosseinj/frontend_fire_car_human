"use client";

import React, { useEffect, useMemo, useState } from "react";
import ComboBox from "../ui/ComboBox";
import styles from "./AppModal.module.css";
import { toastError } from "../../utils/alerts";
import { buildEditModalTitle } from "../../utils/editModalTitle";
import type { Point, RoomResponse, SectionResponse } from "../../types/location";
import { parsePolygonJson, serializePolygon } from "../../utils/locationApi";

export type RoomCameraOption = {
  id: number;
  name: string;
  section_id: number | null;
  source_type?: string | null;
};

export interface RoomFormData {
  name: string;
  camera_id: number | null;
  section_id: number | null;
  description: string | null;
  polygon_json: string | null;
}

interface CreateAreaRoomModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: RoomFormData) => Promise<unknown>;
  mode?: "create" | "edit";
  initialData?: RoomResponse | null;
  sections?: SectionResponse[];
  cameras?: RoomCameraOption[];
  fixedSectionId?: number | null;
  fixedCameraId?: number | null;
  points?: Point[];
  areaName?: string;
  isSubmitting?: boolean;
}

export default function CreateAreaRoomModal({
  isOpen,
  onClose,
  onSubmit,
  mode = "create",
  initialData,
  sections = [],
  cameras = [],
  fixedSectionId,
  fixedCameraId,
  points,
  areaName = "",
  isSubmitting = false,
}: CreateAreaRoomModalProps) {
  const [name, setName] = useState("");
  const [cameraId, setCameraId] = useState(0);
  const [description, setDescription] = useState("");
  const [polygonJson, setPolygonJson] = useState("");
  const [localSubmitting, setLocalSubmitting] = useState(false);

  const cameraOptions = useMemo(
    () => cameras.map((camera) => ({
      value: camera.id,
      label: camera.name,
    })),
    [cameras],
  );

  const selectedCamera = useMemo(
    () => cameras.find((camera) => camera.id === cameraId) ?? null,
    [cameraId, cameras],
  );
  const resolvedSectionId = fixedSectionId ?? selectedCamera?.section_id ?? initialData?.section_id ?? null;
  const resolvedSectionName = sections.find((section) => section.id === resolvedSectionId)?.name ?? "بدون بخش";

  useEffect(() => {
    if (!isOpen) return;
    let pointPolygon = "";
    if (points && points.length >= 3) {
      try {
        pointPolygon = serializePolygon(points);
      } catch {
        pointPolygon = "";
      }
    }
    setName(initialData?.name ?? areaName ?? "");
    setCameraId(fixedCameraId ?? initialData?.camera_id ?? cameras[0]?.id ?? 0);
    setDescription(initialData?.description ?? "");
    setPolygonJson(pointPolygon || initialData?.polygon_json || "");
  }, [areaName, cameras, fixedCameraId, initialData, isOpen, points]);

  const busy = isSubmitting || localSubmitting;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      toastError("نام اماکن الزامی است", "خطای اعتبارسنجی");
      return;
    }
    if (trimmedName.length > 500) {
      toastError("نام اماکن حداکثر ۵۰۰ نویسه است", "خطای اعتبارسنجی");
      return;
    }
    if (mode === "create" && !cameraId) {
      toastError("انتخاب دوربین برای ثبت اماکن الزامی است", "خطای اعتبارسنجی");
      return;
    }

    let normalizedPolygon: string | null = mode === "create" ? polygonJson.trim() || null : null;
    if (mode === "create" && normalizedPolygon) {
      const parsed = parsePolygonJson(normalizedPolygon);
      if (parsed.length < 3) {
        toastError("مختصات باید یک آرایه JSON معتبر با حداقل سه نقطه باشد", "خطای اعتبارسنجی");
        return;
      }
      normalizedPolygon = serializePolygon(parsed);
    }

    setLocalSubmitting(true);
    try {
      await onSubmit({
        name: trimmedName,
        camera_id: mode === "create" ? cameraId : null,
        section_id: mode === "create" ? resolvedSectionId : null,
        description: description.trim() || null,
        polygon_json: normalizedPolygon,
      });
    } catch (error) {
      toastError(error instanceof Error ? error.message : "خطا در ذخیره اماکن", "خطا");
    } finally {
      setLocalSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const polygonPoints = parsePolygonJson(polygonJson);

  return (
    <div className={styles.overlay} role="presentation" onMouseDown={onClose}>
      <section
        className={`${styles.modalCard} ${styles.modalMedium} app-modal-card`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="room-modal-title"
        onMouseDown={(event) => event.stopPropagation()}
        dir="rtl"
      >
        <header className={styles.header}>
          <div className={styles.headerCopy}>
            <span className={styles.eyebrow}>مدیریت اماکن</span>
            <h2 id="room-modal-title" className={styles.title}>
              {mode === "create" ? "ایجاد اماکن" : buildEditModalTitle("اماکن", [initialData?.name, areaName], initialData?.id)}
            </h2>
            <p className={styles.description}>
              {mode === "create"
                ? "اطلاعات مکان، دوربین و مختصات اولیه را ثبت کنید."
                : "فقط اطلاعات قابل ویرایش مکان را تغییر دهید."}
            </p>
          </div>
          <button type="button" className={styles.closeButton} onClick={onClose} aria-label="بستن">×</button>
        </header>

        <form className={styles.form} onSubmit={handleSubmit}>
          <section className={styles.sectionCard}>
            <div className={styles.fieldsList}>
              <div className={styles.field}>
                <label className={styles.label} htmlFor="room-name">
                  نام اماکن <span className={styles.required}>*</span>
                </label>
                <input
                  id="room-name"
                  className={styles.input}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={500}
                  disabled={busy}
                  autoFocus
                />
              </div>

              {mode === "create" && (
                <>
                  <ComboBox
                    options={cameraOptions}
                    value={cameraId || null}
                    onChange={setCameraId}
                    label="دوربین"
                    placeholder="انتخاب دوربین"
                    emptyMessage="دوربینی ثبت نشده است"
                    disabled={busy || fixedCameraId !== undefined}
                    width="100%"
                  />
                  {fixedCameraId !== undefined && (
                    <p className={styles.fieldHint}>دوربین از منبع انتخاب‌شده تعیین شده و قابل تغییر نیست.</p>
                  )}

                  <div className={styles.field}>
                    <label className={styles.label}>بخش دوربین</label>
                    <input className={styles.input} value={resolvedSectionName} disabled readOnly />
                    <p className={styles.fieldHint}>بخش فقط برای نمایش است و از دوربین انتخاب‌شده تعیین می‌شود.</p>
                  </div>
                </>
              )}

              <div className={styles.field}>
                <label className={styles.label} htmlFor="room-description">توضیحات</label>
                <textarea
                  id="room-description"
                  className={styles.textarea}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  maxLength={2000}
                  disabled={busy}
                />
              </div>

              {mode === "create" && (
                <div className={styles.field}>
                  <label className={styles.label} htmlFor="room-polygon">مختصات polygon</label>
                  <textarea
                    id="room-polygon"
                    className={styles.textarea}
                    value={polygonJson}
                    onChange={(event) => setPolygonJson(event.target.value)}
                    disabled={busy || Boolean(points?.length)}
                    dir="ltr"
                    placeholder="[[0,0],[100,0],[100,100],[0,100]]"
                  />
                  <p className={styles.fieldHint}>
                    {polygonPoints.length > 0
                      ? `${polygonPoints.length.toLocaleString("fa-IR")} نقطه معتبر آماده ذخیره است.`
                      : "مختصات باید به صورت آرایه JSON از جفت‌های عددی باشد."}
                  </p>
                </div>
              )}
            </div>
          </section>

          <footer className={styles.footer}>
            <button type="button" className={styles.secondaryAction} onClick={onClose} disabled={busy}>انصراف</button>
            <button type="submit" className={styles.primaryAction} disabled={busy || (mode === "create" && !cameraId)}>
              {busy ? "در حال ذخیره..." : mode === "create" ? "ایجاد اماکن" : "ذخیره تغییرات"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
