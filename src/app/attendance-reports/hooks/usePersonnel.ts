// src/app/attendance-reports/hooks/usePersonnel.ts

import { useState, useEffect } from "react";
import { PersonnelOption } from "../types";
import { URLs } from "../../config/urls";
import { authFetch } from "../../providers/AuthProvider";

export function usePersonnel() {
  const [options, setOptions] = useState<PersonnelOption[]>([]);
  useEffect(() => {
    const ctrl = new AbortController();
    authFetch(`${URLs.fastapi.api}/personnel/`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(r)))
      .then((raw: any[]) =>
        setOptions(
          raw.map((p) => ({
            id: p.id,
            national_code: p.national_code,
            full_name: `${p.fname} ${p.lname}`.trim(),
            section_id: p.section_id || null,
            section_name: p.section_name || null,
          })),
        ),
      )
      .catch((e) => {
        if (e?.name !== "AbortError") console.error(e);
      });
    return () => ctrl.abort();
  }, []);
  return options;
}
