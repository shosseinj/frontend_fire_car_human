"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Layout from "../components/layout/Layout";
import ProtectedRoute from "../components/auth/ProtectedRoute";
import { ImportResultSummary, readImportResult } from "../utils/importResults";
import { formatBrowserLocalDateTime } from "../utils/dateUtils";

function formatFileSize(size: number) {
  if (!size) return "نامشخص";
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}

function ImportResultsContent() {
  const router = useRouter();
  const [result, setResult] = useState<ImportResultSummary | null>(null);

  useEffect(() => {
    setResult(readImportResult());
  }, []);

  const successRate = useMemo(() => {
    if (!result?.totalCount) return 0;
    return Math.round((result.successCount / result.totalCount) * 100);
  }, [result]);

  if (!result) {
    return (
      <Layout title="نتیجه ورود اطلاعات" showHeader showFooter>
        <main className="app-page-container">
          <section className="app-card flex min-h-[360px] flex-col items-center justify-center text-center">
            <div className="mb-4 text-5xl">📭</div>
            <h1 className="mb-2 text-2xl font-black text-[var(--text-primary)]">
              نتیجه‌ای برای نمایش وجود ندارد
            </h1>
            <p className="mb-6 max-w-xl text-sm leading-8 text-[var(--text-secondary)]">
              هنوز نتیجه‌ای از ورود فایل اکسل یا ZIP در این نشست ثبت نشده است.
              پس از انجام Import، خلاصه نتیجه در این صفحه نمایش داده می‌شود.
            </p>
            <button
              type="button"
              onClick={() => router.back()}
              className="app-primary-action"
            >
              بازگشت
            </button>
          </section>
        </main>
      </Layout>
    );
  }

  const resultTypeTitle =
    result.type === "excel" ? "ورود اطلاعات از اکسل" : "ورود تصاویر از ZIP";
  const statusText = result.failedCount > 0 ? "دارای خطا" : "موفق";

  return (
    <Layout title="نتیجه ورود اطلاعات" showHeader showFooter>
      <main className="app-page-container space-y-5">
        <section className="app-card overflow-hidden p-0">
          <div className="flex flex-col gap-4 border-b border-[var(--card-border)] p-5 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="mb-2 inline-flex rounded-full border border-[var(--card-border)] px-3 py-1 text-xs font-bold text-[var(--accent)]">
                {resultTypeTitle}
              </div>
              <h1 className="text-2xl font-black text-[var(--text-primary)]">
                خلاصه نتیجه Import
              </h1>
              <p className="mt-2 text-sm leading-7 text-[var(--text-secondary)]">
                فایل {result.fileName} در{" "}
                {formatBrowserLocalDateTime(result.createdAt, { placeholder: "نامشخص" })} پردازش شد.
              </p>
            </div>
            <div
              className={`rounded-2xl px-4 py-3 text-center text-sm font-black ${result.failedCount > 0 ? "bg-red-500/10 text-red-500" : "bg-emerald-500/10 text-emerald-500"}`}
            >
              {statusText}
            </div>
          </div>

          <div className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="app-stat-card">
              <span>کل رکوردها</span>
              <strong>{result.totalCount.toLocaleString("fa-IR")}</strong>
            </div>
            <div className="app-stat-card">
              <span>موفق</span>
              <strong className="text-emerald-500">
                {result.successCount.toLocaleString("fa-IR")}
              </strong>
            </div>
            <div className="app-stat-card">
              <span>ناموفق</span>
              <strong className="text-red-500">
                {result.failedCount.toLocaleString("fa-IR")}
              </strong>
            </div>
            <div className="app-stat-card">
              <span>درصد موفقیت</span>
              <strong>{successRate.toLocaleString("fa-IR")}%</strong>
            </div>
          </div>
        </section>

        <section className="grid gap-5 lg:grid-cols-[1fr_1.4fr]">
          <div className="app-card space-y-4">
            <h2 className="text-lg font-black text-[var(--text-primary)]">
              جزئیات فایل
            </h2>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-4 rounded-xl bg-[rgba(var(--accent-rgb),0.06)] p-3">
                <dt className="text-[var(--text-secondary)]">نام فایل</dt>
                <dd className="max-w-[60%] truncate font-bold text-[var(--text-primary)]">
                  {result.fileName}
                </dd>
              </div>
              <div className="flex justify-between gap-4 rounded-xl bg-[rgba(var(--accent-rgb),0.06)] p-3">
                <dt className="text-[var(--text-secondary)]">حجم فایل</dt>
                <dd className="font-bold text-[var(--text-primary)]">
                  {formatFileSize(result.fileSize)}
                </dd>
              </div>
              <div className="flex justify-between gap-4 rounded-xl bg-[rgba(var(--accent-rgb),0.06)] p-3">
                <dt className="text-[var(--text-secondary)]">ایجاد شده</dt>
                <dd className="font-bold text-[var(--text-primary)]">
                  {result.createdCount.toLocaleString("fa-IR")}
                </dd>
              </div>
              <div className="flex justify-between gap-4 rounded-xl bg-[rgba(var(--accent-rgb),0.06)] p-3">
                <dt className="text-[var(--text-secondary)]">
                  به‌روزرسانی شده
                </dt>
                <dd className="font-bold text-[var(--text-primary)]">
                  {result.updatedCount.toLocaleString("fa-IR")}
                </dd>
              </div>
              <div className="flex justify-between gap-4 rounded-xl bg-[rgba(var(--accent-rgb),0.06)] p-3">
                <dt className="text-[var(--text-secondary)]">رد شده</dt>
                <dd className="font-bold text-[var(--text-primary)]">
                  {result.skippedCount.toLocaleString("fa-IR")}
                </dd>
              </div>
            </dl>
          </div>

          <div className="app-card">
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2 className="text-lg font-black text-[var(--text-primary)]">
                خطاها و هشدارها
              </h2>
              <span className="rounded-full bg-red-500/10 px-3 py-1 text-xs font-bold text-red-500">
                {result.issues.length.toLocaleString("fa-IR")} مورد
              </span>
            </div>

            {result.issues.length ? (
              <div className="max-h-[420px] overflow-auto rounded-2xl border border-[var(--card-border)]">
                <table className="w-full min-w-[620px] text-right text-sm">
                  <thead className="sticky top-0 bg-[var(--card-bg)] text-[var(--text-secondary)]">
                    <tr>
                      <th className="px-4 py-3 font-black">ردیف</th>
                      <th className="px-4 py-3 font-black">کد ملی</th>
                      <th className="px-4 py-3 font-black">نام</th>
                      <th className="px-4 py-3 font-black">دلیل</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.issues.map((issue, index) => (
                      <tr
                        key={`${issue.reason}-${index}`}
                        className="border-t border-[var(--card-border)]"
                      >
                        <td className="px-4 py-3 text-[var(--text-secondary)]">
                          {issue.row ?? index + 1}
                        </td>
                        <td className="px-4 py-3 text-[var(--text-primary)]">
                          {issue.nationalCode ?? "—"}
                        </td>
                        <td className="px-4 py-3 text-[var(--text-primary)]">
                          {issue.name ?? "—"}
                        </td>
                        <td className="px-4 py-3 text-red-500">
                          {issue.reason}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-5 text-center text-sm font-bold leading-8 text-emerald-500">
                خطا یا هشدار قابل نمایش وجود ندارد.
              </div>
            )}
          </div>
        </section>
      </main>
    </Layout>
  );
}

export default function ImportResultsPage() {
  return (
    <ProtectedRoute>
      <ImportResultsContent />
    </ProtectedRoute>
  );
}
