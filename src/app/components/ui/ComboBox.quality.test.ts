import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const componentPath = fileURLToPath(new URL("./ComboBox.tsx", import.meta.url));
const stylesPath = fileURLToPath(new URL("./ComboBox.module.css", import.meta.url));
const componentSource = readFileSync(componentPath, "utf8");
const cssSource = readFileSync(stylesPath, "utf8");

describe("shared ComboBox quality", () => {
  it("preserves accessible combobox and keyboard semantics", () => {
    expect(componentSource).toContain('role="combobox"');
    expect(componentSource).toContain('aria-haspopup="listbox"');
    expect(componentSource).toContain('case "ArrowDown"');
    expect(componentSource).toContain('case "Escape"');
    expect(componentSource).toContain("createPortal");
  });

  it("uses a lighter, bordered dark-mode surface", () => {
    expect(cssSource).toContain('.root[data-theme="dark"] .trigger');
    expect(cssSource).toContain('.dropdown[data-theme="dark"]');
    expect(cssSource).toContain("color-mix");
    expect(cssSource).toContain("border-color");
    expect(cssSource).toContain("#64748b");
  });

  it("supports invalid, disabled, selected and focus states", () => {
    expect(cssSource).toContain('[data-invalid="true"]');
    expect(cssSource).toContain(".trigger:disabled");
    expect(cssSource).toContain('[data-selected="true"]');
    expect(cssSource).toContain(":focus-visible");
  });
});
