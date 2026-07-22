// src/app/attendance-reports/hooks/useYearMonthDayOptions.ts

import { useMemo } from "react";
import { persianMonths } from "../../utils/dateUtils";

export function useYearMonthDayOptions(currentYear: number) {
  const yearOptions = useMemo(
    () => Array.from({ length: 11 }, (_, i) => ({ value: currentYear - 5 + i, label: String(currentYear - 5 + i) })),
    [currentYear]
  );
  const monthOptions = useMemo(() => persianMonths.map((m, i) => ({ value: i + 1, label: m })), []);
  const dayOptions = useMemo(() => Array.from({ length: 31 }, (_, i) => ({ value: i + 1, label: `${i + 1}` })), []);
  return { yearOptions, monthOptions, dayOptions };
}