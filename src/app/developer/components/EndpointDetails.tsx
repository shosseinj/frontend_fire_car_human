"use client";

import { Clipboard, ExternalLink, LockKeyhole, ShieldCheck, X } from "lucide-react";
import { toastError, toastInfo } from "../../utils/alerts";
import type { DeveloperEndpoint, JsonValue } from "../types";
import { formatJson, isEndpointTestable } from "../utils";
import styles from "../Developer.module.css";

type EndpointDetailsProps = {
  endpoint: DeveloperEndpoint | null;
  onClose: () => void;
  onLoadInTester: (endpoint: DeveloperEndpoint) => void;
};

const JsonBlock = ({ title, value }: { title: string; value: JsonValue | undefined }) => {
  const text = formatJson(value);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      toastInfo(`${title} کپی شد.`);
    } catch {
      toastError("کپی انجام نشد.");
    }
  };

  return (
    <div className={styles.detailJsonBlock}>
      <div className={styles.detailJsonHeader}>
        <h4>{title}</h4>
        <button type="button" className={styles.iconButton} onClick={copy} aria-label={`کپی ${title}`}>
          <Clipboard size={15} />
        </button>
      </div>
      <pre dir="ltr" className={styles.codeBlock}>{text}</pre>
    </div>
  );
};

export default function EndpointDetails({ endpoint, onClose, onLoadInTester }: EndpointDetailsProps) {
  if (!endpoint) return null;

  return (
    <div className={styles.drawerOverlay} role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <aside className={styles.drawer} role="dialog" aria-modal="true" aria-labelledby="endpoint-details-title">
        <header className={styles.drawerHeader}>
          <div className={styles.drawerTitleGroup}>
            <div className={styles.methodAndPath}>
              <span className={`${styles.methodBadge} ${styles[`method${endpoint.method}`] ?? ""}`}>{endpoint.method}</span>
              <code dir="ltr">{endpoint.path}</code>
            </div>
            <h2 id="endpoint-details-title">{endpoint.summary}</h2>
            <p>{endpoint.description || "برای این endpoint توضیح تکمیلی ثبت نشده است."}</p>
          </div>
          <button type="button" className={styles.closeButton} onClick={onClose} aria-label="بستن جزئیات">
            <X size={20} />
          </button>
        </header>

        <div className={styles.drawerBody}>
          <div className={styles.detailMetaGrid}>
            <div><span>ماژول</span><strong>{endpoint.app_title}</strong></div>
            <div><span>Operation ID</span><strong dir="ltr">{endpoint.operation_id || "—"}</strong></div>
            <div><span>احراز هویت</span><strong>{endpoint.auth_required ? <><LockKeyhole size={15} /> الزامی</> : <><ShieldCheck size={15} /> عمومی</>}</strong></div>
            <div><span>منسوخ</span><strong>{endpoint.deprecated ? "بله" : "خیر"}</strong></div>
          </div>

          <section className={styles.detailSection}>
            <h3>پارامترها</h3>
            {(["path", "query", "header", "cookie"] as const).map((location) => (
              <div key={location} className={styles.parameterGroup}>
                <h4>{location.toUpperCase()}</h4>
                {endpoint.parameters[location].length ? (
                  endpoint.parameters[location].map((parameter) => (
                    <div className={styles.parameterRow} key={`${location}-${parameter.name}`}>
                      <code dir="ltr">{parameter.name}</code>
                      <span>{parameter.required ? "الزامی" : "اختیاری"}</span>
                      <p>{parameter.description || "بدون توضیح"}</p>
                    </div>
                  ))
                ) : <p className={styles.emptyInline}>پارامتری ندارد.</p>}
              </div>
            ))}
          </section>

          <div className={styles.detailJsonGrid}>
            <JsonBlock title="Request schema" value={endpoint.request_schema ?? null} />
            <JsonBlock title="Sample request body" value={endpoint.sample_request_body} />
            <JsonBlock title="Response schema" value={endpoint.response_schema ?? null} />
            <JsonBlock title="Sample JSON response" value={endpoint.sample_json_response} />
            <JsonBlock title="Generated test request" value={endpoint.test_request as unknown as JsonValue} />
          </div>
        </div>

        <footer className={styles.drawerFooter}>
          <button type="button" className={styles.secondaryButton} onClick={onClose}>بستن</button>
          <button
            type="button"
            className={styles.primaryButton}
            disabled={!isEndpointTestable(endpoint)}
            onClick={() => onLoadInTester(endpoint)}
          >
            <ExternalLink size={17} />
            انتقال به تستر
          </button>
        </footer>
      </aside>
    </div>
  );
}
