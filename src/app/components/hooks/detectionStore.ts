import type { LogConfidenceGroup } from "../../utils/logConfidence";

export interface Detection {
  id: number;
  person: string;
  full_name?: string;
  personnel_id?: number | null;
  area: string;
  confidence: number;
  detection_time: string;
  face_image_base64?: string | null;
  body_image_base64?: string | null;
  face_image_url?: string | null;
  face_image_path?: string | null;
  face_thumbnail?: string | null;
  body_image_url?: string | null;
  body_image_path?: string | null;
  body_thumbnail?: string | null;
  snapshot_image_url?: string | null;
  snapshot_thumbnail?: string | null;
  full_frame_url?: string | null;
  full_frame_path?: string | null;
  image_url?: string | null;
  image_path?: string | null;
  video_url?: string | null;
  video_path?: string | null;
  face_video_url?: string | null;
  unknown_faces_url?: string | null;
  unknown_faces_path?: string | null;
  access_granted?: boolean | null;
  counts_for_attendance?: boolean | null;
  room_id?: number | null;
  room_name?: string | null;
  camera_name?: string | null;
  section_name?: string | null;
  building_name?: string | null;
  log_type?: string | null;
  ref_img_id?: number | null;
  classification?: LogConfidenceGroup;
  camera_id?: number | string | null;
  created_at?: string | null;
  created_at_utc?: string | null;
  created_at_local?: string | null;
  created_at_jalali?: string | null;
  updated_at?: string | null;
  updated_at_utc?: string | null;
  updated_at_local?: string | null;
  updated_at_jalali?: string | null;
  media_version?: string | number | null;
}

type DetectionListener = (detections: Detection[]) => void;

type MutationGuard = {
  startedAt: number;
  expectedPerson?: string;
  expectedConfidence?: number;
};

const MUTATION_GUARD_MS = 30_000;

let detections: Detection[] = [];
let listeners: DetectionListener[] = [];
const mutationGuards = new Map<number, MutationGuard>();

const normalizeId = (value: number | string) => Number(value);

const broadcast = () => {
  listeners.forEach((listener) => listener(detections));
};

const activeMutationGuard = (logId: number): MutationGuard | null => {
  const guard = mutationGuards.get(logId);
  if (!guard) return null;
  if (Date.now() - guard.startedAt <= MUTATION_GUARD_MS) return guard;
  mutationGuards.delete(logId);
  return null;
};

const sameExpectedValue = (incoming: Detection, guard: MutationGuard) => {
  if (guard.expectedPerson !== undefined && incoming.person !== guard.expectedPerson) {
    return false;
  }

  if (
    guard.expectedConfidence !== undefined &&
    Math.abs(Number(incoming.confidence) - guard.expectedConfidence) > 0.000001
  ) {
    return false;
  }

  return true;
};

const mergeAtIndex = (index: number, incoming: Partial<Detection> & { id: number }) => {
  const existing = detections[index];
  detections = [
    ...detections.slice(0, index),
    { ...existing, ...incoming, id: existing.id },
    ...detections.slice(index + 1),
  ];
};

export const getDetectionSnapshot = () => detections;

export const subscribeToDetections = (listener: DetectionListener) => {
  listeners.push(listener);
  return () => {
    listeners = listeners.filter((candidate) => candidate !== listener);
  };
};

export const addNewDetection = (detection: Detection) => {
  const logId = normalizeId(detection.id);
  if (!Number.isFinite(logId)) return;

  const existingIndex = detections.findIndex((item) => Number(item.id) === logId);
  if (existingIndex >= 0) {
    if (activeMutationGuard(logId)) return;
    mergeAtIndex(existingIndex, { ...detection, id: logId });
  } else {
    detections = [{ ...detection, id: logId }, ...detections].slice(0, 100);
  }
  broadcast();
};

export const mergeRecentDetections = (
  incomingDetections: Detection[],
  options: { mutationRefreshLogId?: number | null } = {},
) => {
  let changed = false;
  const mutationRefreshLogId = options.mutationRefreshLogId ?? null;

  incomingDetections.forEach((incoming) => {
    const logId = normalizeId(incoming.id);
    if (!Number.isFinite(logId)) return;

    const existingIndex = detections.findIndex((item) => Number(item.id) === logId);
    const isMutationRefresh = mutationRefreshLogId !== null && logId === mutationRefreshLogId;
    const guard = activeMutationGuard(logId);

    if (existingIndex >= 0) {
      if (guard && (!isMutationRefresh || !sameExpectedValue(incoming, guard))) return;
      mergeAtIndex(existingIndex, { ...incoming, id: logId });
      changed = true;
      return;
    }

    detections = [{ ...incoming, id: logId }, ...detections].slice(0, 100);
    changed = true;
  });

  if (changed) broadcast();
};


export const replaceRecentDetections = (
  incomingDetections: Detection[],
  options: { mutationRefreshLogId?: number | null } = {},
) => {
  const mutationRefreshLogId = options.mutationRefreshLogId ?? null;
  const existingById = new Map(detections.map((item) => [Number(item.id), item]));
  const next: Detection[] = [];
  const seen = new Set<number>();

  incomingDetections.forEach((incoming) => {
    const logId = normalizeId(incoming.id);
    if (!Number.isFinite(logId) || seen.has(logId)) return;
    seen.add(logId);

    const existing = existingById.get(logId);
    const guard = activeMutationGuard(logId);
    const isMutationRefresh = mutationRefreshLogId !== null && logId === mutationRefreshLogId;

    if (guard && existing && (!isMutationRefresh || !sameExpectedValue(incoming, guard))) {
      next.push(existing);
      return;
    }

    next.push(existing ? { ...existing, ...incoming, id: logId } : { ...incoming, id: logId });
  });

  const limited = next.slice(0, 100);
  const unchanged =
    limited.length === detections.length &&
    limited.every((item, index) => {
      const current = detections[index];
      if (current === item) return true;
      const itemKeys = Object.keys(item) as Array<keyof Detection>;
      const currentKeys = Object.keys(current) as Array<keyof Detection>;
      return itemKeys.length === currentKeys.length &&
        itemKeys.every((key) => Object.is(item[key], current[key]));
    });

  if (unchanged) return;
  detections = limited;
  broadcast();
};

export const updateDetectionAfterMutation = (
  logIdValue: number,
  patch: Partial<Detection>,
) => {
  const logId = normalizeId(logIdValue);
  const existingIndex = detections.findIndex((item) => Number(item.id) === logId);
  if (existingIndex < 0) return false;

  const existing = detections[existingIndex];
  const expectedPerson =
    typeof patch.person === "string" ? patch.person : existing.person;
  const expectedConfidence = Number.isFinite(Number(patch.confidence))
    ? Number(patch.confidence)
    : existing.confidence;
  const normalizedPatch = { ...patch };

  // A backend refresh can arrive just before the PATCH promise resolves. In that case,
  // preserve the already-refreshed image instead of clearing it again.
  if (
    normalizedPatch.face_image_base64 === null &&
    existing.face_image_base64 &&
    existing.person === expectedPerson
  ) {
    delete normalizedPatch.face_image_base64;
  }

  mutationGuards.set(logId, {
    startedAt: Date.now(),
    expectedPerson,
    expectedConfidence,
  });
  mergeAtIndex(existingIndex, { ...normalizedPatch, id: logId });
  broadcast();
  return true;
};

export const resetDetectionStoreForTests = () => {
  detections = [];
  listeners = [];
  mutationGuards.clear();
};
