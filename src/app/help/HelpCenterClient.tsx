"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpenCheck,
  CheckCircle2,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import Layout from "../components/layout/Layout";
import HelpArticleCard from "./components/HelpArticleCard";
import HelpIcon from "./components/HelpIcon";
import HelpNavigation from "./components/HelpNavigation";
import type { HelpArticle, HelpCategory, HelpQuickLink, HelpSearchResult, HelpSyncMeta } from "./types";
import styles from "./HelpPage.module.css";

const normalizePersianText = (value: string) =>
  value
    .toLocaleLowerCase("fa")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/\u200c/g, " ")
    .replace(/[^\u0600-\u06FFa-z0-9\s]/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

const articleSearchText = (category: HelpCategory, article: HelpArticle) => {
  const blockText = article.blocks
    .flatMap((block) => {
      if (block.type === "paragraph") return [block.text];
      if (block.type === "list" || block.type === "steps") {
        return [block.title ?? "", ...block.items];
      }
      if (block.type === "callout") return [block.title, block.text];
      if (block.type === "definitions") {
        return block.items.flatMap((item) => [item.term, item.description]);
      }
      return [];
    })
    .join(" ");

  return normalizePersianText(
    [
      category.title,
      category.description,
      article.title,
      article.summary,
      article.routeLabel ?? "",
      article.access ?? "",
      ...article.keywords,
      blockText,
    ].join(" "),
  );
};

type HelpCenterClientProps = {
  categories: HelpCategory[];
  quickLinks: HelpQuickLink[];
  syncMeta: HelpSyncMeta;
};

export default function HelpCenterClient({ categories, quickLinks, syncMeta }: HelpCenterClientProps) {
  const helpCategories = categories;
  const helpQuickLinks = quickLinks;

  const searchIndex = useMemo(
    () =>
      helpCategories.flatMap((category) =>
        category.articles.map((article) => ({
          category,
          article,
          searchableText: articleSearchText(category, article),
        })),
      ),
    [helpCategories],
  );
  const [activeCategoryId, setActiveCategoryId] = useState(() => helpCategories[0]?.id ?? "");
  const [query, setQuery] = useState("");
  const [expandedArticleIds, setExpandedArticleIds] = useState<Set<string>>(
    () => new Set(helpCategories[0]?.articles[0] ? [helpCategories[0].articles[0].id] : []),
  );
  const contentRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const activeCategory = useMemo(
    () => helpCategories.find((category) => category.id === activeCategoryId) ?? helpCategories[0],
    [activeCategoryId, helpCategories],
  );

  const normalizedQuery = useMemo(() => normalizePersianText(query), [query]);

  const searchResults = useMemo<HelpSearchResult[]>(() => {
    if (!normalizedQuery) return [];

    const tokens = normalizedQuery.split(" ").filter(Boolean);

    return searchIndex
      .map(({ category, article, searchableText }) => {
        const title = normalizePersianText(article.title);
        const categoryTitle = normalizePersianText(category.title);
        let score = 0;

        for (const token of tokens) {
          if (!searchableText.includes(token)) return null;
          score += 1;
          if (title.includes(token)) score += 5;
          if (categoryTitle.includes(token)) score += 3;
          if (article.keywords.some((keyword) => normalizePersianText(keyword).includes(token))) score += 2;
        }

        return { category, article, score };
      })
      .filter((result): result is HelpSearchResult => result !== null)
      .sort((first, second) => second.score - first.score || first.article.title.localeCompare(second.article.title, "fa"));
  }, [normalizedQuery, searchIndex]);

  const totalArticles = useMemo(
    () => helpCategories.reduce((sum, category) => sum + category.articles.length, 0),
    [helpCategories],
  );

  const selectCategory = (categoryId: string) => {
    const category = helpCategories.find((item) => item.id === categoryId);
    if (!category) return;

    setQuery("");
    setActiveCategoryId(categoryId);
    setExpandedArticleIds(new Set(category.articles[0] ? [category.articles[0].id] : []));
    requestAnimationFrame(() => contentRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const openArticle = (categoryId: string, articleId: string) => {
    setQuery("");
    setActiveCategoryId(categoryId);
    setExpandedArticleIds(new Set([articleId]));
    requestAnimationFrame(() => contentRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const toggleArticle = (articleId: string) => {
    setExpandedArticleIds((current) => {
      const next = new Set(current);
      if (next.has(articleId)) next.delete(articleId);
      else next.add(articleId);
      return next;
    });
  };

  const isSearchMode = normalizedQuery.length > 0;

  useEffect(() => {
    const handleSearchShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };

    document.addEventListener("keydown", handleSearchShortcut);
    return () => document.removeEventListener("keydown", handleSearchShortcut);
  }, []);

  if (!activeCategory) {
    return (
      <Layout title="مرکز راهنما و مستندات" showHeader showFooter>
        <main className={styles.page} dir="rtl">
          <div className={styles.emptyState}>
            <Search size={34} aria-hidden="true" />
            <h3>محتوای راهنما در دسترس نیست</h3>
            <p>ساختار پروژه برای تولید راهنما قابل خواندن نبود.</p>
          </div>
        </main>
      </Layout>
    );
  }

  return (
    <Layout
      title="مرکز راهنما و مستندات"
      subtitle="راهنمای کاربردی سامانه پایش تصویری، تشخیص و حضور و غیاب"
      showHeader
      showFooter
    >
      <main className={styles.page} dir="rtl">
        <section className={styles.hero} aria-labelledby="help-page-title">
          <div className={styles.heroGlow} aria-hidden="true" />
          <div className={styles.heroContent}>
            <div className={styles.heroBadge}>
              <BookOpenCheck size={16} aria-hidden="true" />
              <span>مستندات عملیاتی سامانه</span>
              <span className={styles.statusDot} />
              <span>همگام با فرانت</span>
            </div>

            <div className={styles.heroHeading}>
              <div>
                <h1 id="help-page-title">پاسخ هر سؤال، دقیقاً کنار همان فرایند</h1>
                <p>
                  راهنمای جامع سامانه که ساختار صفحات و منوی واقعی فرانت را خودکار شناسایی می‌کند و فقط مستنداتی را نمایش می‌دهد که نقش فعلی شما اجازه مشاهده آن‌ها را دارد.
                </p>
              </div>

              <div className={styles.heroStats} aria-label="آمار مستندات">
                <div>
                  <strong>{helpCategories.length}</strong>
                  <span>دسته اصلی</span>
                </div>
                <div>
                  <strong>{totalArticles}</strong>
                  <span>مطلب کاربردی</span>
                </div>
                <div>
                  <strong>{syncMeta.totalRoutes}</strong>
                  <span>مسیر شناسایی‌شده</span>
                </div>
              </div>
            </div>

            <label className={styles.searchBox}>
              <Search size={21} aria-hidden="true" />
              <span className={styles.srOnly}>جستجو در مستندات</span>
              <input
                ref={searchInputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="مثلاً: افزودن دوربین، انتقال لاگ، کارکرد ماهیانه یا خروجی Excel"
                autoComplete="off"
              />
              {query ? (
                <button type="button" onClick={() => setQuery("")} aria-label="پاک کردن جستجو">
                  <X size={18} aria-hidden="true" />
                </button>
              ) : (
                <kbd>Ctrl + K</kbd>
              )}
            </label>

            <div className={styles.syncStrip} aria-label="وضعیت همگام‌سازی راهنما">
              <span><strong>{syncMeta.navigationRoutes}</strong> مسیر منویی</span>
              <span><strong>{syncMeta.directRoutes}</strong> مسیر مستقیم/وابسته</span>
              <span><strong>{syncMeta.generatedArticles}</strong> مطلب خودکار</span>
              <span>منبع: ساختار واقعی <code>src/app</code> و سایدبار</span>
              <span>فیلتر دسترسی نقش فعال است</span>
            </div>

            <div className={styles.quickLinks} aria-label="دسترسی سریع">
              <span className={styles.quickLinksTitle}>
                <Sparkles size={17} aria-hidden="true" />
                دسترسی سریع
              </span>
              {helpQuickLinks.map((link) => (
                <button
                  key={`${link.categoryId}-${link.articleId}`}
                  type="button"
                  onClick={() => openArticle(link.categoryId, link.articleId)}
                >
                  {link.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        <div className={styles.mobileCategoryControl}>
          <label htmlFor="help-category-select">دسته مستندات</label>
          <select
            id="help-category-select"
            value={activeCategoryId}
            onChange={(event) => selectCategory(event.target.value)}
          >
            {helpCategories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.title} — {category.articles.length} مطلب
              </option>
            ))}
          </select>
        </div>

        <div className={styles.workspace}>
          <aside className={styles.sidebar}>
            <HelpNavigation
              categories={helpCategories}
              activeCategoryId={activeCategoryId}
              onSelect={selectCategory}
            />

            <div className={styles.supportCard}>
              <CheckCircle2 size={21} aria-hidden="true" />
              <div>
                <strong>قبل از ثبت خطا</strong>
                <p>فیلترها، سطح دسترسی، اتصال بک‌اند و وضعیت WebSocket را بررسی کنید.</p>
              </div>
            </div>
          </aside>

          <section ref={contentRef} className={styles.content} aria-live="polite">
            {isSearchMode ? (
              <>
                <header className={styles.contentHeader}>
                  <div className={styles.contentIcon}>
                    <Search size={21} aria-hidden="true" />
                  </div>
                  <div>
                    <span className={styles.contentEyebrow}>نتیجه جستجو</span>
                    <h2>{searchResults.length} نتیجه برای «{query.trim()}»</h2>
                    <p>نتایج از عنوان‌ها، توضیحات، مراحل، هشدارها و واژه‌های کلیدی استخراج شده‌اند.</p>
                  </div>
                </header>

                {searchResults.length > 0 ? (
                  <div className={styles.searchResults}>
                    {searchResults.map(({ category, article }) => (
                      <div key={`${category.id}-${article.id}`} className={styles.searchResultGroup}>
                        <button
                          type="button"
                          className={styles.searchCategoryLabel}
                          onClick={() => selectCategory(category.id)}
                        >
                          <HelpIcon name={category.icon} size={17} />
                          {category.title}
                        </button>
                        <HelpArticleCard
                          article={article}
                          expanded={expandedArticleIds.has(article.id)}
                          onToggle={() => toggleArticle(article.id)}
                          searchQuery={query}
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className={styles.emptyState}>
                    <Search size={34} aria-hidden="true" />
                    <h3>نتیجه‌ای پیدا نشد</h3>
                    <p>عبارت کوتاه‌تری مانند «دوربین»، «مرخصی»، «لاگ» یا «جدول» وارد کنید.</p>
                    <button type="button" onClick={() => setQuery("")}>نمایش همه مستندات</button>
                  </div>
                )}
              </>
            ) : (
              <>
                <header className={styles.contentHeader}>
                  <div className={styles.contentIcon}>
                    <HelpIcon name={activeCategory.icon} size={23} />
                  </div>
                  <div>
                    <span className={styles.contentEyebrow}>راهنمای بخش</span>
                    <h2>{activeCategory.title}</h2>
                    <p>{activeCategory.description}</p>
                  </div>
                  <span className={styles.articleCount}>{activeCategory.articles.length} مطلب</span>
                </header>

                <div className={styles.articleList}>
                  {activeCategory.articles.map((article) => (
                    <HelpArticleCard
                      key={article.id}
                      article={article}
                      expanded={expandedArticleIds.has(article.id)}
                      onToggle={() => toggleArticle(article.id)}
                    />
                  ))}
                </div>
              </>
            )}
          </section>
        </div>
      </main>
    </Layout>
  );
}
