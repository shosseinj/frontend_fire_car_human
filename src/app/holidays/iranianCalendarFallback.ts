export type OfficialCalendarEventType = "official-holiday" | "religious" | "national" | "occasion";

export type OfficialCalendarEvent = {
  title: string;
  type: OfficialCalendarEventType;
  isHoliday: boolean;
  description?: string | null;
};

export const OFFICIAL_CALENDAR_FALLBACK_SOURCE = "تقویم رسمی جمهوری اسلامی ایران";
export const OFFICIAL_CALENDAR_FALLBACK_YEARS = [1405] as const;

const ANNUAL_EVENTS: Record<string, OfficialCalendarEvent[]> = {
  "01/01": [{ title: "آغاز نوروز", type: "national", isHoliday: true }],
  "01/02": [{ title: "عید نوروز", type: "national", isHoliday: true }],
  "01/03": [{ title: "عید نوروز", type: "national", isHoliday: true }],
  "01/04": [{ title: "عید نوروز", type: "national", isHoliday: true }],
  "01/06": [{ title: "زادروز زرتشت پیامبر", type: "occasion", isHoliday: false }],
  "01/12": [{ title: "روز جمهوری اسلامی ایران", type: "national", isHoliday: true }],
  "01/13": [{ title: "روز طبیعت", type: "national", isHoliday: true }],
  "01/29": [{ title: "روز ارتش جمهوری اسلامی ایران", type: "national", isHoliday: false }],
  "02/01": [{ title: "روز بزرگداشت سعدی", type: "occasion", isHoliday: false }],
  "02/03": [{ title: "روز معماری و بزرگداشت شیخ بهایی", type: "occasion", isHoliday: false }],
  "02/12": [{ title: "روز معلم", type: "national", isHoliday: false }],
  "02/25": [{ title: "روز بزرگداشت فردوسی", type: "occasion", isHoliday: false }],
  "02/28": [{ title: "روز بزرگداشت خیام", type: "occasion", isHoliday: false }],
  "03/03": [{ title: "فتح خرمشهر؛ روز مقاومت، ایثار و پیروزی", type: "national", isHoliday: false }],
  "03/14": [{ title: "رحلت امام خمینی", type: "national", isHoliday: true }],
  "03/15": [{ title: "قیام پانزده خرداد", type: "national", isHoliday: true }],
  "04/01": [{ title: "روز اصناف", type: "national", isHoliday: false }],
  "04/07": [{ title: "روز قوه قضائیه", type: "national", isHoliday: false }],
  "04/14": [{ title: "روز قلم", type: "occasion", isHoliday: false }],
  "05/14": [{ title: "روز حقوق بشر اسلامی و کرامت انسانی", type: "national", isHoliday: false }],
  "05/17": [{ title: "روز خبرنگار", type: "national", isHoliday: false }],
  "05/28": [{ title: "سالروز کودتای ۲۸ مرداد", type: "national", isHoliday: false }],
  "06/01": [{ title: "روز پزشک و بزرگداشت ابوعلی سینا", type: "occasion", isHoliday: false }],
  "06/04": [{ title: "روز کارمند", type: "national", isHoliday: false }],
  "06/05": [{ title: "روز داروساز و بزرگداشت زکریای رازی", type: "occasion", isHoliday: false }],
  "06/21": [{ title: "روز سینما", type: "occasion", isHoliday: false }],
  "06/27": [{ title: "روز شعر و ادب فارسی", type: "occasion", isHoliday: false }],
  "06/31": [{ title: "آغاز هفته دفاع مقدس", type: "national", isHoliday: false }],
  "07/07": [{ title: "روز آتش‌نشانی و ایمنی", type: "national", isHoliday: false }],
  "07/08": [{ title: "روز بزرگداشت مولوی", type: "occasion", isHoliday: false }],
  "07/14": [{ title: "روز دامپزشکی", type: "national", isHoliday: false }],
  "07/20": [{ title: "روز بزرگداشت حافظ", type: "occasion", isHoliday: false }],
  "08/08": [{ title: "روز نوجوان", type: "national", isHoliday: false }],
  "08/13": [{ title: "روز دانش‌آموز", type: "national", isHoliday: false }],
  "08/24": [{ title: "روز کتاب و کتاب‌خوانی", type: "occasion", isHoliday: false }],
  "09/05": [{ title: "روز بسیج مستضعفان", type: "national", isHoliday: false }],
  "09/07": [{ title: "روز نیروی دریایی", type: "national", isHoliday: false }],
  "09/16": [{ title: "روز دانشجو", type: "national", isHoliday: false }],
  "09/25": [{ title: "روز پژوهش", type: "occasion", isHoliday: false }],
  "09/30": [{ title: "شب یلدا", type: "occasion", isHoliday: false }],
  "10/05": [{ title: "روز ایمنی در برابر زلزله", type: "national", isHoliday: false }],
  "10/09": [{ title: "روز بصیرت", type: "national", isHoliday: false }],
  "10/13": [{ title: "روز جهانی مقاومت", type: "national", isHoliday: false }],
  "10/26": [{ title: "سالروز فرار شاه", type: "national", isHoliday: false }],
  "11/12": [{ title: "آغاز دهه فجر", type: "national", isHoliday: false }],
  "11/14": [{ title: "روز فناوری فضایی", type: "national", isHoliday: false }],
  "11/22": [{ title: "پیروزی انقلاب اسلامی ایران", type: "national", isHoliday: true }],
  "12/05": [{ title: "روز مهندسی", type: "occasion", isHoliday: false }],
  "12/15": [{ title: "روز درختکاری", type: "occasion", isHoliday: false }],
  "12/25": [{ title: "روز بزرگداشت پروین اعتصامی", type: "occasion", isHoliday: false }],
  "12/29": [{ title: "روز ملی شدن صنعت نفت ایران", type: "national", isHoliday: true }],
};

