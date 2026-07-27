// src/app/components/modals/ImageModal.tsx

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { authFetch } from "@/app/providers/AuthProvider";
import { URLs } from "@/app/config/urls";
import { toastError, toastSuccess } from "../../utils/alerts";
import styles from "./AppModal.module.css";

export type PersonnelImage = {
  id: number;
  image_base64: string;
  personnel_id: number;
  is_primary?: boolean;
  uploaded_at?: string | null;
};

type Department = {
  id: number;
  section_name: string;
  floor?: string;
  description?: string;
  is_active?: boolean;
  building_id?: number;
};

export type PersonnelWithImages = {
  id: number;
  fname: string;
  lname: string;
  national_code: string;
  employee_type: string;
  department_id?: number | null;
  department: Department | null;
  created_at: string;
  shift_id?: number | null;
  shift_name?: string | null;
  images: PersonnelImage[];
};

type ImageModalProps = {
  isOpen: boolean;
  onClose: () => void;
  personnel: PersonnelWithImages;
  onAddImages?: (formData: FormData) => Promise<unknown>;
  onDeleteImage: (imageId: number) => void | Promise<void>;
  baseUrl: string;
  onImageAdded?: () => void | Promise<void>;
};

const FALLBACK_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240' viewBox='0 0 240 240'%3E%3Crect width='240' height='240' rx='28' fill='%230f172a'/%3E%3Ctext x='120' y='132' font-size='58' text-anchor='middle' fill='%2394a3b8'%3E🖼%EF%B8%8F%3C/text%3E%3C/svg%3E";

const revokeBlobUrl = (value?: string | null) => {
  if (value?.startsWith("blob:")) URL.revokeObjectURL(value);
};

