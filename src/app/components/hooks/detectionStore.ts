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
  expiresAt: number;
};

export type DetectionMutationToken = {
  logId: number;
  revision: number;
};

const DEFAULT_RECENT_DETECTIONS_LIMIT = 50;
const MAX_ALLOWED_RECENT_DETECTIONS = 1_000;
const MUTATION_GUARD_TTL_MS = 15_000;

let detections: Detection[] = [];
let listeners: DetectionListener[] = [];
let mutationRevision = 0;
let recentDetectionsLimit = DEFAULT_RECENT_DETECTIONS_LIMIT;
const mutationGuards = new Map<number, MutationGuard>();
const snapshotProtectedLogIds = new Set<number>();

const normalizeId = (value: number | string) => Number(value);
const normalizePerson = (value: unknown) => String(value ?? "").trim().toLocaleLowerCase();
const hasOwn = (value: object, key: PropertyKey) =>
  Object.prototype.hasOwnProperty.call(value, key);

const normalizeBodyImageAliases = (item: Detection): Detection => {
  // The recent-detections API uses body_image_base64 for the newly composed
  // reference + detected image. Prefer it when both legacy aliases are present.
  if (
    hasOwn(item, "body_image_base64") &&
    item.body_image_base64 !== undefined
  ) {
    return { ...item, body_image_64: null };
  }
  if (hasOwn(item, "body_image_64") && item.body_image_64 !== undefined) {
    return { ...item, body_image_base64: null };
  }
  return item;
};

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

const getActiveMutationGuard = (logId: number): MutationGuard | undefined => {
  const guard = mutationGuards.get(logId);
  if (!guard) return undefined;
  if (Date.now() <= guard.expiresAt) return guard;

  mutationGuards.delete(logId);
  snapshotProtectedLogIds.delete(logId);
  return undefined;
};

const extendMutationGuard = (guard: MutationGuard) => {
  guard.expiresAt = Date.now() + MUTATION_GUARD_TTL_MS;
};

const sortAndLimit = (items: Detection[]) =>
  [...items]
    .sort((first, second) => {
      const timeOrder = compareDateTimeValues(second.detection_time, first.detection_time);
      return timeOrder || second.id - first.id;
    })
    .slice(0, recentDetectionsLimit);

const normalizedUnique = (items: Detection[]) => {
  const unique = new Map<number, Detection>();
  items.forEach((item) => {
    const normalizedItem = normalizeBodyImageAliases(item);
    const id = normalizeId(normalizedItem.id);
    if (!Number.isInteger(id) || id <= 0) return;
    const previous = unique.get(id);
    unique.set(
      id,
      previous
        ? { ...previous, ...normalizedItem, id }
        : { ...normalizedItem, id },
    );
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

export const setRecentDetectionsLimit = (value: number) => {
  if (!Number.isFinite(value) || value <= 0) {
    recentDetectionsLimit = DEFAULT_RECENT_DETECTIONS_LIMIT;
    return;
  }

  recentDetectionsLimit = Math.min(
    MAX_ALLOWED_RECENT_DETECTIONS,
    Math.max(1, Math.floor(value)),
  );
};

export const getDetectionSnapshot = () => detections;

/** Clear cards from a previous WebSocket session before the next live snapshot. */
export const clearDetectionSnapshot = () => {
  const hadDetections = detections.length > 0;
  detections = [];
  mutationGuards.clear();
  snapshotProtectedLogIds.clear();
  if (hadDetections) broadcast();
};

export const subscribeToDetections = (listener: DetectionListener) => {
  listeners.push(listener);
  return () => {
    listeners = listeners.filter((candidate) => candidate !== listener);
  };
};

export const addNewDetection = (detection: Detection) => {
  const logId = normalizeId(detection.id);
  if (!Number.isInteger(logId) || logId <= 0) return;
  const normalizedDetection = normalizeBodyImageAliases({
    ...detection,
    id: logId,
  });

  const existingIndex = detections.findIndex((item) => item.id === logId);
  const next =
    existingIndex >= 0
      ? mergeAtIndex(detections, existingIndex, normalizedDetection)
      : [normalizedDetection, ...detections];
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
    const guard = getActiveMutationGuard(logId);
    const isMutationRefresh = mutationRefreshLogId === logId;

    if (guard && isMutationRefresh) snapshotProtectedLogIds.add(logId);

    if (existingIndex >= 0) {
      next = mergeAtIndex(next, existingIndex, incoming);
    } else {
      next = [incoming, ...next];
    }
    changed = true;

    // A targeted log_updated event is generated by the backend after the row is
    // persisted and contains the newly composed image. Treat it as authoritative
    // even when the optimistic identity differs in formatting or precision.
    if (guard && isMutationRefresh) {
      guard.expectedPerson = incoming.person;
      guard.expectedConfidence = incoming.confidence;
      guard.realtimeConfirmed = true;
      extendMutationGuard(guard);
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
    const guard = getActiveMutationGuard(logId);

    // A full recent_detections snapshot can be generated just before PATCH and
    // delivered just after the targeted log_updated event. Do not let that older
    // snapshot move the card back or restore its pre-merge image. The first full
    // snapshot matching the committed identity confirms ordering and releases the
    // per-log protection.
    if (guard && existing && !guardMatches(item, guard)) {
      next.push(existing);
      return;
    }

    next.push(existing ? { ...existing, ...item, id: logId } : item);

    if (guard && guardMatches(item, guard)) {
      mutationGuards.delete(logId);
      snapshotProtectedLogIds.delete(logId);
    }
  });

  // A moved row may also be absent from a stale full snapshot. Preserve only
  // active per-log mutations; ordinary rows remain strictly WebSocket-authoritative.
  detections.forEach((existing) => {
    if (seen.has(existing.id)) return;
    const guard = getActiveMutationGuard(existing.id);
    if (guard?.phase === "pending") {
      next.push(existing);
      return;
    }
    mutationGuards.delete(existing.id);
    snapshotProtectedLogIds.delete(existing.id);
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
    expiresAt: Date.now() + MUTATION_GUARD_TTL_MS,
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
  const guard = getActiveMutationGuard(token.logId);
  if (!guard || guard.revision !== token.revision) return false;

  const existingIndex = detections.findIndex((item) => item.id === token.logId);
  if (existingIndex < 0) return false;

  guard.phase = "committed";
  extendMutationGuard(guard);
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
  // Keep the guard until a matching full WebSocket snapshot arrives. The
  // targeted log_updated event can precede the HTTP response, while an older
  // full snapshot can still be queued behind it.
  broadcast();
  return true;
};

export const rollbackDetectionMutation = (token: DetectionMutationToken | null) => {
  if (!token) return false;
  const guard = getActiveMutationGuard(token.logId);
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
  recentDetectionsLimit = DEFAULT_RECENT_DETECTIONS_LIMIT;
  mutationGuards.clear();
  snapshotProtectedLogIds.clear();
};
