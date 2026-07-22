export type LogConfidenceGroup = "known" | "unsure" | "unknown";
export type LogCategory = "left" | "middle" | "right";

export type ConfidenceThresholds = {
  lowLevel: number;
  highLevel: number;
};

export const DEFAULT_CONFIDENCE_THRESHOLDS: ConfidenceThresholds = {
  lowLevel: 0.3,
  highLevel: 0.6,
};

const clampScore = (value: number) => Math.min(1, Math.max(0, value));

export function normalizeConfidenceThresholds(
  thresholds?: Partial<ConfidenceThresholds> | null,
): ConfidenceThresholds {
  const rawLow = Number(thresholds?.lowLevel);
  const rawHigh = Number(thresholds?.highLevel);
  const lowLevel = Number.isFinite(rawLow)
    ? clampScore(rawLow)
    : DEFAULT_CONFIDENCE_THRESHOLDS.lowLevel;
  const highLevel = Number.isFinite(rawHigh)
    ? clampScore(rawHigh)
    : DEFAULT_CONFIDENCE_THRESHOLDS.highLevel;

  if (lowLevel <= highLevel) return { lowLevel, highLevel };
  return { lowLevel: highLevel, highLevel: lowLevel };
}

export function classifyLogConfidence(
  confidence: number,
  lowLevel: number,
  highLevel: number,
): LogConfidenceGroup {
  const normalized = normalizeConfidenceThresholds({ lowLevel, highLevel });
  const score = Number.isFinite(Number(confidence)) ? Number(confidence) : 0;

  if (score >= normalized.highLevel) return "known";
  if (score > normalized.lowLevel) return "unsure";
  return "unknown";
}

export function confidenceGroupToCategory(group: LogConfidenceGroup): LogCategory {
  if (group === "known") return "left";
  if (group === "unknown") return "right";
  return "middle";
}

export function categoryToConfidenceGroup(category: LogCategory): LogConfidenceGroup {
  if (category === "left") return "known";
  if (category === "right") return "unknown";
  return "unsure";
}

export function confidenceToCategory(
  confidence: number,
  thresholds: ConfidenceThresholds,
): LogCategory {
  return confidenceGroupToCategory(
    classifyLogConfidence(confidence, thresholds.lowLevel, thresholds.highLevel),
  );
}

export function formatConfidenceThreshold(value: number): string {
  return `${Math.round(clampScore(value) * 100)}٪`;
}
