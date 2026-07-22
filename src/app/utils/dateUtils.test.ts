import { describe, expect, it } from "vitest";

import {
  compareDateTimeValues,
  formatBrowserLocalDateTime,
  formatDateTimeLiteral,
  getDateTimeSortValue,
  isDateOnlyValue,
  isJalaliDateTimeValue,
  parseDateTimeValue,
} from "./dateUtils";

const numericDateTimeOptions = (timeZone: string): Intl.DateTimeFormatOptions => ({
  timeZone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

describe("dateUtils local date-time handling", () => {
  it("treats UTC and offset ISO values as the same instant", () => {
    expect(parseDateTimeValue("2026-07-15T07:30:00Z")?.getTime()).toBe(
      parseDateTimeValue("2026-07-15T11:00:00+03:30")?.getTime(),
    );
  });


  it("handles negative offsets across a month boundary", () => {
    expect(parseDateTimeValue("2026-07-31T23:45:00-04:00")?.toISOString()).toBe(
      "2026-08-01T03:45:00.000Z",
    );
  });

  it("interprets naive datetimes as browser-local wall time", () => {
    const local = parseDateTimeValue("2026-07-15 09:05:30");
    expect(local?.getFullYear()).toBe(2026);
    expect(local?.getMonth()).toBe(6);
    expect(local?.getDate()).toBe(15);
    expect(local?.getHours()).toBe(9);
    expect(local?.getMinutes()).toBe(5);
  });

  it("formats absolute values in the requested browser timezone", () => {
    const dublin = formatBrowserLocalDateTime("2026-07-15T07:30:00Z", {
      locale: "en-GB",
      options: numericDateTimeOptions("Europe/Dublin"),
    });
    const tehran = formatBrowserLocalDateTime("2026-12-31T23:30:00Z", {
      locale: "en-GB",
      options: numericDateTimeOptions("Asia/Tehran"),
    });

    expect(dublin).toContain("15/07/2026");
    expect(dublin).toContain("08:30");
    expect(tehran).toContain("01/01/2027");
    expect(tehran).toContain("03:00");
  });

  it("keeps date-only values on the same calendar day", () => {
    expect(isDateOnlyValue("2024-02-29")).toBe(true);
    expect(isDateOnlyValue("2023-02-29")).toBe(false);
    expect(
      formatBrowserLocalDateTime("2024-02-29", {
        locale: "en-GB",
        options: numericDateTimeOptions("Pacific/Honolulu"),
      }),
    ).toBe("2024-02-29");
  });

  it("keeps backend Jalali local strings display-ready", () => {
    expect(isJalaliDateTimeValue("1405/04/24 11:00:30")).toBe(true);
    expect(
      formatBrowserLocalDateTime("1405/04/24T11:00:30", {
        options: numericDateTimeOptions("Europe/Dublin"),
      }),
    ).toBe("1405/04/24 11:00:30");
  });

  it("never exposes Invalid Date and preserves labelled timezone literals", () => {
    expect(formatBrowserLocalDateTime("not-a-date")).toBe("—");
    expect(formatBrowserLocalDateTime(null)).toBe("—");
    expect(formatBrowserLocalDateTime("")).toBe("—");
    expect(formatDateTimeLiteral("not-a-date", "---")).toBe("---");
    expect(formatDateTimeLiteral("2026-07-15T11:00:00.123456+03:30")).toBe(
      "2026-07-15 11:00:00 +03:30",
    );
  });

  it("supports seconds and milliseconds timestamps", () => {
    expect(parseDateTimeValue(1_700_000_000)?.getTime()).toBe(1_700_000_000_000);
    expect(parseDateTimeValue(1_700_000_000_000)?.getTime()).toBe(1_700_000_000_000);
  });

  it("sorts ISO, offset, Jalali and invalid values predictably", () => {
    expect(compareDateTimeValues("2026-07-15T08:00:00Z", "2026-07-15T07:30:00Z")).toBeGreaterThan(0);
    expect(compareDateTimeValues("2026-07-15T11:00:00+03:30", "2026-07-15T07:30:00Z")).toBe(0);
    expect(compareDateTimeValues("1405/04/25 08:00:00", "1405/04/24 23:59:59")).toBeGreaterThan(0);
    expect(compareDateTimeValues("invalid", null)).toBe(0);
    expect(getDateTimeSortValue("")).toBeNull();
  });
});
