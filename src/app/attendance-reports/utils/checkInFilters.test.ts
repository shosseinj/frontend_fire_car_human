import { describe, expect, it } from "vitest";
import {
  buildDetectionLogFilterQuery,
  countActiveCheckInFilters,
  normalizeCheckInFilters,
  validateCheckInFilters,
} from "./checkInFilters";

describe("CheckIn filter query builder", () => {
  it("keeps an empty filter request compact and includes only listing controls", () => {
    expect(buildDetectionLogFilterQuery({})).toEqual({
      include_thumbnails: true,
      skip: 0,
      limit: 1000,
    });
  });

  it("maps every supported filter to the exact backend query name", () => {
    expect(
      buildDetectionLogFilterQuery(
        {
          period: "custom",
          fromDateJalali: "1405/01/02",
          toDateJalali: "1405/01/20",
          personnelId: 8,
          roomId: 4,
          cameraId: "camera-3",
          sectionId: 2,
          buildingId: 1,
          accessGranted: true,
          countsForAttendance: true,
          logType: "manual",
          minConfidence: 0,
          maxConfidence: 0.95,
        },
        { skip: 20, limit: 100 },
      ),
    ).toEqual({
      period: "custom",
      from_date_jalali: "1405-01-02",
      to_date_jalali: "1405-01-20",
      personnel_id: 8,
      room_id: 4,
      camera_id: "camera-3",
      section_id: 2,
      building_id: 1,
      access_granted: true,
      counts_for_attendance: true,
      log_type: "manual",
      min_confidence: 0,
      max_confidence: 0.95,
      include_thumbnails: true,
      skip: 20,
      limit: 100,
    });
  });

  it("preserves false boolean values", () => {
    const query = buildDetectionLogFilterQuery({
      accessGranted: false,
      countsForAttendance: false,
    });

    expect(query.access_granted).toBe(false);
    expect(query.counts_for_attendance).toBe(false);
  });

  it("filters personnel only through personnel_id and never sends national_code", () => {
    const query = buildDetectionLogFilterQuery({ personnelId: 7 });
    expect(query.personnel_id).toBe(7);
    expect(query).not.toHaveProperty("national_code");
  });

  it("omits invalid ids, empty values and unsupported name parameters", () => {
    const query = buildDetectionLogFilterQuery({
      personnelId: 0,
      roomId: -1,
      fromDateJalali: "",
      toDateJalali: "",
    });

    expect(query).not.toHaveProperty("personnel_id");
    expect(query).not.toHaveProperty("national_code");
    expect(query).not.toHaveProperty("room_id");
    expect(query).not.toHaveProperty("building_name");
    expect(query).not.toHaveProperty("section_name");
    expect(query).not.toHaveProperty("camera_name");
  });

  it("validates custom dates and confidence bounds", () => {
    expect(
      validateCheckInFilters({
        period: "custom",
        fromDateJalali: "1405/02/10",
        toDateJalali: "1405/02/01",
      }),
    ).toContain("تاریخ پایان");

    expect(
      validateCheckInFilters({ minConfidence: 0.8, maxConfidence: 0.5 }),
    ).toContain("حداقل اطمینان");

    expect(
      validateCheckInFilters({ minConfidence: 0, maxConfidence: 1 }),
    ).toBeNull();
  });

  it("keeps only custom dates during normalization", () => {
    expect(
      normalizeCheckInFilters({
        period: "today",
        fromDateJalali: "1405/01/01",
        toDateJalali: "1405/01/02",
      }),
    ).not.toHaveProperty("fromDateJalali");
  });

  it("counts only applied filters", () => {
    expect(
      countActiveCheckInFilters({
        period: "last_week",
        personnelId: 8,
        countsForAttendance: false,
      }),
    ).toBe(3);
  });
});
