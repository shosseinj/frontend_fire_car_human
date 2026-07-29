import type { LogConfidenceGroup } from "../../utils/logConfidence";
import { compareDateTimeValues } from "../../utils/dateUtils";

export interface Detection {
  id: number;
  person: string;
  full_name?: string;
  personnel_id?: number | null;
  area: string;
  confidence: number;
  detection_time: string;
  face_image_base64?: string | null;
  body_image_64?: string | null;
  body_image_base64?: string | null;
  face_image_url?: string | null;
  face_thumbnail?: string | null;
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
  section_id?: number | null;
  section_name?: string | null;
  building_id?: number | null;
  building_name?: string | null;
  log_type?: string | null;
  ref_img_id?: number | string | null;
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
  media_finalized_at?: string | null;
  media_version?: string | number | null;
  image_kind?: string | null;
}

type DetectionListener = (detections: Detection[]) => void;

type MutationGuard = {
  revision: number;
  previous: Detection;
  expectedPerson: string;
  expectedConfidence: number;
  phase: "pending" | "committed";
  realtimeConfirmed: boolean;
};

export type DetectionMutationToken = {
  logId: number;
  revision: number;
};

const MAX_RECENT_DETECTIONS = 100;

let detections: Detection[] = [];
let listeners: DetectionListener[] = [];
let mutationRevision = 0;
const mutationGuards = new Map<number, MutationGuard>();
const snapshotProtectedLogIds = new Set<number>();

const normalizeId = (value: number | string) => Number(value);
const normalizePerson = (value: unknown) => String(value ?? "").trim().toLocaleLowerCase();

const broadcast = () => {
  listeners.forEach((listener) => listener(detections));
};

const identitiesMatch = (
  incoming: Pick<Detection, "person" | "confidence">,
  expected: Pick<Detection, "person" | "confidence">,
) =>
  normalizePerson(incoming.person) === normalizePerson(expected.person) &&
  Math.abs(Number(incoming.confidence) - Number(expected.confidence)) <= 0.000001;

const guardMatches = (incoming: Detection, guard: MutationGuard) =>
  identitiesMatch(incoming, {
    person: guard.expectedPerson,
    confidence: guard.expectedConfidence,
  });

const sortAndLimit = (items: Detection[]) =>
  [...items]
    .sort((first, second) => {
      const timeOrder = compareDateTimeValues(second.detection_time, first.detection_time);
      return timeOrder || second.id - first.id;
    })
    .slice(0, MAX_RECENT_DETECTIONS);

const normalizedUnique = (items: Detection[]) => {
  const unique = new Map<number, Detection>();
  items.forEach((item) => {
    const id = normalizeId(item.id);
    if (!Number.isInteger(id) || id <= 0) return;
    const previous = unique.get(id);
    unique.set(id, previous ? { ...previous, ...item, id } : { ...item, id });
  });
  return sortAndLimit([...unique.values()]);
};

const mergeAtIndex = (
  current: Detection[],
  index: number,
  incoming: Partial<Detection> & { id: number },
) => [
  ...current.slice(0, index),
  { ...current[index], ...incoming, id: current[index].id },
  ...current.slice(index + 1),
];

const isSameSnapshot = (first: Detection[], second: Detection[]) =>
  first.length === second.length &&
  first.every((item, index) => {
    const current = second[index];
    if (!current) return false;
    const itemKeys = Object.keys(item) as Array<keyof Detection>;
    const currentKeys = Object.keys(current) as Array<keyof Detection>;
    return (
      itemKeys.length === currentKeys.length &&
      itemKeys.every((key) => Object.is(item[key], current[key]))
    );
  });

export const getDetectionSnapshot = () => detections;

export const subscribeToDetections = (listener: DetectionListener) => {
  listeners.push(listener);
  return () => {
    listeners = listeners.filter((candidate) => candidate !== listener);
  };
};

export const addNewDetection = (detection: Detection) => {
  const logId = normalizeId(detection.id);
  if (!Number.isInteger(logId) || logId <= 0) return;

  const existingIndex = detections.findIndex((item) => item.id === logId);
  const next =
    existingIndex >= 0
      ? mergeAtIndex(detections, existingIndex, { ...detection, id: logId })
      : [{ ...detection, id: logId }, ...detections];
  detections = sortAndLimit(next);
  broadcast();
};

/** Merge a partial WebSocket mutation refresh without changing unrelated cards. */
export const mergeRecentDetections = (
  incomingDetections: Detection[],
  options: { mutationRefreshLogId?: number | null } = {},
) => {
  const mutationRefreshLogId = options.mutationRefreshLogId ?? null;
  let next = detections;
  let changed = false;

  normalizedUnique(incomingDetections).forEach((incoming) => {
    const logId = incoming.id;
    const existingIndex = next.findIndex((item) => item.id === logId);
    const guard = mutationGuards.get(logId);
    const isMutationRefresh = mutationRefreshLogId === logId;

    if (guard && isMutationRefresh && !guardMatches(incoming, guard)) {
      return;
    }

    if (isMutationRefresh) snapshotProtectedLogIds.add(logId);

    if (existingIndex >= 0) {
      next = mergeAtIndex(next, existingIndex, incoming);
    } else {
      next = [incoming, ...next];
    }
    changed = true;

    if (guard && isMutationRefresh && guardMatches(incoming, guard)) {
      guard.realtimeConfirmed = true;
      if (guard.phase === "committed") mutationGuards.delete(logId);
    }
  });

  if (!changed) return;
  const normalized = sortAndLimit(next);
  if (isSameSnapshot(normalized, detections)) return;
  detections = normalized;
  broadcast();
};

