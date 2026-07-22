"use client";

import React, { useEffect, useMemo, useState } from "react";
import ComboBox from "../ui/ComboBox";
import styles from "./AppModal.module.css";
import { toastError } from "../../utils/alerts";
import type { Point, RoomResponse, SectionResponse } from "../../types/location";
import { parsePolygonJson, serializePolygon } from "../../utils/locationApi";

export interface RoomFormData {
  name: string;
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
  fixedSectionId?: number | null;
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
  fixedSectionId,
  points,
  areaName = "",
  isSubmitting = false,
}: CreateAreaRoomModalProps) {
  const [name, setName] = useState("");
  const [sectionId, setSectionId] = useState(0);
  const [description, setDescription] = useState("");
  const [polygonJson, setPolygonJson] = useState("");
  const [localSubmitting, setLocalSubmitting] = useState(false);

  const sectionOptions = useMemo(
    () => [
      { value: 0, label: "بدون بخش" },
      ...sections.map((section) => ({ value: section.id, label: section.name })),
    ],
    [sections],
  );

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
    setSectionId(fixedSectionId ?? initialData?.section_id ?? 0);
    setDescription(initialData?.description ?? "");
    setPolygonJson(pointPolygon || initialData?.polygon_json || "");
  }, [areaName, fixedSectionId, initialData, isOpen, points]);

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

    let normalizedPolygon: string | null = polygonJson.trim() || null;
    if (normalizedPolygon) {
      const parsed = parsePolygonJson(normalizedPolygon);
      if (parsed.length < 3) {
        toastError("polygon_json باید یک آرایه JSON معتبر با حداقل سه نقطه باشد", "خطای اعتبارسنجی");
        return;
      }
      normalizedPolygon = serializePolygon(parsed);
    }

    setLocalSubmitting(true);
    try {
      await onSubmit({
        name: trimmedName,
        section_id: sectionId || null,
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
              {mode === "create" ? "ایجاد اماکن" : "ویرایش اماکن"}
            </h2>
            <p className={styles.description}>
              هر مکان در سامانه به یک بخش وابسته است و مختصات آن به‌صورت JSON ذخیره می‌شود.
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

              <ComboBox
                options={sectionOptions}
                value={sectionId}
                onChange={setSectionId}
                label="بخش"
                disabled={busy || fixedSectionId !== undefined}
                width="100%"
              />
              {fixedSectionId !== undefined && (
                <p className={styles.fieldHint}>بخش از انتساب دوربین انتخاب‌شده تعیین شده است.</p>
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

              <div className={styles.field}>
                <label className={styles.label} htmlFor="room-polygon">مختصات polygon_json</label>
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
            </div>
          </section>

          <footer className={styles.footer}>
            <button type="button" className={styles.secondaryAction} onClick={onClose} disabled={busy}>انصراف</button>
            <button type="submit" className={styles.primaryAction} disabled={busy}>
              {busy ? "در حال ذخیره..." : mode === "create" ? "ایجاد اماکن" : "ذخیره تغییرات"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
