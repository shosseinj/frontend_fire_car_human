import { describe, expect, it } from "vitest";
import { parseHolidayImportDate, parseHolidayImportRows } from "./holidayExcelImport";

describe("holiday Excel import", () => {
  it("converts Jalali and Gregorian dates to the backend ISO format", () => {
    expect(parseHolidayImportDate("۱۴۰۵/۰۱/۰۱")?.iso).toBe("2026-03-21");
    expect(parseHolidayImportDate("2026-04-01")?.iso).toBe("2026-04-01");
  });

  it("accepts Persian headers and values", () => {
    const result = parseHolidayImportRows([
      {
        "نام تعطیلی": "تعطیلی نمونه",
        تاریخ: "۱۴۰۵/۰۱/۰۱",
        "نوع تعطیلی": "سازمانی",
        توضیحات: "نمونه",
        "تکرار سالانه": "بله",
        "وضعیت فعال": "خیر",
      },
    ]);

    expect(result.issues).toEqual([]);
    expect(result.rows).toEqual([
      {
        rowNumber: 2,
        sourceDate: "1405/01/01",
        payload: {
          name: "تعطیلی نمونه",
          date: "2026-03-21",
          description: "نمونه",
          holiday_type: "company",
          every_year: true,
          is_active: false,
        },
      },
    ]);
  });

  it("reports invalid and duplicate rows without importing them", () => {
    const result = parseHolidayImportRows([
      { name: "A", date: "not-a-date" },
      { name: "تعطیلی اول", date: "2026-03-21", every_year: false },
      { name: "تعطیلی دوم", date: "2026-03-21", every_year: false },
    ]);

    expect(result.rows).toHaveLength(1);
    expect(result.issues.some((issue) => issue.rowNumber === 2 && issue.field === "name")).toBe(true);
    expect(result.issues.some((issue) => issue.rowNumber === 2 && issue.field === "date")).toBe(true);
    expect(result.issues.some((issue) => issue.rowNumber === 4 && issue.field === "date")).toBe(true);
  });
});
