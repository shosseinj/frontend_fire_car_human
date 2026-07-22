"use client";

import type { ApiErrorPayload, AppToastDetail } from "../../utils/alerts";
import { normalizeApiError } from "../../utils/alerts";

type ToastErrorDetailProps = {
  error: ApiErrorPayload | Error | unknown;
};

export default function ToastErrorDetail({ error }: ToastErrorDetailProps) {
  const normalized = normalizeApiError(error);

  return (
    <div className="app-toast-detail" role="alert" aria-label="جزئیات خطاهای اعتبارسنجی">
      <strong className="app-toast-detail__title">{normalized.title}</strong>
      <p className="app-toast-detail__summary">{normalized.message}</p>
      {normalized.details.length > 0 && (
        <ul className="app-toast-detail__list">
          {normalized.details.map((detail: AppToastDetail, index: number) => (
            <li key={`${detail.field ?? "field"}-${index}`} className="app-toast-detail__item">
              <span className="app-toast-detail__field">{detail.fieldLabel ?? detail.field}</span>
              <span className="app-toast-detail__message">{detail.message}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
