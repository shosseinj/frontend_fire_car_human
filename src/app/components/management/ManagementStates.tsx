"use client";

import { LoaderCircle, ShieldX } from "lucide-react";
import styles from "./management.module.css";

export function PageLoading({ message = "در حال آماده‌سازی صفحه..." }: { message?: string }) {
  return (
    <div className={styles.centerState} role="status" dir="rtl">
      <LoaderCircle className={styles.spinner} size={30} />
      <strong>{message}</strong>
    </div>
  );
}

export function AccessDenied({ message }: { message: string }) {
  return (
    <section className={styles.centerState} role="alert" dir="rtl">
      <span className={styles.deniedIcon}><ShieldX size={34} /></span>
      <h2>دسترسی غیرمجاز</h2>
      <p>{message}</p>
    </section>
  );
}
