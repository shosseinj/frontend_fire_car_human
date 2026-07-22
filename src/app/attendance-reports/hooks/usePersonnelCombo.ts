// src/app/attendance-reports/hooks/usePersonnelCombo.ts

import { useMemo } from "react";
import { PersonnelOption } from "../types";

export function usePersonnelCombo(options: PersonnelOption[]) {
  return useMemo(
    () => [
      { value: 0, label: "همه پرسنل" },
      ...options.map((p) => ({ value: p.id, label: `${p.full_name} (${p.national_code})` })),
    ],
    [options]
  );
}