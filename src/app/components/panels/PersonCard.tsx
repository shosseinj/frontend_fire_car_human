// src/app/components/panels/PersonCard.tsx

"use client";

import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "../../providers/ThemeProvider";
import { humanLogBodyUrl, humanLogFaceUrl, humanLogSnapshotUrl, LogMediaLike, withMediaVersion } from "../../utils/logMedia";
import type { LogCategory } from "../../utils/logConfidence";
import type { DetectionPerson } from "../hooks/useDetections";
import { isJalaliDateTimeValue, jalaliToGregorian, parseDateTimeValue } from "../../utils/dateUtils";

const WEBSOCKET_JALALI_TIME_ZONE = "Asia/Tehran";
const JALALI_DATE_TIME_PARTS_PATTERN =
  /^(1[2-5]\d{2})[/-](\d{1,2})[/-](\d{1,2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?$/;
const PERSON_CARD_IMAGE_TIMEOUT_MS = 4_500;
const PERSON_CARD_IMAGE_MAX_RETRIES = 1;

const timezonePartsFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: WEBSOCKET_JALALI_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});
const jalaliLocalDateFormatter = new Intl.DateTimeFormat(
  "fa-IR-u-ca-persian-nu-latn",
  { year: "numeric", month: "2-digit", day: "2-digit" },
);
const jalaliUtcDateFormatter = new Intl.DateTimeFormat(
  "fa-IR-u-ca-persian-nu-latn",
  { year: "numeric", month: "2-digit", day: "2-digit", timeZone: "UTC" },
);
const localTimeFormatter = new Intl.DateTimeFormat("fa-IR-u-nu-latn", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});
const utcTimeFormatter = new Intl.DateTimeFormat("fa-IR-u-nu-latn", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
  timeZone: "UTC",
});

const getTimeZoneOffsetMilliseconds = (date: Date, timeZone: string): number | null => {
  try {
    const parts = timeZone === WEBSOCKET_JALALI_TIME_ZONE
      ? timezonePartsFormatter.formatToParts(date)
      : new Intl.DateTimeFormat("en-US", {
          timeZone,
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hourCycle: "h23",
        }).formatToParts(date);

    const values: Partial<Record<Intl.DateTimeFormatPartTypes, number>> = {};
    parts.forEach((part) => {
      if (part.type !== "literal") values[part.type] = Number(part.value);
    });

    const { year, month, day, hour, minute, second } = values;
    if (
      year === undefined ||
      month === undefined ||
      day === undefined ||
      hour === undefined ||
      minute === undefined ||
      second === undefined
    ) {
      return null;
    }

    const equivalentUtc = Date.UTC(year, month - 1, day, hour, minute, second);
    const roundedTimestamp = Math.floor(date.getTime() / 1000) * 1000;
    return equivalentUtc - roundedTimestamp;
  } catch {
    return null;
  }
};

