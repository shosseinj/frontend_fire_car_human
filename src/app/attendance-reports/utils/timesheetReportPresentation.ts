const REPORT_STATUS_LABELS: Readonly<Record<string, string>> = {
  present: "حاضر",
  absence: "تردد ناقص",
  absent: "غایب",
  approved_request: "درخواست تأییدشده",
  holiday: "تعطیل",
  non_workday: "روز غیرکاری",
  no_shift: "بدون شیفت",
};

export const getTimesheetReportStatusLabel = (status: string): string => REPORT_STATUS_LABELS[String(status)] ?? "نامشخص";

const extractHourMinute = (value: string | null | undefined): string | null => {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  const direct = /^(\d{1,2}):([0-5]\d)(?::[0-5]\d)?$/.exec(raw);
  const embedded = /(?:T|\s)(\d{1,2}):([0-5]\d)(?::[0-5]\d)?/.exec(raw);
  const match = direct ?? embedded;
  if (!match) return null;
  return `${String(Number(match[1])).padStart(2, "0")}:${match[2]}`;
};

const parseClockSeconds = (value: string | null | undefined): number | null => {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  const direct = /^(\d{1,2}):([0-5]\d)(?::([0-5]\d))?$/.exec(raw);
  const embedded = /(?:T|\s)(\d{1,2}):([0-5]\d)(?::([0-5]\d))?/.exec(raw);
  const match = direct ?? embedded;
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  const seconds = Number(match[3] ?? 0);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59 || seconds < 0 || seconds > 59) return null;
  return hours * 3600 + minutes * 60 + seconds;
};

const formatDurationText = (minutes: number): string => {
  const safeMinutes = Number.isFinite(minutes) && minutes > 0 ? Math.floor(minutes) : 0;
  const hours = Math.floor(safeMinutes / 60);
  const remainingMinutes = safeMinutes % 60;
  const numberFormatter = new Intl.NumberFormat("fa-IR");
  if (hours > 0 && remainingMinutes > 0) return `${numberFormatter.format(hours)} ساعت و ${numberFormatter.format(remainingMinutes)} دقیقه`;
  if (hours > 0) return `${numberFormatter.format(hours)} ساعت`;
  return `${numberFormatter.format(remainingMinutes)} دقیقه`;
};

export const formatTimesheetReportClock = (value: string | null | undefined): string => extractHourMinute(value) ?? "---";

export const formatTimesheetMiddleDetectionsForReport = (middleDetections: string[]): string => {
  if (!middleDetections.length) return "بدون تردد میانی";
  const details: string[] = [];
  let totalDurationSeconds = 0;

  for (let index = 0; index + 1 < middleDetections.length; index += 2) {
    const rawExit = middleDetections[index];
    const rawReturn = middleDetections[index + 1];
    const exitTime = extractHourMinute(rawExit) ?? String(rawExit || "نامعتبر");
    const returnTime = extractHourMinute(rawReturn) ?? String(rawReturn || "نامعتبر");
    const exitSeconds = parseClockSeconds(rawExit);
    const returnSeconds = parseClockSeconds(rawReturn);
    if (exitSeconds === null || returnSeconds === null) {
      details.push(`نامعتبر: ${exitTime} تا ${returnTime} (فرمت ساعت خروج یا بازگشت معتبر نیست.)`);
    } else if (returnSeconds < exitSeconds) {
      details.push(`نامعتبر: ${exitTime} تا ${returnTime} (زمان بازگشت از زمان خروج زودتر است.)`);
    } else {
      totalDurationSeconds += returnSeconds - exitSeconds;
      details.push(`خروج ${exitTime}، بازگشت ${returnTime}`);
    }
  }

  const parts = [`مجموع: ${formatDurationText(Math.floor(totalDurationSeconds / 60))}`, ...details];
  if (middleDetections.length % 2 === 1) {
    const unmatched = extractHourMinute(middleDetections[middleDetections.length - 1]) ?? middleDetections[middleDetections.length - 1];
    parts.push(`ناقص: خروج ${unmatched} ثبت شده و بازگشت متناظر ندارد`);
  }
  return parts.join(" | ");
};