export default function ImageModal({ isOpen, onClose, personnel, onDeleteImage, onImageAdded }: ImageModalProps) {
  const [mounted, setMounted] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState<number | null>(null);
  const [imageUrls, setImageUrls] = useState<Map<number, string>>(new Map());
  const [displayedImages, setDisplayedImages] = useState<PersonnelImage[]>(personnel.images || []);
  const [loadingImages, setLoadingImages] = useState<Set<number>>(new Set());

  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrlsRef = useRef<string[]>([]);
  const fullName = `${personnel.fname || ""} ${personnel.lname || ""}`.trim() || "پرسنل";
  const personnelImages = useMemo(() => displayedImages, [displayedImages]);

  useEffect(() => {
    setDisplayedImages(personnel.images || []);
  }, [personnel.images]);

  useEffect(() => {
    const timer = window.setTimeout(() => setMounted(true), 0);
    return () => {
      window.clearTimeout(timer);
      setMounted(false);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    previewUrlsRef.current = previewUrls;
  }, [previewUrls]);

  useEffect(() => {
    return () => {
      previewUrlsRef.current.forEach(revokeBlobUrl);
    };
  }, []);

  const loadAuthenticatedImages = useCallback(
    async (signal: AbortSignal) => {
      setImageUrls((prev) => {
        prev.forEach(revokeBlobUrl);
        return new Map();
      });

      if (!isOpen || personnelImages.length === 0) {
        setLoadingImages(new Set());
        return;
      }

      const next = new Map<number, string>();
      for (const image of personnelImages) {
        if (signal.aborted) return;
        const raw = image.image_base64?.trim();
        next.set(image.id, raw ? (raw.startsWith("data:") ? raw : `data:image/jpeg;base64,${raw}`) : FALLBACK_IMAGE);
      }
      setImageUrls(next);
      setLoadingImages(new Set());
    },
    [isOpen, personnelImages],
  );

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void loadAuthenticatedImages(controller.signal);
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
      setImageUrls((prev) => {
        prev.forEach(revokeBlobUrl);
        return new Map();
      });
      setLoadingImages(new Set());
    };
  }, [loadAuthenticatedImages]);

  const resetSelectedImages = useCallback(() => {
    setPreviewUrls((prev) => {
      prev.forEach(revokeBlobUrl);
      return [];
    });
    setSelectedFiles([]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, []);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;

    const remainingSlots = Math.max(0, 10 - selectedFiles.length);
    const validFiles = files.filter((file) => file.type.startsWith("image/")).slice(0, remainingSlots);

    if (validFiles.length !== files.length) {
      toastError("فقط فایل تصویر مجاز است و حداکثر ۱۰ تصویر می‌توانید انتخاب کنید.", "خطای اعتبارسنجی");
    }

    if (!validFiles.length) {
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    const newPreviewUrls = validFiles.map((file) => URL.createObjectURL(file));
    setSelectedFiles((prev) => [...prev, ...validFiles]);
    setPreviewUrls((prev) => [...prev, ...newPreviewUrls]);

    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeImage = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, itemIndex) => itemIndex !== index));
    setPreviewUrls((prev) => {
      revokeBlobUrl(prev[index]);
      return prev.filter((_, itemIndex) => itemIndex !== index);
    });
  };

  const reloadPersonnelImages = async () => {
    if (onImageAdded) await onImageAdded();
    await loadAuthenticatedImages(new AbortController().signal);
  };

  const handleDeleteImage = async (imageId: number) => {
    setIsDeleting(imageId);
    try {
      await onDeleteImage(imageId);

      setDisplayedImages((current) => current.filter((image) => image.id !== imageId));
      setImageUrls((prev) => {
        revokeBlobUrl(prev.get(imageId));
        const next = new Map(prev);
        next.delete(imageId);
        return next;
      });

      toastSuccess("تصویر با موفقیت حذف شد!");
    } catch (error) {
      console.error("Error deleting image:", error);
      toastError("خطا در حذف تصویر", "خطا");
    } finally {
      setIsDeleting(null);
    }
  };

  const handleAddImages = async () => {
    if (selectedFiles.length === 0) {
      toastError("حداقل یک تصویر انتخاب کنید", "خطای اعتبارسنجی");
      return;
    }

    try {
      setIsSubmitting(true);
      const formData = new FormData();
      selectedFiles.forEach((file) => formData.append("files", file));
      formData.append("enable_cropping", "true");

      const response = await authFetch(`${URLs.fastapi.personnel}/${personnel.id}/images`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || `خطا در افزودن تصاویر: ${response.status}`);
      }

      toastSuccess(`${selectedFiles.length} تصویر با موفقیت اضافه شدند!`);
      resetSelectedImages();
      await reloadPersonnelImages();
    } catch (error) {
      console.error("Error adding images:", error);
      toastError(error instanceof Error ? error.message : "خطا در افزودن تصاویر", "خطا");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div
      className={styles.overlay}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="مدیریت تصاویر پرسنل"
    >
      <section className={`${styles.modalCard} ${styles.imageManagerModal} app-modal-card`} onMouseDown={(event) => event.stopPropagation()}>
        <header className={styles.header}>
          <div className={styles.titleCluster}>
            <div className={styles.iconBox} aria-hidden="true">
              🖼️
            </div>
            <div>
              <h2 className={styles.title}>مدیریت تصاویر پرسنل</h2>
              <p className={styles.subtitle}>افزودن، مشاهده و حذف تصاویر ثبت‌شده</p>
            </div>
          </div>
          <button type="button" className={styles.closeButton} onClick={onClose} aria-label="بستن مدیریت تصاویر">
            ×
          </button>
        </header>

        <main className={`${styles.body} ${styles.imageManagerBody}`}>
          <input ref={fileInputRef} type="file" accept="image/*" multiple onChange={handleFileSelect} hidden />

          <section className={`${styles.sectionCard} ${styles.imageUploadSection}`}>
            <div className={styles.imageUploadToolbar}>
              <div className={styles.imageUploadHeading}>
                <h3 className={styles.sectionTitle}>افزودن تصویر جدید</h3>
                <p className={styles.sectionHint}>حداکثر ۱۰ تصویر</p>
              </div>

              <div className={styles.imageUploadActions}>
                {selectedFiles.length > 0 && <span className={styles.counterBadge}>{selectedFiles.length} انتخاب‌شده</span>}
                <button type="button" className={`${styles.secondaryAction} ${styles.imagePickerButton}`} onClick={() => fileInputRef.current?.click()}>
                  <span aria-hidden="true">📁</span>
                  انتخاب تصویر
                </button>
              </div>
            </div>

            {previewUrls.length > 0 && (
              <>
                <div className={styles.previewGrid}>
                  {previewUrls.map((url, index) => (
                    <div key={`${url}-${index}`} className={styles.imageCard}>
                      <img src={url} alt={`پیش‌نمایش تصویر ${index + 1}`} loading="lazy" decoding="async" className={styles.imagePreview} />
                      <div className={styles.imageOverlay}>
                        <button type="button" onClick={() => removeImage(index)} className={styles.iconAction} aria-label={`حذف پیش‌نمایش تصویر ${index + 1}`}>
                          ×
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className={styles.footer}>
                  <button type="button" className={styles.secondaryAction} onClick={resetSelectedImages} disabled={isSubmitting}>
                    پاک کردن انتخاب‌ها
                  </button>
                  <button type="button" className={styles.primaryAction} onClick={handleAddImages} disabled={isSubmitting}>
                    {isSubmitting ? <span className={styles.inlineSpinner} aria-hidden="true" /> : <span aria-hidden="true">📤</span>}
                    {isSubmitting ? "در حال آپلود..." : "آپلود تصاویر"}
                  </button>
                </div>
              </>
            )}
          </section>

          <section className={styles.sectionCard}>
            <div className={styles.sectionHeader}>
              <div>
                <h3 className={styles.sectionTitle}>📸 تصاویر موجود</h3>
                <p className={styles.sectionHint}>تصاویر از endpoint احراز هویت‌شده دریافت و به صورت امن به blob تبدیل می‌شوند.</p>
              </div>
              <span className={styles.counterBadge}>{personnelImages.length} تصویر</span>
            </div>

            {personnelImages.length === 0 ? (
              <div className={styles.emptyState}>
                <span className={styles.emptyIcon} aria-hidden="true">
                  🖼️
                </span>
                <p className={styles.emptyTitle}>هیچ تصویری یافت نشد</p>
                <p className={styles.emptyText}>برای این پرسنل هنوز تصویری ثبت نشده است.</p>
              </div>
            ) : (
              <div className={styles.existingGrid}>
                {personnelImages.map((image) => {
                  const isLoading = loadingImages.has(image.id);
                  const isDeletingThis = isDeleting === image.id;
                  return (
                    <div key={image.id} className={styles.imageCard}>
                      <img src={imageUrls.get(image.id) || FALLBACK_IMAGE} alt={`تصویر ${fullName}`} loading="lazy" decoding="async" className={styles.imagePreview} />
                      <div className={styles.imageOverlay}>
                        <button type="button" onClick={() => handleDeleteImage(image.id)} className={styles.iconAction} title="حذف تصویر" aria-label={`حذف تصویر ${fullName}`} disabled={isDeletingThis}>
                          {isDeletingThis ? "⏳" : "🗑️"}
                        </button>
                      </div>
                      {(isLoading || isDeletingThis) && (
                        <div className={styles.loadingOverlay}>
                          <div className={styles.spinner} aria-label="در حال بارگذاری" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <div className={styles.footer}>
            <button type="button" onClick={onClose} className={styles.secondaryAction}>
              بستن
            </button>
          </div>
        </main>
      </section>
    </div>,
    document.body,
  );
}
