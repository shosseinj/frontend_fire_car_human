// src/app/attendance-reports/hooks/useCurrentJalali.ts

import { useMemo } from "react";
import { getCurrentJalaliDate } from "../../utils/dateUtils";

export function useCurrentJalali() {
  return useMemo(() => getCurrentJalaliDate(), []);
}