const YEAR_EVENTS: Record<number, Record<string, OfficialCalendarEvent[]>> = {
  1405: {
    "01/01": [{ title: "عید سعید فطر", type: "religious", isHoliday: true }],
    "01/02": [{ title: "تعطیل به مناسبت عید سعید فطر", type: "religious", isHoliday: true }],
    "01/25": [{ title: "شهادت امام جعفر صادق (ع)", type: "religious", isHoliday: true }],
    "03/06": [{ title: "عید سعید قربان", type: "religious", isHoliday: true }],
    "03/14": [{ title: "عید سعید غدیر خم", type: "religious", isHoliday: true }],
    "04/03": [{ title: "تاسوعای حسینی", type: "religious", isHoliday: true }],
    "04/04": [{ title: "عاشورای حسینی", type: "religious", isHoliday: true }],
    "05/13": [{ title: "اربعین حسینی", type: "religious", isHoliday: true }],
    "05/21": [
      { title: "رحلت پیامبر اکرم (ص)", type: "religious", isHoliday: true },
      { title: "شهادت امام حسن مجتبی (ع)", type: "religious", isHoliday: true },
    ],
    "05/22": [{ title: "شهادت امام رضا (ع)", type: "religious", isHoliday: true }],
    "05/30": [{ title: "شهادت امام حسن عسکری (ع)", type: "religious", isHoliday: true }],
    "06/08": [
      { title: "میلاد پیامبر اکرم (ص)", type: "religious", isHoliday: true },
      { title: "میلاد امام جعفر صادق (ع)", type: "religious", isHoliday: true },
    ],
    "08/22": [{ title: "شهادت حضرت فاطمه زهرا (س)", type: "religious", isHoliday: true }],
    "10/02": [{ title: "میلاد امام علی (ع) و روز پدر", type: "religious", isHoliday: true }],
    "10/16": [{ title: "مبعث پیامبر اکرم (ص)", type: "religious", isHoliday: true }],
    "11/04": [{ title: "میلاد حضرت قائم (عج)", type: "religious", isHoliday: true }],
    "12/09": [{ title: "شهادت امام علی (ع)", type: "religious", isHoliday: true }],
    "12/19": [{ title: "عید سعید فطر", type: "religious", isHoliday: true }],
    "12/20": [{ title: "تعطیل به مناسبت عید سعید فطر", type: "religious", isHoliday: true }],
  },
};

const pad = (value: number) => String(value).padStart(2, "0");

export function getFallbackOfficialEvents(year: number, month: number, day: number): OfficialCalendarEvent[] {
  const monthDay = `${pad(month)}/${pad(day)}`;
  const events = [...(ANNUAL_EVENTS[monthDay] ?? []), ...(YEAR_EVENTS[year]?.[monthDay] ?? [])];

  return events.filter(
    (event, index) =>
      events.findIndex(
        (candidate) => candidate.title.trim() === event.title.trim() && candidate.type === event.type,
      ) === index,
  );
}

export function hasYearSpecificFallback(year: number): boolean {
  return Boolean(YEAR_EVENTS[year]);
}
