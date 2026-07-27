// src/app/components/modals/FacePreviewModal.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { resolveMediaPath } from "../../utils/logMedia";
import styles from "./AppModal.module.css";

type FacePreviewModalProps = {
  imageUrl: string;
  personName: string;
  onClose: () => void;
};

export default function FacePreviewModal({ imageUrl, personName, onClose }: FacePreviewModalProps) {
  const [mounted, setMounted] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);
  const safeImageUrl = useMemo(() => resolveMediaPath(imageUrl), [imageUrl]);

  useEffect(() => {
    const timer = window.setTimeout(() => setMounted(true), 0);
    return () => {
      window.clearTimeout(timer);
      setMounted(false);
    };
  }, []);

  useEffect(() => {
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
  }, [onClose]);

  if (!mounted) return null;

  return createPortal(
    <div
      className={styles.overlay}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="پیش‌نمایش چهره"
    >
      <section className={`${styles.modalCard} app-modal-card`} onMouseDown={(event) => event.stopPropagation()}>
        <header className={styles.header}>
          <div className={styles.titleGroup}>
            <div className={styles.iconBox} aria-hidden="true">🖼️</div>
            <div>
              <h2 className={styles.title}>پیش‌نمایش چهره</h2>
              <p className={styles.subtitle}>{personName || "نامشخص"}</p>
            </div>
          </div>
          <div className={styles.headerActions}>
            {safeImageUrl && (
              <a className={styles.openButton} href={safeImageUrl} target="_blank" rel="noreferrer">
                باز کردن
              </a>
            )}
            <button type="button" onClick={onClose} className={styles.closeButton} aria-label="بستن پیش‌نمایش چهره">
              ×
            </button>
          </div>
        </header>

        <main className={styles.mediaStage}>
          {!safeImageUrl || imageError ? (
            <div className={styles.errorState}>
              <span className={styles.stateIcon} aria-hidden="true">⚠️</span>
              <p className={styles.stateTitle}>تصویر قابل نمایش نیست</p>
              <p className={styles.stateText}>آدرس تصویر نامعتبر است یا بارگذاری آن با خطا مواجه شد.</p>
            </div>
          ) : (
            <>
              {!imageLoaded && (
                <div className={styles.loadingState}>
                  <div className={styles.spinner} aria-label="در حال بارگذاری تصویر" />
                  <p className={styles.stateText}>در حال بارگذاری تصویر...</p>
                </div>
              )}
              <div className={styles.mediaFrame}>
                <img
                  src={safeImageUrl}
                  decoding="async"
                  alt={personName || "پیش‌نمایش چهره"}
                  className={`${styles.image} ${imageLoaded ? "" : styles.hidden}`}
                  onLoad={() => setImageLoaded(true)}
                  onError={() => {
                    setImageLoaded(true);
                    setImageError(true);
                  }}
                />
              </div>
            </>
          )}
        </main>

        <footer className={styles.footer}>ESC برای بستن | کلیک بیرون از پنجره برای خروج</footer>
      </section>
    </div>,
    document.body,
  );
}
