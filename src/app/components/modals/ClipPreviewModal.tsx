// src/app/components/modals/ClipPreviewModal.tsx
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { safeMediaUrl } from "../../utils/safeMediaUrl";
import styles from "./AppModal.module.css";

type ClipPreviewModalProps = {
  videoUrl: string;
  personName: string;
  onClose: () => void;
};

export default function ClipPreviewModal({ videoUrl, personName, onClose }: ClipPreviewModalProps) {
  const [mounted, setMounted] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const safeVideoUrl = useMemo(
    () => safeMediaUrl(videoUrl, { allowImageData: false, allowBlob: true, allowExternalHttp: true }),
    [videoUrl],
  );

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

    const activeVideo = videoRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleEscape);
      activeVideo?.pause();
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
      aria-label="پیش‌نمایش ویدیو"
    >
      <section className={`${styles.modalCard} ${styles.videoCard} app-modal-card`} onMouseDown={(event) => event.stopPropagation()}>
        <header className={styles.header}>
          <div className={styles.titleGroup}>
            <div className={styles.iconBox} aria-hidden="true">🎬</div>
            <div>
              <h2 className={styles.title}>پیش‌نمایش ویدیو</h2>
              <p className={styles.subtitle}>{personName || "نامشخص"}</p>
            </div>
          </div>
          <div className={styles.headerActions}>
            {safeVideoUrl && (
              <a className={styles.openButton} href={safeVideoUrl} target="_blank" rel="noreferrer">
                باز کردن
              </a>
            )}
            <button type="button" onClick={onClose} className={styles.closeButton} aria-label="بستن پیش‌نمایش ویدیو">
              ×
            </button>
          </div>
        </header>

        <main className={styles.mediaStage}>
          {!safeVideoUrl || videoError ? (
            <div className={styles.errorState}>
              <span className={styles.stateIcon} aria-hidden="true">⚠️</span>
              <p className={styles.stateTitle}>ویدیو قابل نمایش نیست</p>
              <p className={styles.stateText}>آدرس ویدیو نامعتبر است یا مرورگر نتوانست آن را بارگذاری کند.</p>
            </div>
          ) : (
            <div className={styles.mediaFrame}>
              <video
                ref={videoRef}
                className={styles.video}
                controls
                autoPlay
                playsInline
                preload="metadata"
                onError={(event) => {
                  console.error("Video error:", event);
                  setVideoError(true);
                }}
              >
                <source src={safeVideoUrl} type="video/mp4" />
                مرورگر شما از ویدیو پشتیبانی نمی‌کند.
              </video>
            </div>
          )}
        </main>

        <footer className={styles.footer}>کنترل ویدیو از طریق پخش‌کننده | ESC برای بستن</footer>
      </section>
    </div>,
    document.body,
  );
}