/** Replace the authoritative full WebSocket snapshot, preserving only in-flight mutations. */
export const replaceRecentDetections = (incomingDetections: Detection[]) => {
  const incoming = normalizedUnique(incomingDetections);
  const existingById = new Map(detections.map((item) => [item.id, item]));
  const next: Detection[] = [];
  const seen = new Set<number>();

  incoming.forEach((item) => {
    const logId = item.id;
    seen.add(logId);
    const existing = existingById.get(logId);
    const guard = mutationGuards.get(logId);
    const protectedByMutationEvent = snapshotProtectedLogIds.has(logId);

    if (guard && existing && !guardMatches(item, guard)) {
      next.push(existing);
      return;
    }

    if (protectedByMutationEvent && existing && !identitiesMatch(item, existing)) {
      next.push(existing);
      return;
    }

    next.push(existing ? { ...existing, ...item, id: logId } : item);

    if (guard && guardMatches(item, guard) && guard.phase === "committed") {
      mutationGuards.delete(logId);
    }
    if (protectedByMutationEvent && existing && identitiesMatch(item, existing)) {
      snapshotProtectedLogIds.delete(logId);
    }
  });

  // A stale connection snapshot can omit a log that was just changed. Keep it until
  // a later authoritative snapshot confirms the mutation.
  detections.forEach((existing) => {
    if (seen.has(existing.id)) return;
    if (mutationGuards.has(existing.id) || snapshotProtectedLogIds.has(existing.id)) {
      next.push(existing);
    }
  });

  const normalized = normalizedUnique(next);
  if (isSameSnapshot(normalized, detections)) return;
  detections = normalized;
  broadcast();
};

export const beginDetectionMutation = (
  logIdValue: number,
  optimisticPatch: Partial<Detection>,
): DetectionMutationToken | null => {
  const logId = normalizeId(logIdValue);
  const existingIndex = detections.findIndex((item) => item.id === logId);
  if (existingIndex < 0) return null;

  const previous = detections[existingIndex];
  const expectedPerson =
    typeof optimisticPatch.person === "string" ? optimisticPatch.person : previous.person;
  const expectedConfidence = Number.isFinite(Number(optimisticPatch.confidence))
    ? Number(optimisticPatch.confidence)
    : previous.confidence;
  const revision = ++mutationRevision;

  mutationGuards.set(logId, {
    revision,
    previous,
    expectedPerson,
    expectedConfidence,
    phase: "pending",
    realtimeConfirmed: false,
  });
  snapshotProtectedLogIds.add(logId);
  detections = sortAndLimit(
    mergeAtIndex(detections, existingIndex, { ...optimisticPatch, id: logId }),
  );
  broadcast();
  return { logId, revision };
};

export const completeDetectionMutation = (
  token: DetectionMutationToken | null,
  authoritativePatch: Partial<Detection>,
) => {
  if (!token) return false;
  const guard = mutationGuards.get(token.logId);
  if (!guard || guard.revision !== token.revision) return false;

  const existingIndex = detections.findIndex((item) => item.id === token.logId);
  if (existingIndex < 0) return false;

  guard.phase = "committed";
  guard.expectedPerson =
    typeof authoritativePatch.person === "string"
      ? authoritativePatch.person
      : guard.expectedPerson;
  guard.expectedConfidence = Number.isFinite(Number(authoritativePatch.confidence))
    ? Number(authoritativePatch.confidence)
    : guard.expectedConfidence;

  // PATCH responses do not include the composed WebSocket thumbnail. Preserve a
  // newer realtime image if it arrived before the HTTP response.
  const patch = { ...authoritativePatch };
  if (patch.face_image_base64 === null && detections[existingIndex].face_image_base64) {
    delete patch.face_image_base64;
  }

  detections = sortAndLimit(
    mergeAtIndex(detections, existingIndex, { ...patch, id: token.logId }),
  );
  if (guard.realtimeConfirmed) mutationGuards.delete(token.logId);
  broadcast();
  return true;
};

export const rollbackDetectionMutation = (token: DetectionMutationToken | null) => {
  if (!token) return false;
  const guard = mutationGuards.get(token.logId);
  if (!guard || guard.revision !== token.revision) return false;

  const existingIndex = detections.findIndex((item) => item.id === token.logId);
  mutationGuards.delete(token.logId);
  snapshotProtectedLogIds.delete(token.logId);
  if (existingIndex < 0) {
    detections = sortAndLimit([guard.previous, ...detections]);
  } else {
    detections = sortAndLimit(
      mergeAtIndex(detections, existingIndex, { ...guard.previous, id: token.logId }),
    );
  }
  broadcast();
  return true;
};

/** Backward-compatible committed update used by non-optimistic callers and tests. */
export const updateDetectionAfterMutation = (
  logIdValue: number,
  patch: Partial<Detection>,
) => {
  const token = beginDetectionMutation(logIdValue, patch);
  return completeDetectionMutation(token, patch);
};

export const resetDetectionStoreForTests = () => {
  detections = [];
  listeners = [];
  mutationRevision = 0;
  mutationGuards.clear();
  snapshotProtectedLogIds.clear();
};
