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
  created_at_jalali: string;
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
  canAddImages?: boolean;
  canDeleteImages?: boolean;
  baseUrl: string;
  onImageAdded?: () => void | Promise<void>;
};

const FALLBACK_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240' viewBox='0 0 240 240'%3E%3Crect width='240' height='240' rx='28' fill='%230f172a'/%3E%3Ctext x='120' y='132' font-size='58' text-anchor='middle' fill='%2394a3b8'%3E🖼%EF%B8%8F%3C/text%3E%3C/svg%3E";

const revokeBlobUrl = (value?: string | null) => {
  if (value?.startsWith("blob:")) URL.revokeObjectURL(value);
};

export default function ImageModal({ isOpen, onClose, personnel, onDeleteImage, onImageAdded, canAddImages = true, canDeleteImages = true }: ImageModalProps) {
  const [mounted, setMounted] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingImageIds, setDeletingImageIds] = useState<Set<number>>(new Set());
  const [selectedImageIds, setSelectedImageIds] = useState<Set<number>>(new Set());
  const [imageUrls, setImageUrls] = useState<Map<number, string>>(new Map());
  const [displayedImages, setDisplayedImages] = useState<PersonnelImage[]>(personnel.images || []);
  const [loadingImages, setLoadingImages] = useState<Set<number>>(new Set());

  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrlsRef = useRef<string[]>([]);
  const fullName = `${personnel.fname || ""} ${personnel.lname || ""}`.trim() || "پرسنل";
  const personnelImages = useMemo(() => displayedImages, [displayedImages]);

  useEffect(() => {
    const nextImages = personnel.images || [];
    setDisplayedImages(nextImages);
    const availableIds = new Set(nextImages.map((image) => image.id));
    setSelectedImageIds((current) =>
      new Set(Array.from(current).filter((imageId) => availableIds.has(imageId))),
    );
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

  const removeDeletedImagesFromView = useCallback((imageIds: Iterable<number>) => {
    const deletedIds = new Set(imageIds);
    if (deletedIds.size === 0) return;

    setDisplayedImages((current) =>
      current.filter((image) => !deletedIds.has(image.id)),
    );
    setSelectedImageIds((current) =>
      new Set(Array.from(current).filter((imageId) => !deletedIds.has(imageId))),
    );
    setImageUrls((prev) => {
      const next = new Map(prev);
      deletedIds.forEach((imageId) => {
        revokeBlobUrl(next.get(imageId));
        next.delete(imageId);
      });
      return next;
    });
  }, []);

  const toggleExistingImageSelection = useCallback((imageId: number) => {
    setSelectedImageIds((current) => {
      const next = new Set(current);
      if (next.has(imageId)) next.delete(imageId);
      else next.add(imageId);
      return next;
    });
  }, []);

  const handleDeleteImage = async (imageId: number) => {
    setDeletingImageIds((current) => new Set(current).add(imageId));
    try {
      await onDeleteImage(imageId);
      removeDeletedImagesFromView([imageId]);
      toastSuccess("تصویر با موفقیت حذف شد!");
    } catch (error) {
      console.error("Error deleting image:", error);
      toastError("خطا در حذف تصویر", "خطا");
    } finally {
      setDeletingImageIds((current) => {
        const next = new Set(current);
        next.delete(imageId);
        return next;
      });
    }
  };

  const handleDeleteSelectedImages = async () => {
    const imageIds = Array.from(selectedImageIds);
    if (imageIds.length === 0) return;

    setDeletingImageIds((current) => new Set([...current, ...imageIds]));
    const results = await Promise.allSettled(
      imageIds.map(async (imageId) => {
        await onDeleteImage(imageId);
        return imageId;
      }),
    );

    const deletedIds = results.flatMap((result) =>
      result.status === "fulfilled" ? [result.value] : [],
    );
    removeDeletedImagesFromView(deletedIds);
    setDeletingImageIds((current) => {
      const next = new Set(current);
      imageIds.forEach((imageId) => next.delete(imageId));
      return next;
    });

    const failedCount = results.length - deletedIds.length;
    if (deletedIds.length > 0) {
      toastSuccess(`${deletedIds.length.toLocaleString("fa-IR")} تصویر با موفقیت حذف شد!`);
    }
    if (failedCount > 0) {
      toastError(
        `${failedCount.toLocaleString("fa-IR")} تصویر حذف نشد. دوباره تلاش کنید.`,
        "حذف ناقص",
      );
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
          {canAddImages && <input ref={fileInputRef} type="file" accept="image/*" multiple onChange={handleFileSelect} hidden />}

          {canAddImages && <section className={`${styles.sectionCard} ${styles.imageUploadSection}`}>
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
                    <div key={`${url}-${index}`} className={`${styles.imageCard} ${styles.imageManagerCard}`}>
                      <img src={url} alt={`پیش‌نمایش تصویر ${index + 1}`} loading="lazy" decoding="async" className={styles.imagePreview} />
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className={`${styles.iconAction} ${styles.imageCornerAction} ${styles.imageRemoveAction}`}
                        aria-label={`حذف پیش‌نمایش تصویر ${index + 1}`}
                        title="حذف از انتخاب"
                      >
                        ×
                      </button>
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
          </section>}

          <section className={styles.sectionCard}>
            <div className={styles.sectionHeader}>
              <div>
                <h3 className={styles.sectionTitle}>📸 تصاویر موجود</h3>
                <p className={styles.sectionHint}>{canDeleteImages ? "برای حذف گروهی، تصاویر مورد نظر را انتخاب کنید." : "تصاویر ثبت‌شده برای این پرسنل"}</p>
              </div>
              <div className={styles.existingImageActions}>
                <span className={styles.counterBadge}>{personnelImages.length} تصویر</span>
                {canDeleteImages && selectedImageIds.size > 0 && (
                  <>
                    <button
                      type="button"
                      className={`${styles.secondaryAction} ${styles.clearImageSelectionButton}`}
                      onClick={() => setSelectedImageIds(new Set())}
                      disabled={deletingImageIds.size > 0}
                    >
                      لغو انتخاب ({selectedImageIds.size.toLocaleString("fa-IR")})
                    </button>
                    <button
                      type="button"
                      className={`${styles.dangerButton} ${styles.bulkDeleteImagesButton}`}
                      onClick={() => void handleDeleteSelectedImages()}
                      disabled={deletingImageIds.size > 0}
                    >
                      🗑️ حذف تصاویر انتخاب‌شده
                    </button>
                  </>
                )}
              </div>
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
                  const isDeletingThis = deletingImageIds.has(image.id);
                  const isSelected = selectedImageIds.has(image.id);
                  return (
                    <div
                      key={image.id}
                      className={`${styles.imageCard} ${styles.imageManagerCard}`}
                      data-selected={isSelected ? "true" : "false"}
                    >
                      <img src={imageUrls.get(image.id) || FALLBACK_IMAGE} alt={`تصویر ${fullName}`} loading="lazy" decoding="async" className={styles.imagePreview} />
                      {canDeleteImages && <label className={styles.imageSelectionControl} title={isSelected ? "لغو انتخاب تصویر" : "انتخاب تصویر"}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleExistingImageSelection(image.id)}
                          disabled={isDeletingThis}
                          aria-label={`انتخاب تصویر ${fullName}`}
                        />
                        <span aria-hidden="true">{isSelected ? "✓" : ""}</span>
                      </label>}
                      {canDeleteImages && <button
                        type="button"
                        onClick={() => void handleDeleteImage(image.id)}
                        className={`${styles.iconAction} ${styles.imageCornerAction} ${styles.imageDeleteAction}`}
                        title="حذف تصویر"
                        aria-label={`حذف تصویر ${fullName}`}
                        disabled={isDeletingThis}
                      >
                        {isDeletingThis ? "⏳" : "🗑️"}
                      </button>}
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
