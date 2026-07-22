import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const toolbarSource = readFileSync(
  fileURLToPath(new URL("./CheckInFilterToolbar.tsx", import.meta.url)),
  "utf8",
);
const toolbarCss = readFileSync(
  fileURLToPath(new URL("./CheckInFilterToolbar.module.css", import.meta.url)),
  "utf8",
);
const datePickerSource = readFileSync(
  fileURLToPath(new URL("../../components/ui/PersianDatePicker.tsx", import.meta.url)),
  "utf8",
);
const comboSource = readFileSync(
  fileURLToPath(new URL("../../components/ui/ComboBox.tsx", import.meta.url)),
  "utf8",
);

describe("CheckIn advanced filter layout quality", () => {
  it("renders custom dates immediately after the period control", () => {
    const period = toolbarSource.indexOf('ariaLabel="انتخاب بازه زمانی"');
    const fromDate = toolbarSource.indexOf("<span>از تاریخ</span>");
    const toDate = toolbarSource.indexOf("<span>تا تاریخ</span>");
    const personnel = toolbarSource.indexOf("<span>پرسنل</span>");

    expect(period).toBeGreaterThan(-1);
    expect(fromDate).toBeGreaterThan(period);
    expect(toDate).toBeGreaterThan(fromDate);
    expect(personnel).toBeGreaterThan(toDate);
  });

  it("removes the standalone national-code filter while retaining national code in personnel labels", () => {
    expect(toolbarSource).not.toContain("فیلتر کد ملی");
    expect(toolbarSource).not.toContain("کد ملی دقیق");
    expect(toolbarSource).toContain("person.national_code");
  });

  it("keeps the date picker above the parent filter surface", () => {
    expect(toolbarCss).toContain("z-index: 999990");
    expect(datePickerSource).toContain(".pdp-popup { position: fixed; z-index: 999999");
    expect(datePickerSource).toContain('className="pdp-popup"');
  });

  it("uses scoped responsive widths for long ComboBox options", () => {
    expect(toolbarSource).toContain("dropdownPreferredWidth={480}");
    expect(toolbarSource).toContain("wrapOptionText");
    expect(comboSource).toContain("window.innerWidth - viewportPadding * 2");
    expect(comboSource).toContain('data-wrap-options={wrapOptionText ? "true" : "false"}');
  });
});
