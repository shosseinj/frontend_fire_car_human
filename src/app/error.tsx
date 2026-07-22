"use client";

import { useEffect } from "react";
import ErrorDisplay from "./components/ui/ErrorDisplay";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application route error:", error);
  }, [error]);

  return (
    <main className="min-h-screen bg-[var(--background)] px-4 py-10 text-[var(--text-primary)]" dir="rtl">
      <div className="mx-auto flex min-h-[70vh] max-w-xl items-center justify-center">
        <ErrorDisplay
          title="خطای غیرمنتظره"
          message="در بارگذاری این صفحه مشکلی رخ داد. لطفاً دوباره تلاش کنید."
          onRetry={reset}
        />
      </div>
    </main>
  );
}
