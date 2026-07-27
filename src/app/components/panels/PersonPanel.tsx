// src/app/components/panels/PersonPanel.tsx

"use client";

import { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import PersonCard from "./PersonCard";
import LoadingSpinner from "../ui/LoadingSpinner";
import ErrorDisplay from "../ui/ErrorDisplay";
import { useTheme } from "../../providers/ThemeProvider";
import { URLs } from "../../config/urls";
import type { LogMediaLike } from "../../utils/logMedia";
import type { DetectionPerson } from "../hooks/useDetections";
import type { LogCategory } from "../../utils/logConfidence";

const FacePreviewModal = dynamic(() => import("../modals/FacePreviewModal"), { ssr: false });
const ClipPreviewModal = dynamic(() => import("../modals/ClipPreviewModal"), { ssr: false });
const LogDetailModal = dynamic(() => import("../modals/LogDetailModal"), { ssr: false });

type PersonPanelProps = {
  title: string;
  subtitle: string;
  persons: DetectionPerson[];
  isLoading: boolean;
  error: string;
  onRefresh: () => void;
  onPersonClick?: (personName: string, logId?: number, personnelId?: number) => void;
  emptyMessage?: string;
  maxVisibleCards?: number;
  height?: number | string;
  imageWidth?: number;
  scale?: number;
  orientation?: "vertical" | "horizontal";
  headerPlacement?: "top" | "inline";
  compactEmptyState?: boolean;
  showFooter?: boolean;
  category?: LogCategory;
  draggableCards?: boolean;
  draggedPersonId?: number | null;
  onCardDragStart?: (event: React.DragEvent<HTMLDivElement>, person: DetectionPerson, category: LogCategory) => void;
  onCardDragEnd?: (event: React.DragEvent<HTMLDivElement>) => void;
};

const PersonPanel: React.FC<PersonPanelProps> = ({
  title,
  subtitle,
  persons = [], // Add default empty array
  isLoading,
  error,
  onRefresh,
  onPersonClick,
  emptyMessage = "در حال اسکن...",
  maxVisibleCards = 4,
  height = "100%",
  imageWidth,
  scale = 1,
  orientation = "vertical",
  headerPlacement = "top",
  compactEmptyState = false,
  showFooter = true,
  category,
  draggableCards = false,
  draggedPersonId = null,
  onCardDragStart,
  onCardDragEnd,
}) => {
  const { theme } = useTheme();
  const [localPersons, setLocalPersons] = useState<typeof persons>(persons || []); // Ensure it's always an array
  const [isSilentLoading, setIsSilentLoading] = useState(false);
  const [hoveredCard, setHoveredCard] = useState<number | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [selectedImagePersonName, setSelectedImagePersonName] = useState<string>("");
  const [selectedVideo, setSelectedVideo] = useState<{ url: string; personName: string } | null>(null);
  const [selectedLogDetail, setSelectedLogDetail] = useState<(LogMediaLike & Record<string, unknown>) | null>(null);

  const contentRef = useRef<HTMLDivElement>(null);

  // Scale-dependent dimensions
  const HEADER_MIN_HEIGHT = 80 * scale;
  const FOOTER_MIN_HEIGHT = 45 * scale;
  const CARD_MIN_HEIGHT = 95 * scale;
  const NORMAL_CARD_HEIGHT = `clamp(${116 * scale}px, ${9 * scale}rem, ${210 * scale}px)`;
  const GAP = 8 * scale;

  useEffect(() => {
    const safePersons = Array.isArray(persons) ? persons : [];
    const shouldAnimate = localPersons.length > 0 && !isLoading;
    const delay = shouldAnimate ? 100 : 0;

    const loadingTimer = shouldAnimate
      ? window.setTimeout(() => setIsSilentLoading(true), 0)
      : null;

    const updateTimer = window.setTimeout(() => {
      setLocalPersons(safePersons);
      setIsSilentLoading(false);

      if (contentRef.current && safePersons.length > localPersons.length) {
        contentRef.current.scrollTo({ top: 0, behavior: "smooth" });
      }
    }, delay);

    return () => {
      if (loadingTimer !== null) window.clearTimeout(loadingTimer);
      window.clearTimeout(updateTimer);
    };
  }, [persons, isLoading, localPersons.length]);

  // Handle showing image
  const handleShowImage = (imageUrl: string, personName: string) => {
    console.log("Received in PersonPanel:", { imageUrl, personName });

    if (!imageUrl) {
      console.error("❌ No image URL provided");
      return;
    }

    if (imageUrl.startsWith("blob:")) {
      console.log("Blob URL detected, showing directly");
      setSelectedImage(imageUrl);
      setSelectedImagePersonName(personName);
      return;
    }

    if (imageUrl.startsWith("data:image")) {
      console.log("Base64 image detected");
      setSelectedImage(imageUrl);
      setSelectedImagePersonName(personName);
      return;
    }

    let fullUrl = imageUrl;
    if (imageUrl.startsWith("/")) {
      fullUrl = `${URLs.fastapi.base}${imageUrl}`;
    } else if (!imageUrl.startsWith("http")) {
      fullUrl = `${URLs.fastapi.base}/${imageUrl}`;
    }

    console.log("Full image URL:", fullUrl);
    setSelectedImage(fullUrl);
    setSelectedImagePersonName(personName);
  };

  // Handle showing video
  const handleShowVideo = (videoUrl: string, personName: string) => {
    console.log("Received in PersonPanel:", { videoUrl, personName });

    if (!videoUrl) {
      console.error("❌ No video URL provided");
      return;
    }

    let fullUrl = videoUrl;
    if (videoUrl.startsWith("/")) {
      fullUrl = `${URLs.fastapi.base}${videoUrl}`;
    } else if (!videoUrl.startsWith("http")) {
      fullUrl = `${URLs.fastapi.base}/${videoUrl}`;
    }

    console.log("Full video URL:", fullUrl);
    setSelectedVideo({ url: fullUrl, personName });
  };

  const handleShowDetails = (person: Record<string, unknown> & { id?: number; logId?: number }) => {
    // The detail modal loads the complete record from GET /api/v1/logs/{log_id}.
    setSelectedLogDetail(person as unknown as LogMediaLike & Record<string, unknown>);
  };

  const handleCloseDetails = () => {
    setSelectedLogDetail(null);
  };

  const handleCloseImage = () => {
    setSelectedImage(null);
    setSelectedImagePersonName("");
  };

  const handleCloseVideo = () => {
    setSelectedVideo(null);
  };

  const glassStyle = {
    background: theme === "dark" ? "linear-gradient(145deg, rgba(16, 18, 27, 0.95), rgba(20, 22, 35, 0.9))" : "linear-gradient(145deg, rgba(255, 255, 255, 0.95), rgba(248, 250, 255, 0.9))",
    backdropFilter: "blur(20px)",
    border: "1px solid var(--card-border)",
    boxShadow: theme === "dark" ? "0 20px 40px -15px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(var(--accent-rgb), 0.1) inset" : "0 20px 40px -15px rgba(var(--accent-rgb), 0.2), 0 0 0 1px rgba(var(--accent-rgb), 0.1) inset",
  };

  const textColors = {
    primary: theme === "dark" ? "#ffffff" : "#1e293b",
    secondary: theme === "dark" ? "#94a3b8" : "#64748b",
    accent: "var(--accent)",
    accentLight: "var(--hover-bg)",
    success: "#10b981",
    warning: "#f59e0b",
    danger: "#ef4444",
  };

  // Calculate scaled image width
  const scaledImageWidth = imageWidth ? imageWidth * scale : 80 * scale;

  return (
    <>
      <div
        style={{
          ...glassStyle,
          borderRadius: `${24 * scale}px`,
          height: height,
          width: "100%",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          position: "relative",
          transition: "all 0.3s ease",
          zIndex: 1,
        }}
      >
        {/* Animated gradient border */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: `${2 * scale}px`,
            background: "linear-gradient(90deg, transparent, var(--accent), var(--accent-2), var(--accent), transparent)",
            backgroundSize: "200% 100%",
            animation: "borderFlow 3s linear infinite",
            zIndex: 10,
          }}
        />

        {/* Silent loading indicator */}
        {isSilentLoading && (
          <div
            style={{
              position: "absolute",
              top: `${10 * scale}px`,
              right: `${10 * scale}px`,
              width: `${8 * scale}px`,
              height: `${8 * scale}px`,
              borderRadius: "50%",
              background: textColors.accent,
              boxShadow: `0 0 ${10 * scale}px ${textColors.accent}`,
              animation: "pulseGlow 1.5s infinite",
              zIndex: 20,
            }}
          />
        )}

        {headerPlacement === "top" && (
          <div
            style={{
              background: "linear-gradient(180deg, rgba(var(--accent-rgb), 0.1) 0%, transparent 100%)",
              padding: `${18 * scale}px ${20 * scale}px`,
              borderBottom: "1px solid rgba(var(--accent-rgb), 0.15)",
              textAlign: "center" as const,
              minHeight: `${HEADER_MIN_HEIGHT}px`,
              height: "auto",
              flexShrink: 0,
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              position: "relative",
            }}
          >
            <h3
              style={{
                fontSize: `${1.3 * scale}rem`,
                fontWeight: "700",
                marginBottom: `${4 * scale}px`,
                color: textColors.accent,
                lineHeight: 1.2,
                textShadow: theme === "dark" ? "0 0 10px var(--accent-glow)" : "0 2px 4px rgba(var(--accent-rgb), 0.2)",
              }}
            >
              {title}
            </h3>
            <p
              style={{
                fontSize: `${0.75 * scale}rem`,
                color: textColors.secondary,
                lineHeight: 1.2,
                letterSpacing: `${0.3 * scale}px`,
              }}
            >
              {subtitle}
            </p>

            <div
              style={{
                position: "absolute",
                left: `${16 * scale}px`,
                top: "50%",
                transform: "translateY(-50%)",
                display: "flex",
                alignItems: "center",
                gap: `${6 * scale}px`,
                background: theme === "dark" ? "rgba(16, 18, 27, 0.6)" : "rgba(255, 255, 255, 0.6)",
                padding: `${4 * scale}px ${10 * scale}px`,
                borderRadius: `${30 * scale}px`,
                border: "1px solid rgba(16, 185, 129, 0.3)",
                backdropFilter: "blur(4px)",
              }}
            >
              <div
                style={{
                  width: `${8 * scale}px`,
                  height: `${8 * scale}px`,
                  borderRadius: "50%",
                  background: textColors.success,
                  animation: "pulseLive 1.5s infinite",
                }}
              />
              <span
                style={{
                  fontSize: `${0.65 * scale}rem`,
                  color: textColors.success,
                  fontWeight: "700",
                  letterSpacing: `${0.5 * scale}px`,
                }}
              >
                LIVE
              </span>
            </div>

            <div
              style={{
                position: "absolute",
                right: `${16 * scale}px`,
                top: "50%",
                transform: "translateY(-50%)",
                background: textColors.accentLight,
                padding: `${4 * scale}px ${12 * scale}px`,
                borderRadius: `${30 * scale}px`,
                border: "1px solid rgba(var(--accent-rgb), 0.4)",
              }}
            >
              <span
                style={{
                  fontSize: `${0.75 * scale}rem`,
                  fontWeight: "700",
                  color: textColors.accent,
                }}
              >
                {Array.isArray(localPersons) ? localPersons.length : 0} نفر
              </span>
            </div>
          </div>
        )}

        {/* Content Area */}
        <div
          ref={contentRef}
          style={{
            flex: 1,
            overflowY: orientation === "horizontal" ? "hidden" : "auto",
            overflowX: orientation === "horizontal" ? "auto" : "hidden",
            padding: headerPlacement === "inline" ? `${9 * scale}px` : `${16 * scale}px`,
            display: "flex",
            flexDirection: orientation === "horizontal" ? "row" : "column",
            alignItems: orientation === "horizontal" ? "center" : undefined,
            gap: `${GAP}px`,
            minHeight: 0,
            opacity: isSilentLoading ? 0.97 : 1,
            transition: "opacity 0.2s ease",
            background: "radial-gradient(circle at 50% 0%, rgba(var(--accent-rgb), 0.05) 0%, transparent 70%)",
            position: "relative",
            zIndex: 2,
            direction: "rtl",
          }}
        >
          {headerPlacement === "inline" && (
            <div
              style={{
                flex: orientation === "horizontal" ? `0 0 clamp(${150 * scale}px, 15vw, ${190 * scale}px)` : undefined,
                minWidth: orientation === "horizontal" ? `${145 * scale}px` : undefined,
                minHeight: orientation === "horizontal" ? NORMAL_CARD_HEIGHT : `${86 * scale}px`,
                height: orientation === "horizontal" ? NORMAL_CARD_HEIGHT : undefined,
                alignSelf: orientation === "horizontal" ? "center" : "stretch",
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                gap: `${7 * scale}px`,
                padding: `${12 * scale}px ${14 * scale}px`,
                borderRadius: `${16 * scale}px`,
                border: "1px solid rgba(var(--accent-rgb), 0.24)",
                background: "linear-gradient(145deg, rgba(var(--accent-rgb), 0.13), rgba(var(--accent-rgb), 0.035))",
                boxShadow: "0 10px 24px rgba(var(--accent-rgb), 0.08)",
                flexShrink: 0,
              }}
              aria-label={`${title}، ${localPersons.length} مورد`}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: `${8 * scale}px` }}>
                <h3
                  style={{
                    margin: 0,
                    color: textColors.accent,
                    fontSize: `${1.02 * scale}rem`,
                    fontWeight: 800,
                    lineHeight: 1.35,
                  }}
                >
                  {title}
                </h3>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    minWidth: `${34 * scale}px`,
                    height: `${25 * scale}px`,
                    padding: `0 ${8 * scale}px`,
                    borderRadius: `${30 * scale}px`,
                    background: textColors.accentLight,
                    border: "1px solid rgba(var(--accent-rgb), 0.35)",
                    color: textColors.accent,
                    fontSize: `${0.7 * scale}rem`,
                    fontWeight: 800,
                    whiteSpace: "nowrap",
                  }}
                >
                  {localPersons.length} مورد
                </span>
              </div>
              <p
                style={{
                  margin: 0,
                  color: textColors.secondary,
                  fontSize: `${0.72 * scale}rem`,
                  lineHeight: 1.65,
                  whiteSpace: "normal",
                }}
              >
                {subtitle}
              </p>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: `${5 * scale}px`,
                  color: textColors.success,
                  fontSize: `${0.62 * scale}rem`,
                  fontWeight: 700,
                }}
              >
                <span
                  style={{
                    width: `${7 * scale}px`,
                    height: `${7 * scale}px`,
                    borderRadius: "50%",
                    background: textColors.success,
                    animation: "pulseLive 1.5s infinite",
                  }}
                />
                LIVE
              </span>
            </div>
          )}
          {isLoading && (!Array.isArray(localPersons) || localPersons.length === 0) ? (
            Array.from({ length: Math.min(4, maxVisibleCards) }).map((_, index) => (
              <div
                key={`loading-${index}`}
                style={{
                  background: theme === "dark" ? "linear-gradient(90deg, rgba(255,255,255,0.03), rgba(var(--accent-rgb), 0.05), rgba(255,255,255,0.03))" : "linear-gradient(90deg, rgba(0,0,0,0.02), rgba(var(--accent-rgb), 0.05), rgba(0,0,0,0.02))",
                  backgroundSize: "200% 100%",
                  animation: "shimmer 1.5s infinite",
                  borderRadius: `${16 * scale}px`,
                  padding: `${12 * scale}px`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  minHeight: `clamp(${CARD_MIN_HEIGHT}px, ${9 * scale}rem, ${210 * scale}px)`,
                  height: "auto",
                  border: "1px solid rgba(var(--accent-rgb), 0.1)",
                }}
              >
                <LoadingSpinner size="small" color={textColors.accent} />
              </div>
            ))
          ) : error ? (
            <div
              style={{
                padding: `${30 * scale}px`,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                height: "100%",
                minHeight: `${250 * scale}px`,
                background: theme === "dark" ? "rgba(239, 68, 68, 0.05)" : "rgba(239, 68, 68, 0.03)",
                borderRadius: `${20 * scale}px`,
                border: `1px solid ${textColors.danger}30`,
              }}
            >
              <div
                style={{
                  width: `${60 * scale}px`,
                  height: `${60 * scale}px`,
                  borderRadius: `${30 * scale}px`,
                  background: `${textColors.danger}20`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: `${15 * scale}px`,
                  fontSize: `${2 * scale}rem`,
                  animation: "shake 0.5s ease-in-out",
                }}
              >
                ⚠️
              </div>
              <ErrorDisplay message={error} onRetry={onRefresh} type="error" />
            </div>
          ) : Array.isArray(localPersons) && localPersons.length > 0 ? (
            localPersons.map((person, index) => (
              <div
                key={person.id}
                draggable={Boolean(draggableCards && category)}
                onDragStart={(event) => {
                  if (!category || !onCardDragStart) return;
                  onCardDragStart(event, person, category);
                }}
                onDragEnd={onCardDragEnd}
                onMouseEnter={() => setHoveredCard(person.id)}
                onMouseLeave={() => setHoveredCard(null)}
                style={{
                  transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                  transform: isSilentLoading
                    ? "translateX(2px)"
                    : hoveredCard === person.id
                      ? `translateY(-${2 * scale}px)`
                      : "translateX(0)",
                  opacity: draggedPersonId === person.id ? 0.45 : isSilentLoading ? 0.98 : 1,
                  flex: orientation === "horizontal" ? "0 0 clamp(28rem, 44vw, 36rem)" : undefined,
                  minWidth: orientation === "horizontal" ? "28rem" : undefined,
                  height: orientation === "horizontal" ? NORMAL_CARD_HEIGHT : undefined,
                  minHeight: orientation === "horizontal" ? NORMAL_CARD_HEIGHT : undefined,
                  alignSelf: orientation === "horizontal" ? "center" : undefined,
                  flexShrink: 0,
                  position: "relative" as const,
                  zIndex: hoveredCard === person.id ? 10 : 1,
                  cursor: draggableCards ? "grab" : undefined,
                }}
              >
                {index === 0 && !isSilentLoading && (
                  <div
                    style={{
                      position: "absolute",
                      top: `${-4 * scale}px`,
                      right: `${10 * scale}px`,
                      background: textColors.accent,
                      color: theme === "dark" ? "#000" : "#fff",
                      fontSize: `${0.6 * scale}rem`,
                      fontWeight: "700",
                      padding: `${2 * scale}px ${8 * scale}px`,
                      borderRadius: `${20 * scale}px`,
                      zIndex: 20,
                      boxShadow: `0 ${2 * scale}px ${8 * scale}px ${textColors.accent}`,
                      animation: "slideIn 0.3s ease-out",
                    }}
                  >
                    جدید
                  </div>
                )}
                <PersonCard
                  person={person}
                  isLatest={index === 0}
                  onClick={onPersonClick}
                  isHovered={hoveredCard === person.id}
                  onShowImage={handleShowImage}
                  onShowVideo={handleShowVideo}
                  onShowDetails={handleShowDetails}
                  imageWidth={scaledImageWidth}
                  scale={scale}
                  layout={orientation}
                  category={category}
                />
              </div>
            ))
          ) : (
            <div
              style={{
                background: theme === "dark" ? "linear-gradient(145deg, rgba(255,255,255,0.02), rgba(var(--accent-rgb), 0.02))" : "linear-gradient(145deg, rgba(0,0,0,0.02), rgba(var(--accent-rgb), 0.02))",
                borderRadius: `${20 * scale}px`,
                padding: compactEmptyState ? `${12 * scale}px ${16 * scale}px` : `${30 * scale}px ${20 * scale}px`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                height: compactEmptyState ? "auto" : "100%",
                minHeight: compactEmptyState ? `${86 * scale}px` : `${250 * scale}px`,
                flex: compactEmptyState ? "1 1 260px" : undefined,
                border: `${compactEmptyState ? 1 : 2}px dashed rgba(var(--accent-rgb), 0.3)`,
                color: textColors.secondary,
                fontSize: `${0.9 * scale}rem`,
                textAlign: "center" as const,
                animation: compactEmptyState ? "none" : "pulse 3s infinite",
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexDirection: compactEmptyState ? "row" : "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: `${(compactEmptyState ? 10 : 15) * scale}px`,
                  width: "100%",
                }}
              >
                <div
                  style={{
                    width: `${(compactEmptyState ? 38 : 70) * scale}px`,
                    height: `${(compactEmptyState ? 38 : 70) * scale}px`,
                    borderRadius: `${(compactEmptyState ? 19 : 35) * scale}px`,
                    background: textColors.accentLight,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    animation: compactEmptyState ? "none" : "float 3s ease-in-out infinite",
                    border: "1px solid rgba(var(--accent-rgb), 0.3)",
                    flexShrink: 0,
                  }}
                >
                  <span style={{ fontSize: `${(compactEmptyState ? 1.1 : 2) * scale}rem` }}>🔍</span>
                </div>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: compactEmptyState ? "flex-start" : "center",
                    gap: `${4 * scale}px`,
                    textAlign: compactEmptyState ? "right" : "center",
                  }}
                >
                  <span style={{ fontSize: `${(compactEmptyState ? 0.82 : 1) * scale}rem`, fontWeight: "600", color: textColors.accent }}>{emptyMessage}</span>
                  <span style={{ fontSize: `${(compactEmptyState ? 0.66 : 0.75) * scale}rem`, color: textColors.secondary }}>منتظر تشخیص چهره‌های جدید...</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {showFooter && (
          <div
            style={{
              padding: `${8 * scale}px ${16 * scale}px`,
              borderTop: "1px solid rgba(var(--accent-rgb), 0.1)",
              background: "linear-gradient(0deg, rgba(var(--accent-rgb), 0.05) 0%, transparent 100%)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              minHeight: `${FOOTER_MIN_HEIGHT}px`,
              height: "auto",
              flexShrink: 0,
              position: "relative",
              zIndex: 5,
            }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: `${8 * scale}px` }}>
            {Array.isArray(localPersons) && localPersons.length > 0 && (
              <span
                style={{
                  fontSize: `${0.65 * scale}rem`,
                  color: textColors.secondary,
                  display: "flex",
                  alignItems: "center",
                  gap: `${4 * scale}px`,
                }}
              >
                <span style={{ color: textColors.success }}>●</span>
                میانگین اطمینان: {((localPersons.reduce((acc, p) => acc + p.confidence, 0) / localPersons.length) * 100).toFixed(0)}%
              </span>
            )}
          </div>

          {error && (
            <button
              onClick={onRefresh}
              style={{
                padding: `${4 * scale}px ${12 * scale}px`,
                borderRadius: `${30 * scale}px`,
                background: `${textColors.danger}15`,
                color: textColors.danger,
                border: `1px solid ${textColors.danger}30`,
                cursor: "pointer",
                fontSize: `${0.7 * scale}rem`,
                fontWeight: "600",
                transition: "all 0.2s ease",
                display: "flex",
                alignItems: "center",
                gap: `${5 * scale}px`,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = `${textColors.danger}25`;
                e.currentTarget.style.transform = `scale(1.02)`;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = `${textColors.danger}15`;
                e.currentTarget.style.transform = "scale(1)";
              }}
            >
              <span>↻</span>
              تلاش مجدد
            </button>
          )}
          </div>
        )}
      </div>

      {/* Face Preview Modal */}
      {selectedImage && <FacePreviewModal imageUrl={selectedImage} personName={selectedImagePersonName} onClose={handleCloseImage} />}

      {/* Clip Preview Modal */}
      {selectedVideo && <ClipPreviewModal videoUrl={selectedVideo.url} personName={selectedVideo.personName} onClose={handleCloseVideo} />}

      {selectedLogDetail && (
        <LogDetailModal
          isOpen
          log={selectedLogDetail}
          onClose={handleCloseDetails}
          title="جزئیات کامل لاگ"
          initialFocus="face"
        />
      )}

      <style>{`
        @keyframes pulseLive {
          0%, 100% {
            opacity: 1;
            transform: scale(1);
            box-shadow: 0 0 0 0 ${textColors.success}80;
          }
          50% {
            opacity: 0.8;
            transform: scale(1.1);
            box-shadow: 0 0 ${10 * scale}px ${textColors.success};
          }
        }

        @keyframes pulseGlow {
          0%, 100% {
            opacity: 0.5;
            transform: scale(1);
          }
          50% {
            opacity: 1;
            transform: scale(1.5);
          }
        }

        @keyframes borderFlow {
          0% {
            background-position: 200% 0;
          }
          100% {
            background-position: -200% 0;
          }
        }

        @keyframes shimmer {
          0% {
            background-position: 200% 0;
          }
          100% {
            background-position: -200% 0;
          }
        }

        @keyframes float {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-5px);
          }
        }

        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateX(-${10 * scale}px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        @keyframes shake {
          0%, 100% {
            transform: translateX(0);
          }
          25% {
            transform: translateX(-5px);
          }
          75% {
            transform: translateX(5px);
          }
        }

        ::-webkit-scrollbar {
          width: ${5 * scale}px;
        }
        ::-webkit-scrollbar-track {
          background: rgba(var(--accent-rgb), 0.05);
          border-radius: ${10 * scale}px;
        }
        ::-webkit-scrollbar-thumb {
          background: var(--accent-gradient);
          border-radius: ${10 * scale}px;
          border: 1px solid ${theme === "dark" ? "rgba(255,255,255,0.1)" : "rgba(255,255,255,0.5)"};
        }
        ::-webkit-scrollbar-thumb:hover {
          background: var(--accent-gradient);
        }

        div {
          scrollbar-width: thin;
          scrollbar-color: var(--accent) transparent;
        }

        .smooth-scroll {
          scroll-behavior: smooth;
        }
      `}</style>
    </>
  );
};

export default PersonPanel;
