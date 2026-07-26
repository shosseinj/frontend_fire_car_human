export type CheckInPeriod = "today" | "last_week" | "last_month" | "custom";
export type CheckInLogType = "camera" | "manual" | "excel_import";

export type CheckInFilters = {
  period?: CheckInPeriod;
  fromDateJalali?: string;
  toDateJalali?: string;
  personnelId?: number;
  roomId?: number;
  cameraId?: string;
  sectionId?: number;
  buildingId?: number;
  accessGranted?: boolean;
  countsForAttendance?: boolean;
  logType?: CheckInLogType;
  minConfidence?: number;
  maxConfidence?: number;
};

export type CheckInFilterQuery = Record<
  string,
  string | number | boolean | null | undefined
>;

export const DEFAULT_CHECK_IN_FILTERS: CheckInFilters = {
  period: "last_month",
};

const normalizedDate = (value: string | undefined): string | undefined => {
  const trimmed = value?.trim();
  return trimmed ? trimmed.replace(/\//g, "-") : undefined;
};

const finiteNumber = (value: number | undefined): number | undefined =>
  typeof value === "number" && Number.isFinite(value) ? value : undefined;

export const normalizeCheckInFilters = (
  filters: CheckInFilters,
): CheckInFilters => {
  const personnelId =
    typeof filters.personnelId === "number" && filters.personnelId > 0
      ? filters.personnelId
      : undefined;

  const normalized: CheckInFilters = {
    period: filters.period,
    personnelId,
    roomId:
      typeof filters.roomId === "number" && filters.roomId > 0
        ? filters.roomId
        : undefined,
    cameraId:
      typeof filters.cameraId === "string" && filters.cameraId.trim()
        ? filters.cameraId.trim()
        : undefined,
    sectionId:
      typeof filters.sectionId === "number" && filters.sectionId > 0
        ? filters.sectionId
        : undefined,
    buildingId:
      typeof filters.buildingId === "number" && filters.buildingId > 0
        ? filters.buildingId
        : undefined,
    accessGranted: filters.accessGranted,
    countsForAttendance: filters.countsForAttendance,
    logType: filters.logType,
    minConfidence: finiteNumber(filters.minConfidence),
    maxConfidence: finiteNumber(filters.maxConfidence),
  };

  if (filters.period === "custom") {
    normalized.fromDateJalali = normalizedDate(filters.fromDateJalali);
    normalized.toDateJalali = normalizedDate(filters.toDateJalali);
  }

  return normalized;
};

export const validateCheckInFilters = (
  filters: CheckInFilters,
): string | null => {
  const normalized = normalizeCheckInFilters(filters);

  if (normalized.period === "custom") {
    if (!normalized.fromDateJalali || !normalized.toDateJalali) {
      return "برای بازه سفارشی، تاریخ شروع و پایان را انتخاب کنید.";
    }
    if (normalized.fromDateJalali > normalized.toDateJalali) {
      return "تاریخ پایان نمی‌تواند قبل از تاریخ شروع باشد.";
    }
  }

  for (const [label, value] of [
    ["حداقل اطمینان", normalized.minConfidence],
    ["حداکثر اطمینان", normalized.maxConfidence],
  ] as const) {
    if (value !== undefined && (value < 0 || value > 1)) {
      return `${label} باید عددی بین صفر و یک باشد.`;
    }
  }

  if (
    normalized.minConfidence !== undefined &&
    normalized.maxConfidence !== undefined &&
    normalized.minConfidence > normalized.maxConfidence
  ) {
    return "حداقل اطمینان نمی‌تواند از حداکثر اطمینان بیشتر باشد.";
  }

  return null;
};

export const buildDetectionLogFilterQuery = (
  filters: CheckInFilters,
  pagination: { skip?: number; limit?: number } = {},
): CheckInFilterQuery => {
  const normalized = normalizeCheckInFilters(filters);
  const query: CheckInFilterQuery = {
    include_thumbnails: true,
    skip: pagination.skip ?? 0,
    limit: pagination.limit ?? 1000,
  };

  if (normalized.period) query.period = normalized.period;
  if (normalized.period === "custom") {
    if (normalized.fromDateJalali) {
      query.from_date_jalali = normalized.fromDateJalali;
    }
    if (normalized.toDateJalali) {
      query.to_date_jalali = normalized.toDateJalali;
    }
  }

  if (normalized.personnelId !== undefined) {
    query.personnel_id = normalized.personnelId;
  }

  if (normalized.roomId !== undefined) query.room_id = normalized.roomId;
  if (normalized.cameraId !== undefined) query.camera_id = normalized.cameraId;
  if (normalized.sectionId !== undefined) query.section_id = normalized.sectionId;
  if (normalized.buildingId !== undefined) query.building_id = normalized.buildingId;
  if (normalized.accessGranted !== undefined) {
    query.access_granted = normalized.accessGranted;
  }
  if (normalized.countsForAttendance !== undefined) {
    query.counts_for_attendance = normalized.countsForAttendance;
  }
  if (normalized.logType) query.log_type = normalized.logType;
  if (normalized.minConfidence !== undefined) {
    query.min_confidence = normalized.minConfidence;
  }
  if (normalized.maxConfidence !== undefined) {
    query.max_confidence = normalized.maxConfidence;
  }

  return query;
};

export const countActiveCheckInFilters = (
  filters: CheckInFilters,
): number => {
  const normalized = normalizeCheckInFilters(filters);
  let count = 0;

  if (normalized.period && normalized.period !== "today") count += 1;
  if (normalized.personnelId !== undefined) count += 1;
  if (normalized.buildingId !== undefined) count += 1;
  if (normalized.sectionId !== undefined) count += 1;
  if (normalized.cameraId !== undefined) count += 1;
  if (normalized.roomId !== undefined) count += 1;
  if (normalized.accessGranted !== undefined) count += 1;
  if (normalized.countsForAttendance !== undefined) count += 1;
  if (normalized.logType) count += 1;
  if (normalized.minConfidence !== undefined) count += 1;
  if (normalized.maxConfidence !== undefined) count += 1;

  return count;
};
