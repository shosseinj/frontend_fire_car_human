import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const sourceFiles = [
  "src/app/components/modals/ShiftModal.tsx",
  "src/app/components/modals/RequestModal.tsx",
  "src/app/components/modals/LogModal.tsx",
  "src/app/settings/page.tsx",
];

describe("shared native time input design", () => {
  it("applies the shared class to every native time field", () => {
    let discoveredTimeInputs = 0;

    for (const sourceFile of sourceFiles) {
      const source = readFileSync(resolve(sourceFile), "utf8");
      const inputTags = source.match(/<input[\s\S]*?\/>/g) ?? [];
      const timeInputs = inputTags.filter((tag) => /type=["']time["']/.test(tag));
      discoveredTimeInputs += timeInputs.length;
      for (const input of timeInputs) {
        expect(input).toContain("app-time-input");
        expect(input).toContain("onPointerDown={openNativeTimePickerFromIndicator}");
      }
    }

    expect(discoveredTimeInputs).toBe(6);
  });

  it("pins native controls to the active app theme", () => {
    const css = readFileSync(resolve("src/app/globals.css"), "utf8");
    expect(css).toContain("html.light .app-time-input");
    expect(css).toContain("html.dark .app-time-input");
    expect(css).toContain("color-scheme: light !important");
    expect(css).toContain("color-scheme: dark !important");
    expect(css).toContain("background-image: url(\"data:image/svg+xml");
    expect(css).toContain(".app-time-input::-webkit-calendar-picker-indicator");
    expect(css).toMatch(/calendar-picker-indicator[\s\S]*?opacity:\s*0/);
    expect(css).toMatch(/calendar-picker-indicator[\s\S]*?pointer-events:\s*none/);
  });
});
