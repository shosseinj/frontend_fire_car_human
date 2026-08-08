import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen bg-[var(--background)] px-4 py-10 text-[var(--text-primary)]" dir="rtl">
      <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center rounded-3xl border border-[var(--card-border)] bg-[var(--card-bg)] p-8 text-center shadow-[var(--shadow-xl)]">
        <div className="mb-5 grid h-16 w-16 place-items-center rounded-full bg-[var(--accent-soft)] text-2xl font-black text-[var(--accent)]">
          404
        </div>
        <h1 className="text-2xl font-black">صفحه پیدا نشد</h1>
        <p className="mt-3 leading-8 text-[var(--text-secondary)]">
          آدرس وارد شده وجود ندارد یا دسترسی به آن تغییر کرده است.
        </p>
        <Link
          href="/"
          className="mt-6 rounded-2xl bg-[var(--accent)] px-5 py-3 font-bold text-white shadow-lg transition hover:-translate-y-0.5"
        >
          بازگشت به کنترل تردد
        </Link>
      </div>
    </main>
  );
}
