import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

const readProjectFile = (relativePath: string) =>
  readFileSync(resolve(process.cwd(), relativePath), "utf8");

describe("shared dark-mode control surfaces", () => {
  it("defines brighter shared control tokens for light and dark themes", () => {
    const css = readProjectFile("src/app/globals.css");

    expect(css).toMatch(/\.light\s*\{[\s\S]*?--control-bg:/);
    expect(css).toMatch(/\.dark\s*\{[\s\S]*?--control-bg:\s*color-mix/);
    expect(css).toContain("--control-bg-hover:");
    expect(css).toContain("--control-popup-bg:");
    expect(css).toContain("--control-search-bg:");
    expect(css).toContain("--control-border:");
  });

  it("uses the shared surface for ComboBox trigger, search, and popup", () => {
    const source = readProjectFile("src/app/components/ui/ComboBox.tsx");

    expect(source).toContain('background: "var(--control-bg)"');
    expect(source).toContain('background: "var(--control-popup-bg)"');
    expect(source).toContain('background: "var(--control-search-bg)"');
    expect(source).not.toContain('background: theme === "dark" ? "rgba(0, 0, 0, 0.3)"');
  });

  it("uses the shared surface for PersianDatePicker trigger and calendar popup", () => {
    const source = readProjectFile("src/app/components/ui/PersianDatePicker.tsx");

    expect(source).toContain('background: "var(--control-bg)"');
    expect(source).toContain('background: "var(--control-popup-bg)"');
    expect(source).not.toContain('background: isDark ? "rgba(0,0,0,0.3)"');
  });

  it("forces camera fields and setting controls onto the shared modal surface", () => {
    const css = readProjectFile("src/app/components/modals/AppModal.module.css");

    expect(css).toMatch(/\.dark\) \.cameraModal,[\s\S]*?--modal-field-bg:\s*var\(--control-bg\)/);
    expect(css).toMatch(/\.cameraFieldLabel :global\(\.app-field\)[\s\S]*?background:\s*var\(--modal-field-bg\) !important/);
    expect(css).toMatch(/\.cameraModal \.toggleCard[\s\S]*?background:\s*color-mix\(in srgb, var\(--modal-field-bg\)/);
    expect(css).toMatch(/\.cameraModal \.rangeCard[\s\S]*?background:\s*color-mix\(in srgb, var\(--modal-field-bg\)/);
  });
});
