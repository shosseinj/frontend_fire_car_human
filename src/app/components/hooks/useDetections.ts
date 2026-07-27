// src/app/components/hooks/useDetections.ts

import { useMemo } from "react";
import { useDetectionSubscriber } from "./useVideoStream";
import { logBodyUrl, logFaceUrl, logUnknownFacesUrl, logVideoUrl } from "../../utils/logMedia";
import { compareDateTimeValues } from "../../utils/dateUtils";
import {
  confidenceGroupToCategory,
  confidenceToCategory,
  normalizeConfidenceThresholds,
  type ConfidenceThresholds,
  type LogCategory,
  type LogConfidenceGroup,
} from "../../utils/logConfidence";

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
  face_image_path?: string | null;
  face_thumbnail?: string | null;
  body_image_url?: string | null;
  body_image_path?: string | null;
  body_thumbnail?: string | null;
  full_frame_url?: string | null;
  full_frame_path?: string | null;
  image_url?: string | null;
  image_path?: string | null;
  video_url?: string | null;
  video_path?: string | null;
  unknown_faces_url?: string | null;
  unknown_faces_path?: string | null;
  access_granted?: boolean | null;
  room_id?: number | null;
  room_name?: string | null;
  camera_name?: string | null;
  camera_id?: number | string | null;
  section_name?: string | null;
  building_name?: string | null;
  log_type?: string | null;
  ref_img_id?: number | null;
  updated_at?: string | null;
  updated_at_utc?: string | null;
  media_version?: string | number | null;
  logId?: number;
  side: LogCategory;
};

type RawDetection = Partial<DetectionPerson> & {
  id?: number;
  face_image_base64?: string | null;
  body_image_base64?: string | null;
  classification?: LogConfidenceGroup;
};

type UseDetectionsOptions = {
  fallbackThresholds?: ConfidenceThresholds;
  preferEffectiveThresholds?: boolean;
};

const base64ToImageUrl = (base64: string): string => {
  if (!base64) return "";
  if (base64.startsWith("http") || base64.startsWith("data:") || base64.startsWith("blob:")) {
    return base64;
  }
  return `data:image/jpeg;base64,${base64}`;
};

const getFaceImage = (item: RawDetection): string => {
  if (item.face_image_base64) return base64ToImageUrl(item.face_image_base64);
  return logFaceUrl(item) || "";
};

const getBodyImage = (item: RawDetection): string => {
  if (item.body_image_base64) return base64ToImageUrl(item.body_image_base64);
  return logBodyUrl(item) || "";
};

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

    rawDetections.forEach((rawItem) => {
      const item = rawItem as RawDetection;
      if (!item?.id) return;

      const personValue = item.full_name || item.person || "";
      const normalizedPersonValue = personValue.trim();
      const isUnknownPerson = item.classification === "unknown" ||
        !normalizedPersonValue ||
        normalizedPersonValue === "ناشناس" ||
        normalizedPersonValue === "Unknown" ||
        normalizedPersonValue.includes("Unknown");
      const confidence = Number.isFinite(Number(item.confidence))
        ? Number(item.confidence)
        : 0;

      // The backend classification is authoritative because it is resolved with the
      // effective per-camera thresholds. Older REST payloads do not include it, so
      // retain the frontend threshold calculation as a compatibility fallback.
      const side: LogCategory = item.classification
        ? confidenceGroupToCategory(item.classification)
        : isValidSide(item.side)
          ? item.side
          : confidenceToCategory(confidence, thresholds);

      const mediaLike = { ...item, id: item.id, logId: item.id };
      const personData: DetectionPerson = {
        id: item.id,
        person: normalizedPersonValue || "Unknown",
        personnel_id: item.personnel_id ?? null,
        area: item.area || item.room_name || item.camera_name || "بدون ناحیه",
        full_name: item.full_name || undefined,
        confidence,
        detection_time: item.detection_time || "",
        face_image_url: getFaceImage(mediaLike),
        face_image_path: item.face_image_path || null,
        face_thumbnail: item.face_thumbnail || null,
        body_image_url: getBodyImage(mediaLike),
        body_image_path: item.body_image_path || null,
        body_thumbnail: item.body_thumbnail || null,
        full_frame_url: item.full_frame_url || null,
        full_frame_path: item.full_frame_path || null,
        image_url: item.image_url || null,
        image_path: item.image_path || null,
        video_url: item.video_url || logVideoUrl(mediaLike),
        video_path: item.video_path || null,
        unknown_faces_url: item.unknown_faces_url || logUnknownFacesUrl(mediaLike),
        unknown_faces_path: item.unknown_faces_path || null,
        access_granted: item.access_granted ?? null,
        room_id: item.room_id ?? null,
        room_name: item.room_name || null,
        camera_name: item.camera_name || null,
        camera_id: item.camera_id ?? null,
        section_name: item.section_name || null,
        building_name: item.building_name || null,
        log_type: item.log_type || null,
        ref_img_id: item.ref_img_id ?? null,
        updated_at: item.updated_at ?? null,
        updated_at_utc: item.updated_at_utc ?? null,
        media_version:
          item.media_version ?? item.updated_at_utc ?? item.updated_at ?? item.ref_img_id ?? null,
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
