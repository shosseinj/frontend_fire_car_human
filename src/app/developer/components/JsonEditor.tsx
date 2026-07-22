"use client";

import { Braces, Clipboard, Eraser, RotateCcw, WandSparkles } from "lucide-react";
import { memo } from "react";
import { toastError, toastInfo } from "../../utils/alerts";
import styles from "../Developer.module.css";

type JsonEditorProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onFormat: () => void;
  onReset?: () => void;
  onClear?: () => void;
  rows?: number;
  placeholder?: string;
  description?: string;
};

function JsonEditor({
  id,
  label,
  value,
  onChange,
  onFormat,
  onReset,
  onClear,
  rows = 9,
  placeholder = "{}",
  description,
}: JsonEditorProps) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      toastInfo("محتوا در کلیپ‌بورد کپی شد.");
    } catch {
      toastError("کپی محتوا انجام نشد.");
    }
  };

  return (
    <section className={styles.jsonEditor}>
      <div className={styles.jsonEditorHeader}>
        <div>
          <label htmlFor={id} className={styles.fieldLabel}>
            <Braces size={16} aria-hidden="true" />
            {label}
          </label>
          {description && <p className={styles.fieldHint}>{description}</p>}
        </div>
        <div className={styles.inlineActions}>
          <button type="button" className={styles.iconButton} onClick={onFormat} aria-label={`قالب‌بندی ${label}`} title="قالب‌بندی JSON">
            <WandSparkles size={16} />
          </button>
          {onReset && (
            <button type="button" className={styles.iconButton} onClick={onReset} aria-label={`بازنشانی ${label}`} title="بازنشانی نمونه">
              <RotateCcw size={16} />
            </button>
          )}
          {onClear && (
            <button type="button" className={styles.iconButton} onClick={onClear} aria-label={`پاک‌کردن ${label}`} title="پاک‌کردن">
              <Eraser size={16} />
            </button>
          )}
          <button type="button" className={styles.iconButton} onClick={copy} aria-label={`کپی ${label}`} title="کپی">
            <Clipboard size={16} />
          </button>
        </div>
      </div>
      <textarea
        id={id}
        dir="ltr"
        spellCheck={false}
        className={styles.codeTextarea}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={rows}
        placeholder={placeholder}
      />
    </section>
  );
}

export default memo(JsonEditor);
