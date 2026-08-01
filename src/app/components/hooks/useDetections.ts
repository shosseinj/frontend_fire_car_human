// src/app/components/hooks/useDetections.ts

import { useMemo } from "react";
import { useDetectionSubscriber } from "./useVideoStream";
import { base64ToDataUrl } from "../../utils/logMedia";
import { compareDateTimeValues } from "../../utils/dateUtils";
import {
  confidenceGroupToCategory,
  confidenceToCategory,
  normalizeConfidenceThresholds,
  type ConfidenceThresholds,
  type LogCategory,
  type LogConfidenceGroup,
} from "../../utils/logConfidence";
import type { Detection } from "./detectionStore";

export type DetectionPerson = {
  id: number;
  person: string;
  personnel_id?: number | null;
  area: string;
  full_name?: string;
  confidence: number;
  detection_time: string;
  type: "guest" | "employee";
  face_image_url: string;
  face_image_base64?: string | null;
  face_thumbnail?: string | null;
  body_image_64?: string | null;
  body_image_base64?: string | null;
  body_image_url?: string | null;
  body_thumbnail?: string | null;
  snapshot_image_url?: string | null;
  video_url?: string | null;
  video_status?: string | null;
  face_video_url?: string | null;
  face_video_status?: string | null;
  unknown_faces_url?: string | null;
  unknown_faces_path?: string | null;
  access_granted?: boolean | null;
  counts_for_attendance?: boolean | null;
  room_id?: number | null;
  room_name?: string | null;
  camera_name?: string | null;
  camera_id?: number | string | null;
  section_id?: number | null;
  section_name?: string | null;
  building_id?: number | null;
  building_name?: string | null;
  log_type?: string | null;
  ref_img_id?: number | string | null;
  updated_at?: string | null;
  updated_at_utc?: string | null;
  media_version?: string | number | null;
  image_kind?: string | null;
  logId?: number;
  side: LogCategory;
};

type RawDetection = Detection & {
  classification?: LogConfidenceGroup;
};

type UseDetectionsOptions = {
  fallbackThresholds?: ConfidenceThresholds;
  preferEffectiveThresholds?: boolean;
};

const getFaceImage = (item: RawDetection): string =>
  base64ToDataUrl(item.face_image_base64) || "";

const getBodyImage = (item: RawDetection): string =>
  base64ToDataUrl(item.body_image_base64) ||
  base64ToDataUrl(item.body_image_64) ||
  "";

const isValidSide = (value: unknown): value is LogCategory =>
  value === "left" || value === "middle" || value === "right";

export function useDetections(options: UseDetectionsOptions = {}) {
  const {
    detections: rawDetections,
    isLoading,
    error,
    isConnected,
    refresh,
  } = useDetectionSubscriber();
  const fallbackLowLevel = options.fallbackThresholds?.lowLevel;
  const fallbackHighLevel = options.fallbackThresholds?.highLevel;
  const thresholds = useMemo(
    () =>
      normalizeConfidenceThresholds({
        lowLevel: fallbackLowLevel,
        highLevel: fallbackHighLevel,
      }),
    [fallbackLowLevel, fallbackHighLevel],
  );

  const grouped = useMemo(() => {
    const leftLogs: DetectionPerson[] = [];
    const middleLogs: DetectionPerson[] = [];
    const rightLogs: DetectionPerson[] = [];
    const guests: DetectionPerson[] = [];
    const employees: DetectionPerson[] = [];

    rawDetections.forEach((item: RawDetection) => {
      if (!item?.id) return;

      const backendPerson = item.person?.trim() || "Unknown";
      const displayName = item.full_name?.trim() || backendPerson;
      const normalizedDisplayName = displayName.toLocaleLowerCase();
      const isUnknownPerson =
        item.classification === "unknown" ||
        backendPerson.toLocaleLowerCase() === "unknown" ||
        normalizedDisplayName === "ناشناس" ||
        normalizedDisplayName.includes("unknown");
      const confidence = Number.isFinite(Number(item.confidence))
        ? Number(item.confidence)
        : 0;

      // The backend classification is authoritative because it is resolved with the
      // effective per-camera thresholds. REST-only bootstrap data keeps the frontend
      // threshold calculation as a compatibility fallback.
      const side: LogCategory = item.classification
        ? confidenceGroupToCategory(item.classification)
        : isValidSide((item as unknown as { side?: unknown }).side)
          ? (item as unknown as { side: LogCategory }).side
          : confidenceToCategory(confidence, thresholds);

      const mediaLike = { ...item, id: item.id, logId: item.id };
      const personData: DetectionPerson = {
        id: item.id,
        person: backendPerson,
        personnel_id: item.personnel_id ?? null,
        area: item.area || item.room_name || item.camera_name || "بدون ناحیه",
        full_name: item.full_name || undefined,
        confidence,
        detection_time: item.detection_time || "",
        face_image_url: getFaceImage(mediaLike),
        face_image_base64: item.face_image_base64 ?? null,
        face_thumbnail: item.face_thumbnail || null,
        // Preserve the raw live-detection body payload. PersonCard uses
        // body_image_64 as its first-priority image instead of relying on a
        // derived body_image_url value that can lose the original field.
        body_image_64: item.body_image_64 ?? null,
        body_image_base64: item.body_image_base64 ?? null,
        body_image_url: item.body_image_url || getBodyImage(mediaLike),
        body_thumbnail: item.body_thumbnail || null,
        snapshot_image_url: item.snapshot_image_url || null,
        video_url: item.video_url || null,
        video_status: item.video_status || null,
        face_video_url: item.face_video_url || null,
        face_video_status: item.face_video_status || null,
        unknown_faces_url: item.unknown_faces_url || null,
        unknown_faces_path: item.unknown_faces_path || null,
        access_granted: item.access_granted ?? null,
        counts_for_attendance: item.counts_for_attendance ?? null,
        room_id: item.room_id ?? null,
        room_name: item.room_name || null,
        camera_name: item.camera_name || null,
        camera_id: item.camera_id ?? null,
        section_id: item.section_id ?? null,
        section_name: item.section_name || null,
        building_id: item.building_id ?? null,
        building_name: item.building_name || null,
        log_type: item.log_type || null,
        ref_img_id: item.ref_img_id ?? null,
        updated_at: item.updated_at ?? null,
        updated_at_utc: item.updated_at_utc ?? null,
        image_kind: item.image_kind || null,
        media_version:
          item.media_version ??
          item.updated_at_utc ??
          item.updated_at ??
          item.ref_img_id ??
          null,
        type: isUnknownPerson ? "guest" : "employee",
        logId: item.id,
        side,
      };

      if (isUnknownPerson) guests.push(personData);
      else employees.push(personData);

      if (side === "left") leftLogs.push(personData);
      else if (side === "right") rightLogs.push(personData);
      else middleLogs.push(personData);
    });

    const sortByTime = (first: DetectionPerson, second: DetectionPerson) =>
      compareDateTimeValues(second.detection_time, first.detection_time);

    leftLogs.sort(sortByTime);
    middleLogs.sort(sortByTime);
    rightLogs.sort(sortByTime);
    guests.sort(sortByTime);
    employees.sort(sortByTime);

    return { leftLogs, middleLogs, rightLogs, guests, employees };
  }, [rawDetections, thresholds, options.preferEffectiveThresholds]);

  return {
    ...grouped,
    isLoading,
    error,
    isConnected,
    refresh,
  };
}
