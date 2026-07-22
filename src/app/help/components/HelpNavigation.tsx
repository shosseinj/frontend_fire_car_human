"use client";

import { ChevronLeft } from "lucide-react";
import type { HelpCategory } from "../types";
import HelpIcon from "./HelpIcon";
import styles from "../HelpPage.module.css";

type HelpNavigationProps = {
  categories: HelpCategory[];
  activeCategoryId: string;
  onSelect: (categoryId: string) => void;
};

export default function HelpNavigation({
  categories,
  activeCategoryId,
  onSelect,
}: HelpNavigationProps) {
  return (
    <nav className={styles.navigation} aria-label="دسته‌بندی مستندات">
      <div className={styles.navigationHeader}>
        <span>فهرست مستندات</span>
        <small>{categories.length} دسته</small>
      </div>

      <div className={styles.navigationList}>
        {categories.map((category) => {
          const active = category.id === activeCategoryId;
          return (
            <button
              key={category.id}
              type="button"
              onClick={() => onSelect(category.id)}
              className={`${styles.navigationItem} ${active ? styles.navigationItemActive : ""}`}
              aria-current={active ? "page" : undefined}
            >
              <span className={styles.navigationIcon}>
                <HelpIcon name={category.icon} size={18} />
              </span>
              <span className={styles.navigationText}>
                <strong>{category.title}</strong>
                <small>{category.articles.length} مطلب</small>
              </span>
              <ChevronLeft size={16} className={styles.navigationArrow} aria-hidden="true" />
            </button>
          );
        })}
      </div>
    </nav>
  );
}
