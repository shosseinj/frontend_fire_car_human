// src/app/attendance-reports/hooks/useAlerts.tsx
"use client";

import { useCallback, useMemo } from "react";
import { alertSuccess, toastError } from "../../utils/alerts";

export function useAlerts() {
  const showSuccess = useCallback((msg: string) => {
    void alertSuccess(msg.replace(/^✅\s*/, ""), "عملیات موفق");
  }, []);

  const showError = useCallback((msg: string) => {
    toastError(msg.replace(/^❌\s*/, ""), "خطا");
  }, []);

  const AlertsUI = useMemo(() => null, []);

  return { showSuccess, showError, AlertsUI };
}
