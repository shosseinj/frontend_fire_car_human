"use client";

import Link from "next/link";
import {
  ChevronDown,
  CircleCheck,
  ExternalLink,
  Info,
  MapPin,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import type { HelpArticle, HelpBlock } from "../types";
import styles from "../HelpPage.module.css";

type HelpArticleCardProps = {
  article: HelpArticle;
  expanded: boolean;
  onToggle: () => void;
  searchQuery?: string;
};

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function HighlightedText({ text, query }: { text: string; query?: string }) {
  const cleanedQuery = query?.trim();
  if (!cleanedQuery) return <>{text}</>;

  const expression = new RegExp(`(${escapeRegExp(cleanedQuery)})`, "gi");
  const parts = text.split(expression);

  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <mark key={`${part}-${index}`} className={styles.highlight}>
            {part}
          </mark>
        ) : (
          <span key={`${part}-${index}`}>{part}</span>
        ),
      )}
    </>
  );
}

function CalloutIcon({ tone }: { tone: Extract<HelpBlock, { type: "callout" }>["tone"] }) {
  if (tone === "warning") return <TriangleAlert size={18} aria-hidden="true" />;
  if (tone === "success") return <CircleCheck size={18} aria-hidden="true" />;
  return <Info size={18} aria-hidden="true" />;
}

function BlockRenderer({ block }: { block: HelpBlock }) {
  switch (block.type) {
    case "paragraph":
      return <p className={styles.articleParagraph}>{block.text}</p>;

    case "list":
      return (
        <section className={styles.articleBlock}>
          {block.title ? <h4>{block.title}</h4> : null}
          <ul className={styles.bulletList}>
            {block.items.map((item) => (
              <li key={item}>
                <span className={styles.bulletDot} aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      );

    case "steps":
      return (
        <section className={styles.articleBlock}>
          {block.title ? <h4>{block.title}</h4> : null}
          <ol className={styles.stepsList}>
            {block.items.map((item, index) => (
              <li key={item}>
                <span className={styles.stepNumber}>{index + 1}</span>
                <span>{item}</span>
              </li>
            ))}
          </ol>
        </section>
      );

    case "callout":
      return (
        <aside className={`${styles.callout} ${styles[`callout_${block.tone}`]}`}>
          <span className={styles.calloutIcon}>
            <CalloutIcon tone={block.tone} />
          </span>
          <div>
            <strong>{block.title}</strong>
            <p>{block.text}</p>
          </div>
        </aside>
      );

    case "definitions":
      return (
        <dl className={styles.definitionList}>
          {block.items.map((item) => (
            <div key={item.term} className={styles.definitionItem}>
              <dt>{item.term}</dt>
              <dd>{item.description}</dd>
            </div>
          ))}
        </dl>
      );
  }
}

export default function HelpArticleCard({
  article,
  expanded,
  onToggle,
  searchQuery,
}: HelpArticleCardProps) {
  const panelId = `help-article-${article.id}`;

  return (
    <article className={`${styles.articleCard} ${expanded ? styles.articleCardExpanded : ""}`}>
      <button
        type="button"
        className={styles.articleTrigger}
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls={panelId}
      >
        <span className={styles.articleTriggerContent}>
          <span className={styles.articleTitle}>
            <HighlightedText text={article.title} query={searchQuery} />
          </span>
          <span className={styles.articleSummary}>
            <HighlightedText text={article.summary} query={searchQuery} />
          </span>
        </span>
        <span className={`${styles.articleChevron} ${expanded ? styles.articleChevronOpen : ""}`}>
          <ChevronDown size={19} aria-hidden="true" />
        </span>
      </button>

      {expanded ? (
        <div id={panelId} className={styles.articlePanel}>
          {(article.route || article.access) && (
            <div className={styles.articleMeta}>
              {article.route ? (
                <Link href={article.route} className={styles.routeLink}>
                  <MapPin size={15} aria-hidden="true" />
                  <span>{article.routeLabel ?? "بازکردن بخش"}</span>
                  <ExternalLink size={13} aria-hidden="true" />
                </Link>
              ) : null}
              {article.access ? (
                <span className={styles.accessBadge}>
                  <ShieldCheck size={15} aria-hidden="true" />
                  {article.access}
                </span>
              ) : null}
            </div>
          )}

          <div className={styles.articleContent}>
            {article.blocks.map((block, index) => (
              <BlockRenderer key={`${article.id}-${block.type}-${index}`} block={block} />
            ))}
          </div>
        </div>
      ) : null}
    </article>
  );
}
