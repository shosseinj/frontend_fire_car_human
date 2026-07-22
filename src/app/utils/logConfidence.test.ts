import { describe, expect, it } from "vitest";
import {
  classifyLogConfidence,
  confidenceToCategory,
  normalizeConfidenceThresholds,
} from "./logConfidence";

describe("dashboard confidence classification", () => {
  it("keeps low boundary in unknown", () => {
    expect(classifyLogConfidence(0.3, 0.3, 0.6)).toBe("unknown");
    expect(confidenceToCategory(0.3, { lowLevel: 0.3, highLevel: 0.6 })).toBe("right");
  });

  it("places only strict middle values in unsure", () => {
    expect(classifyLogConfidence(0.3001, 0.3, 0.6)).toBe("unsure");
    expect(classifyLogConfidence(0.5999, 0.3, 0.6)).toBe("unsure");
  });

  it("keeps high boundary in known", () => {
    expect(classifyLogConfidence(0.6, 0.3, 0.6)).toBe("known");
    expect(confidenceToCategory(0.6, { lowLevel: 0.3, highLevel: 0.6 })).toBe("left");
  });

  it("normalizes reversed and out-of-range thresholds safely", () => {
    expect(normalizeConfidenceThresholds({ lowLevel: 1.4, highLevel: -0.2 })).toEqual({
      lowLevel: 0,
      highLevel: 1,
    });
  });
});
