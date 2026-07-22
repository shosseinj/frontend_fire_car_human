import { describe, expect, it } from "vitest";
import { isCheckInFilterSurfacePath } from "./checkInFilterOverlay";

const target = (
  dataset: Record<string, string> = {},
  classes: string[] = [],
) =>
  ({
    dataset,
    classList: { contains: (className: string) => classes.includes(className) },
  }) as unknown as EventTarget;

describe("CheckIn filter overlay boundary", () => {
  it("keeps the panel open for its own DOM path", () => {
    const panel = target({ checkinFilterOverlay: "true" });
    expect(isCheckInFilterSurfacePath([target(), panel], panel, null)).toBe(true);
  });

  it("treats a portaled ComboBox menu as an internal interaction", () => {
    const comboPortal = target({ uiOverlay: "combobox" });
    expect(isCheckInFilterSurfacePath([target(), comboPortal], null, null)).toBe(
      true,
    );
  });

  it("treats a portaled Persian date picker as an internal interaction", () => {
    const datePortal = target({}, ["pdp-popup"]);
    expect(isCheckInFilterSurfacePath([target(), datePortal], null, null)).toBe(
      true,
    );
  });

  it("returns false for a real outside click", () => {
    expect(isCheckInFilterSurfacePath([target(), target()], null, null)).toBe(
      false,
    );
  });
});