const parseWebSocketJalaliDateTime = (value: string): Date | null => {
  const match = value.match(JALALI_DATE_TIME_PARTS_PATTERN);
  if (!match) return null;

  const [, jalaliYear, jalaliMonth, jalaliDay, hour, minute, second = "0"] = match;
  const [gregorianYear, gregorianMonth, gregorianDay] = jalaliToGregorian(
    Number(jalaliYear),
    Number(jalaliMonth),
    Number(jalaliDay),
  );

  const wallClockTimestamp = Date.UTC(
    gregorianYear,
    gregorianMonth - 1,
    gregorianDay,
    Number(hour),
    Number(minute),
    Number(second),
  );

  // Resolve the named backend timezone dynamically instead of hard-coding +03:30.
  // The second pass handles timezone-offset transitions safely.
  let instantTimestamp = wallClockTimestamp;
  for (let pass = 0; pass < 2; pass += 1) {
    const offset = getTimeZoneOffsetMilliseconds(
      new Date(instantTimestamp),
      WEBSOCKET_JALALI_TIME_ZONE,
    );
    if (offset === null) return null;
    instantTimestamp = wallClockTimestamp - offset;
  }

  const parsed = new Date(instantTimestamp);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const getLocalDetectionDateTime = (timeValue: string) => {
  const rawValue = timeValue?.trim();
  if (!rawValue) return { date: "", time: "" };

  const isJalaliValue = isJalaliDateTimeValue(rawValue);
  const parsedDate = isJalaliValue
    ? parseWebSocketJalaliDateTime(rawValue)
    : parseDateTimeValue(rawValue);

  if (!parsedDate) {
    if (isJalaliValue) {
      const [date = "", time = ""] = rawValue.replace("T", " ").split(/\s+/, 2);
      return { date, time };
    }
    return { date: "", time: "" };
  }

  return {
    date: (isJalaliValue ? jalaliUtcDateFormatter : jalaliLocalDateFormatter)
      .format(parsedDate),
    time: (isJalaliValue ? utcTimeFormatter : localTimeFormatter)
      .format(parsedDate),
  };
};

type PersonCardProps = {
  person: DetectionPerson;
  isLatest?: boolean;
  isHovered?: boolean;
  onClick?: (personName: string, logId?: number, personnelId?: number) => void;
  onShowImage?: (imageUrl: string, personName: string) => void;
  onShowVideo?: (videoUrl: string, personName: string) => void;
  onShowDetails?: (person: DetectionPerson) => void;
  imageWidth?: number;
  scale?: number;
  layout?: "vertical" | "horizontal";
  category?: LogCategory;
};

const PersonCard: React.FC<PersonCardProps> = ({
  person,
  isLatest = false,
  isHovered = false,
  onClick,
  onShowImage,
  onShowVideo,
  onShowDetails,
  imageWidth = 60,
  scale = 1,
  layout = "vertical",
  category,
}) => {
  const router = useRouter();
  const { theme } = useTheme();
  const [imageStatus, setImageStatus] = useState({
    url: "",
    loaded: false,
    error: false,
  });
  const [imageRetryAttempt, setImageRetryAttempt] = useState(0);
  const [localHovered, setLocalHovered] = useState(false);

  const hovered = isHovered || localHovered;
  const isHorizontalLayout = layout === "horizontal";
  const cardHeight = `clamp(${116 * scale}px, ${9 * scale}rem, ${210 * scale}px)`;
  const media = person as LogMediaLike;
  const bodyImageUrl = humanLogBodyUrl(media) || "";
  const faceImageUrl = humanLogFaceUrl(media) || "";
  const snapshotImageUrl = humanLogSnapshotUrl(media) || "";
  // Recent-detection payloads use body_image_base64 (and some deployments use
  // body_image_64). Person cards must show that body frame before any face or
  // snapshot fallback, without synthesizing media endpoints that may return 404.
  const imageCandidates = useMemo(
    () => Array.from(
      new Set([bodyImageUrl, faceImageUrl, snapshotImageUrl].filter(Boolean)),
    ),
    [bodyImageUrl, faceImageUrl, snapshotImageUrl],
  );
  const [imageCandidateIndex, setImageCandidateIndex] = useState(0);
  const imageSetKey = useMemo(
    () =>
      [
        person.id,
        category ?? "",
        person.media_version ?? person.updated_at_utc ?? person.updated_at ?? person.ref_img_id ?? "",
        ...imageCandidates,
      ].join("\u0001"),
    [
      category,
      imageCandidates,
      person.id,
      person.media_version,
      person.ref_img_id,
      person.updated_at,
      person.updated_at_utc,
    ],
  );
  const previousImageSetKeyRef = useRef(imageSetKey);

  // Do not reset image state in a passive mount effect. Cached and data-URL images
  // can load before that effect runs, which used to clear the successful onLoad
  // result and leave the card spinner visible forever.
  useLayoutEffect(() => {
    if (previousImageSetKeyRef.current === imageSetKey) return;
    previousImageSetKeyRef.current = imageSetKey;
    setImageCandidateIndex(0);
    setImageRetryAttempt(0);
    setImageStatus({ url: "", loaded: false, error: false });
  }, [imageSetKey]);

  const rawDisplayImageUrl = imageCandidates[imageCandidateIndex] || "";
  const selectedBodyThumbnail = Boolean(
    rawDisplayImageUrl && bodyImageUrl && rawDisplayImageUrl === bodyImageUrl,
  );
  const versionedDisplayImageUrl = withMediaVersion(
    rawDisplayImageUrl,
    person.media_version ?? person.updated_at_utc ?? person.updated_at ?? person.ref_img_id,
  );
  const displayImageUrl = useMemo(() => {
    if (!versionedDisplayImageUrl) return versionedDisplayImageUrl;
    if (
      versionedDisplayImageUrl.startsWith("data:") ||
      versionedDisplayImageUrl.startsWith("blob:")
    ) {
      return versionedDisplayImageUrl;
    }

    let requestUrl = versionedDisplayImageUrl;
    if (requestUrl.startsWith("/api/protected-media?")) {
      const separator = requestUrl.includes("?") ? "&" : "?";
      requestUrl = `${requestUrl}${separator}person_card=1`;
    }
    if (imageRetryAttempt > 0) {
      const separator = requestUrl.includes("?") ? "&" : "?";
      requestUrl = `${requestUrl}${separator}card_retry=${imageRetryAttempt}`;
    }
    return requestUrl;
  }, [imageRetryAttempt, versionedDisplayImageUrl]);
  const imageLoaded = imageStatus.url === displayImageUrl && imageStatus.loaded;
  const imageError = imageStatus.url === displayImageUrl && imageStatus.error;

  const handleImageFailure = useCallback(() => {
    const canRetryCurrentCandidate =
      Boolean(versionedDisplayImageUrl) &&
      !versionedDisplayImageUrl.startsWith("data:") &&
      !versionedDisplayImageUrl.startsWith("blob:") &&
      imageRetryAttempt < PERSON_CARD_IMAGE_MAX_RETRIES;

    if (canRetryCurrentCandidate) {
      setImageStatus({ url: "", loaded: false, error: false });
      setImageRetryAttempt((currentAttempt) => currentAttempt + 1);
      return;
    }

    if (imageCandidateIndex + 1 < imageCandidates.length) {
      setImageStatus({ url: "", loaded: false, error: false });
      setImageRetryAttempt(0);
      setImageCandidateIndex((currentIndex) =>
        currentIndex === imageCandidateIndex ? currentIndex + 1 : currentIndex,
      );
      return;
    }

    setImageStatus({ url: displayImageUrl, loaded: false, error: true });
  }, [
    displayImageUrl,
    imageCandidateIndex,
    imageCandidates.length,
    imageRetryAttempt,
    versionedDisplayImageUrl,
  ]);

  useEffect(() => {
    if (!displayImageUrl || imageLoaded || imageError) return;

    const timeoutId = window.setTimeout(
      handleImageFailure,
      PERSON_CARD_IMAGE_TIMEOUT_MS,
    );
    return () => window.clearTimeout(timeoutId);
  }, [displayImageUrl, handleImageFailure, imageError, imageLoaded]);

  const localDetectionDateTime = useMemo(
    () => getLocalDetectionDateTime(person.detection_time),
    [person.detection_time],
  );

  const openPersonPage = () => {
    const query = new URLSearchParams();
    if (person.logId) query.set("logId", String(person.logId));
    if (person.personnel_id) {
      query.set("personnel_id", String(person.personnel_id));
    }
    const queryString = query.toString();
    router.push(
      `/person/${encodeURIComponent(person.person)}${queryString ? `?${queryString}` : ""}`,
    );
  };

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onClick) {
      onClick(person.person, person.logId, person.personnel_id ?? undefined);
    } else {
      openPersonPage();
    }
  };

  const handleDetailClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onShowDetails) {
      onShowDetails(person);
      return;
    }
    if (onClick) {
      onClick(person.person, person.logId, person.personnel_id ?? undefined);
      return;
    }
    openPersonPage();
  };

  const getGlassStyle = () => {
    if (theme === "dark") {
      return {
        background: hovered ? "linear-gradient(145deg, rgba(30, 35, 50, 0.98), rgba(20, 25, 40, 0.95))" : "linear-gradient(145deg, rgba(20, 25, 35, 0.9), rgba(15, 20, 30, 0.85))",
        backdropFilter: "blur(16px)",
        WebkitBackdropFilter: "blur(16px)",
        border: hovered ? "1px solid rgba(var(--accent-rgb), 0.6)" : "1px solid rgba(var(--accent-rgb), 0.25)",
        boxShadow: hovered ? "0 20px 40px rgba(var(--accent-rgb), 0.2), 0 0 0 1px rgba(var(--accent-rgb), 0.3) inset, 0 0 20px var(--accent-glow)" : "0 10px 30px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.08) inset",
      };
    }
    return {
      background: hovered ? "linear-gradient(145deg, rgba(255, 255, 255, 0.99), rgba(245, 250, 255, 0.97))" : "linear-gradient(145deg, rgba(255, 255, 255, 0.95), rgba(250, 252, 255, 0.9))",
      backdropFilter: "blur(16px)",
      WebkitBackdropFilter: "blur(16px)",
      border: hovered ? "1px solid rgba(var(--accent-rgb), 0.6)" : "1px solid rgba(var(--accent-rgb), 0.25)",
      boxShadow: hovered ? "0 20px 40px rgba(var(--accent-rgb), 0.15), 0 0 0 1px rgba(var(--accent-rgb), 0.2) inset" : "0 10px 30px rgba(0, 0, 0, 0.08), 0 0 0 1px rgba(255, 255, 255, 0.6) inset",
    };
  };

  const glassStyle = getGlassStyle();

  const displayName = (() => {
    const fullName = person?.full_name || person?.person || "Unknown";
    if (fullName && typeof fullName === "string") {
      if (fullName.match(/Unknown #\d+/)) {
        return fullName.replace(/Unknown #(\d+)/, (match, number) => `ناشناس ${number}#`);
      }
    }
    return fullName;
  })();

  const getConfidenceColor = () => {
    if (person.confidence > 0.7) return "#10b981";
    if (person.confidence > 0.4) return "#f59e0b";
    return "#ef4444";
  };

  const getConfidenceLabel = () => {
    if (person.confidence > 0.7) return "عالی";
    if (person.confidence > 0.4) return "خوب";
    return "پایین";
  };

  return (
    <div
      onClick={handleClick}
      onMouseEnter={() => setLocalHovered(true)}
      onMouseLeave={() => setLocalHovered(false)}
      style={{
        cursor: "pointer",
        position: "relative",
        overflow: "hidden",
        height: isHorizontalLayout ? "100%" : cardHeight,
        minHeight: cardHeight,
        display: "flex",
        alignItems: "center",
        transition: "all 300ms cubic-bezier(0.4, 0, 0.2, 1)",
        direction: "rtl",
        borderRadius: `${16 * scale}px`,
        ...glassStyle,
        transform: hovered ? `translateY(-${2 * scale}px)` : "translateY(0)",
      }}
    >
      {/* Image Section with Enhanced Effects */}
      <div
        style={{
          position: "relative",
          width: `${imageWidth}px`,
          maxWidth: isHorizontalLayout ? "48%" : "52%",
          minWidth: `${Math.max(112, Math.min(154, imageWidth))}px`,
          height: "100%",
          background: "color-mix(in srgb, var(--card-bg) 92%, var(--accent) 8%)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          overflow: "hidden",
          backdropFilter: "blur(8px)",
          borderRight: "1px solid rgba(var(--accent-rgb), 0.25)",
        }}
      >
        {displayImageUrl && !imageError ? (
          <>
            <img
              key={displayImageUrl}
              src={displayImageUrl}
              alt={displayName}
              loading="eager"
              fetchPriority={isLatest ? "high" : "auto"}
              decoding="async"
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: selectedBodyThumbnail ? "50% 12%" : "50% 30%",
                display: "block",
                opacity: imageLoaded ? 1 : 0,
                transition: "opacity 180ms ease, transform 400ms ease, filter 300ms ease",
                transformOrigin: selectedBodyThumbnail ? "50% 12%" : "50% 30%",
                transform: hovered ? "scale(1.02)" : "scale(1)",
                filter: hovered ? "brightness(1.15) saturate(1.1)" : "brightness(1) saturate(1)",
              }}
              onLoad={() =>
                setImageStatus({ url: displayImageUrl, loaded: true, error: false })
              }
              onError={handleImageFailure}
            />
            {!imageLoaded && (
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: theme === "dark" ? "rgba(0, 0, 0, 0.6)" : "rgba(255, 255, 255, 0.6)",
                  backdropFilter: "blur(6px)",
                  zIndex: 2,
                }}
              >
                <div
                  style={{
                    width: `${24 * scale}px`,
                    height: `${24 * scale}px`,
                    border: "2px solid var(--accent)",
                    borderTop: `2px solid transparent`,
                    borderRadius: "50%",
                    animation: "spin 1s linear infinite",
                  }}
                />
              </div>
            )}
          </>
        ) : (
          <div
            style={{
              fontSize: `${2 * scale}rem`,
              filter: "drop-shadow(0 4px 8px rgba(0,0,0,0.3))",
              opacity: hovered ? 1 : 0.8,
              transition: "all 300ms ease",
            }}
          >
            {person.type === "employee" ? "💼" : "👤"}
          </div>
        )}

        {/* Confidence Indicator Dot - Enhanced */}
        <div
          style={{
            position: "absolute",
            top: `${10 * scale}px`,
            right: `${10 * scale}px`,
            width: `${12 * scale}px`,
            height: `${12 * scale}px`,
            borderRadius: "50%",
            background: getConfidenceColor(),
            zIndex: 3,
            boxShadow: `0 0 ${18 * scale}px ${getConfidenceColor()}, 0 0 ${8 * scale}px rgba(0,0,0,0.4)`,
            border: `2px solid rgba(255,255,255,0.4)`,
            animation: person.confidence > 0.7 ? "pulse 2s ease-in-out infinite" : "none",
          }}
        />
      </div>

      {/* Content Section */}
      <div
        style={{
          flex: 1,
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: `clamp(${10 * scale}px, ${0.72 * scale}rem, ${16 * scale}px) clamp(${11 * scale}px, ${0.82 * scale}rem, ${18 * scale}px)`,
          minWidth: 0,
        }}
      >
        {/* Name Section */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: `${8 * scale}px`,
          }}
        >
          <h4
            style={{
              fontWeight: "700",
              fontSize: "var(--app-font-size-sm)",
              color: theme === "dark" ? "#ffffff" : "#1e293b",
              margin: 0,
              lineHeight: 1.3,
              textAlign: "right",
              flex: 1,
              wordBreak: "break-word",
            }}
          >
            {displayName}
          </h4>

          {/* Type Badge */}
          <span
            style={{
              padding: `${2 * scale}px ${8 * scale}px`,
              borderRadius: `${12 * scale}px`,
              fontSize: "var(--app-font-size-2xs)",
              fontWeight: "700",
              background: person.type === "employee" ? "var(--hover-bg)" : "rgba(168, 85, 247, 0.15)",
              color: person.type === "employee" ? "var(--accent)" : "var(--accent-2)",
              whiteSpace: "nowrap",
              flexShrink: 0,
            }}
          >
            {person.type === "employee" ? "کارمند" : "مهمان"}
          </span>
        </div>

        {/* Detail action: its space is always reserved so hover never shifts or hides metadata. */}
        <div
          onMouseDown={(event) => event.stopPropagation()}
          onClick={(event) => event.stopPropagation()}
          aria-hidden={!hovered}
          style={{
            display: "flex",
            minHeight: `${30 * scale}px`,
            marginTop: `${4 * scale}px`,
            marginBottom: `${4 * scale}px`,
            opacity: hovered ? 1 : 0,
            visibility: hovered ? "visible" : "hidden",
            pointerEvents: hovered ? "auto" : "none",
            transform: hovered ? "translateY(0)" : `translateY(${3 * scale}px)`,
            transition: "opacity 180ms ease, transform 180ms ease, visibility 180ms ease",
          }}
        >
          <button
            onClick={handleDetailClick}
            onMouseDown={(event) => event.stopPropagation()}
            onPointerDown={(event) => event.stopPropagation()}
            type="button"
            tabIndex={hovered ? 0 : -1}
            style={{
              background: "var(--accent-gradient)",
              color: "white",
              border: "none",
              padding: `${5 * scale}px ${11 * scale}px`,
              borderRadius: `${8 * scale}px`,
              cursor: "pointer",
              fontSize: "var(--app-font-size-2xs)",
              fontWeight: "700",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: `${5 * scale}px`,
              transition: "transform 180ms ease, box-shadow 180ms ease",
              width: "100%",
              minHeight: `${28 * scale}px`,
              boxShadow: "0 4px 12px rgba(var(--accent-rgb), 0.28)",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "translateY(-1px)";
              e.currentTarget.style.boxShadow = "0 6px 16px rgba(var(--accent-rgb), 0.38)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "translateY(0)";
              e.currentTarget.style.boxShadow = "0 4px 12px rgba(var(--accent-rgb), 0.28)";
            }}
          >
            <span>جزئیات</span>
          </button>
        </div>

        {/* Bottom Info Row */}
        <div
          style={{
            display: isHorizontalLayout ? "grid" : "flex",
            gridTemplateColumns: isHorizontalLayout ? "minmax(0, 1fr) auto" : undefined,
            alignItems: "center",
            justifyContent: "space-between",
            gap: `${6 * scale}px`,
            flexWrap: isHorizontalLayout ? undefined : "wrap",
            alignContent: "center",
            marginTop: "auto",
            minWidth: 0,
            width: "100%",
          }}
        >
          {/* Area Badge */}
          <span
            style={{
              fontSize: "var(--app-font-size-2xs)",
              color: "var(--accent)",
              fontWeight: "700",
              background: "var(--hover-bg)",
              padding: `${4 * scale}px ${8 * scale}px`,
              borderRadius: `${20 * scale}px`,
              border: "1px solid rgba(var(--accent-rgb), 0.2)",
              maxWidth: "100%",
              minWidth: 0,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
            title={person.area}
          >
            {person.area}
          </span>

          {/* Time Display - Jalali local value or browser-local conversion */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              background: "rgba(var(--accent-rgb), 0.08)",
              padding: `${3 * scale}px ${8 * scale}px`,
              borderRadius: `${14 * scale}px`,
              border: "1px solid rgba(var(--accent-rgb), 0.15)",
            }}
          >
            <span
              style={{
                fontSize: "var(--app-font-size-xs)",
                color: "var(--accent)",
                fontWeight: "700",
                direction: "ltr",
              }}
            >
              {localDetectionDateTime.time}
            </span>
            <span
              style={{
                fontSize: "var(--app-font-size-2xs)",
                color: theme === "dark" ? "#94a3b8" : "#64748b",
                fontWeight: "500",
              }}
            >
              {localDetectionDateTime.date}
            </span>
          </div>

          {/* Confidence Ring */}
          {person.confidence > 0 && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: `${6 * scale}px`,
                gridColumn: isHorizontalLayout ? "1 / -1" : undefined,
                width: isHorizontalLayout ? "100%" : undefined,
                minWidth: 0,
              }}
            >
              <div
                style={{
                  width: isHorizontalLayout ? "auto" : `${48 * scale}px`,
                  flex: isHorizontalLayout ? 1 : undefined,
                  minWidth: isHorizontalLayout ? `${90 * scale}px` : undefined,
                  height: `${7 * scale}px`,
                  background: theme === "dark" ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)",
                  borderRadius: `${3 * scale}px`,
                  overflow: "hidden",
                  border: "1px solid rgba(var(--accent-rgb), 0.1)",
                }}
              >
                <div
                  style={{
                    width: `${person.confidence * 100}%`,
                    height: "100%",
                    background: `linear-gradient(90deg, ${getConfidenceColor()}, ${getConfidenceColor()}ee)`,
                    borderRadius: `${3 * scale}px`,
                    transition: "width 400ms ease",
                    boxShadow: `0 0 8px ${getConfidenceColor()}80`,
                  }}
                />
              </div>
              <span
                style={{
                  fontSize: "var(--app-font-size-xs)",
                  fontWeight: "700",
                  color: getConfidenceColor(),
                  minWidth: `${35 * scale}px`,
                  textAlign: "center",
                }}
              >
                {(person.confidence * 100).toFixed(0)}%
              </span>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        @keyframes pulse {
          0%, 100% { 
            opacity: 1;
            transform: scale(1);
          }
          50% { 
            opacity: 0.7;
            transform: scale(1.1);
          }
        }

        @keyframes slideInUp {
          from {
            opacity: 0;
            transform: translateY(8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
};

export default memo(PersonCard);