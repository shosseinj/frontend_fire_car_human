"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { useTheme } from "../../providers/ThemeProvider";
import styles from "./ComboBox.module.css";

export type ComboBoxValue = string | number;

export interface ComboBoxOption<T extends ComboBoxValue = number> {
  value: T;
  label: string;
  disabled?: boolean;
}

interface ComboBoxProps<T extends ComboBoxValue = number> {
  options: ComboBoxOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
  placeholder?: string;
  label?: string;
  icon?: string;
  width?: string;
  className?: string;
  id?: string;
  name?: string;
  disabled?: boolean;
  loading?: boolean;
  required?: boolean;
  error?: string;
  searchable?: boolean;
  emptyMessage?: string;
  loadingMessage?: string;
  ariaLabel?: string;
  dir?: "rtl" | "ltr";
  dropdownPreferredWidth?: number;
  dropdownZIndex?: number;
  wrapOptionText?: boolean;
}

type DropdownPosition = {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
};

const normalizeSearch = (value: string) => value.trim().toLocaleLowerCase("fa-IR");

function ComboBox<T extends ComboBoxValue = number>({
  options,
  value,
  onChange,
  placeholder = "انتخاب کنید",
  label,
  icon,
  width = "100%",
  className = "",
  id,
  name,
  disabled = false,
  loading = false,
  required = false,
  error,
  searchable = true,
  emptyMessage = "موردی یافت نشد",
  loadingMessage = "در حال بارگذاری...",
  ariaLabel,
  dir = "rtl",
  dropdownPreferredWidth,
  dropdownZIndex = 1_000_010,
  wrapOptionText = false,
}: ComboBoxProps<T>) {
  const { theme } = useTheme();
  const generatedId = useId();
  const controlId = id ?? `combobox-${generatedId.replace(/:/g, "")}`;
  const listboxId = `${controlId}-listbox`;
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const [position, setPosition] = useState<DropdownPosition | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const selectedOption = useMemo(
    () => options.find((option) => Object.is(option.value, value)),
    [options, value],
  );

  const filteredOptions = useMemo(() => {
    const query = normalizeSearch(searchTerm);
    if (!query) return options;
    return options.filter((option) => normalizeSearch(option.label).includes(query));
  }, [options, searchTerm]);

  const enabledIndexes = useMemo(
    () => filteredOptions.map((option, index) => (!option.disabled ? index : -1)).filter((index) => index >= 0),
    [filteredOptions],
  );

  const closeDropdown = useCallback(() => {
    setIsOpen(false);
    setSearchTerm("");
    setActiveIndex(-1);
  }, []);

  const updatePosition = useCallback(() => {
    const button = buttonRef.current;
    if (!button) return;

    const rect = button.getBoundingClientRect();
    const viewportPadding = 12;
    const gap = 8;
    const preferredHeight = 320;
    const availableBelow = window.innerHeight - rect.bottom - gap - viewportPadding;
    const availableAbove = rect.top - gap - viewportPadding;
    const openAbove = availableBelow < 190 && availableAbove > availableBelow;
    const maxHeight = Math.max(160, Math.min(preferredHeight, openAbove ? availableAbove : availableBelow));
    const top = openAbove
      ? Math.max(viewportPadding, rect.top - maxHeight - gap)
      : Math.min(window.innerHeight - viewportPadding - maxHeight, rect.bottom + gap);
    const availableWidth = Math.max(0, window.innerWidth - viewportPadding * 2);
    const widthPx = Math.min(
      availableWidth,
      Math.max(rect.width, 220, dropdownPreferredWidth ?? 0),
    );
    const preferredLeft =
      dropdownPreferredWidth && dir === "rtl" ? rect.right - widthPx : rect.left;
    const left = Math.min(
      Math.max(viewportPadding, preferredLeft),
      Math.max(viewportPadding, window.innerWidth - viewportPadding - widthPx),
    );

    setPosition({ top, left, width: widthPx, maxHeight });
  }, [dir, dropdownPreferredWidth]);

  useEffect(() => {
    if (!isOpen) return undefined;
    updatePosition();
    const frame = window.requestAnimationFrame(() => searchRef.current?.focus());
    const handleViewportChange = () => updatePosition();
    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", handleViewportChange, true);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange, true);
    };
  }, [enabledIndexes, filteredOptions, isOpen, updatePosition, value]);

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (!isOpen) return;
      const target = event.target as Node;
      if (!containerRef.current?.contains(target) && !dropdownRef.current?.contains(target)) {
        closeDropdown();
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [closeDropdown, isOpen]);

  useEffect(() => {
    if (!disabled || !isOpen) return undefined;
    const frame = window.requestAnimationFrame(closeDropdown);
    return () => window.cancelAnimationFrame(frame);
  }, [closeDropdown, disabled, isOpen]);

  const selectOption = useCallback(
    (option: ComboBoxOption<T>) => {
      if (option.disabled) return;
      onChange(option.value);
      closeDropdown();
      window.requestAnimationFrame(() => buttonRef.current?.focus());
    },
    [closeDropdown, onChange],
  );

  const openDropdown = () => {
    const selectedIndex = filteredOptions.findIndex(
      (option) => Object.is(option.value, value) && !option.disabled,
    );
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : enabledIndexes[0] ?? -1);
    setIsOpen(true);
  };

  const moveActive = (direction: 1 | -1) => {
    if (enabledIndexes.length === 0) return;
    const currentPosition = enabledIndexes.indexOf(activeIndex);
    const nextPosition = currentPosition < 0
      ? direction === 1 ? 0 : enabledIndexes.length - 1
      : (currentPosition + direction + enabledIndexes.length) % enabledIndexes.length;
    setActiveIndex(enabledIndexes[nextPosition]);
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (disabled || loading) return;

    if (!isOpen && ["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
      event.preventDefault();
      openDropdown();
      return;
    }

    if (!isOpen) return;
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        moveActive(1);
        break;
      case "ArrowUp":
        event.preventDefault();
        moveActive(-1);
        break;
      case "Home":
        event.preventDefault();
        setActiveIndex(enabledIndexes[0] ?? -1);
        break;
      case "End":
        event.preventDefault();
        setActiveIndex(enabledIndexes.at(-1) ?? -1);
        break;
      case "Enter": {
        event.preventDefault();
        const option = filteredOptions[activeIndex];
        if (option) selectOption(option);
        break;
      }
      case "Escape":
        event.preventDefault();
        closeDropdown();
        window.requestAnimationFrame(() => buttonRef.current?.focus());
        break;
      case "Tab":
        closeDropdown();
        break;
      default:
        break;
    }
  };

  const rootStyle = { "--combobox-width": width } as CSSProperties;
  const displayValue = selectedOption?.label ?? placeholder;
  const hasError = Boolean(error);

  const dropdownContent = isOpen && position ? (
    <div
      ref={dropdownRef}
      className={styles.dropdown}
      data-ui-overlay="combobox"
      data-theme={theme}
      data-dir={dir}
      data-wrap-options={wrapOptionText ? "true" : "false"}
      style={{
        top: position.top,
        left: position.left,
        width: position.width,
        maxHeight: position.maxHeight,
        zIndex: dropdownZIndex,
      }}
      onKeyDown={handleKeyDown}
    >
      {searchable && options.length > 6 ? (
        <div className={styles.searchWrap}>
          <input
            ref={searchRef}
            type="text"
            value={searchTerm}
            onChange={(event) => {
              setSearchTerm(event.target.value);
              setActiveIndex(0);
            }}
            placeholder="جستجو..."
            className={styles.searchInput}
            aria-label={`جستجو در ${label ?? ariaLabel ?? placeholder}`}
            autoComplete="off"
          />
        </div>
      ) : null}

      <div id={listboxId} className={styles.optionsList} role="listbox" aria-label={label ?? ariaLabel ?? placeholder}>
        {loading ? (
          <div className={styles.stateMessage}>{loadingMessage}</div>
        ) : filteredOptions.length > 0 ? (
          filteredOptions.map((option, index) => {
            const selected = Object.is(value, option.value);
            const active = index === activeIndex;
            return (
              <button
                key={`${typeof option.value}-${String(option.value)}`}
                type="button"
                className={styles.option}
                data-selected={selected ? "true" : "false"}
                data-active={active ? "true" : "false"}
                role="option"
                aria-selected={selected}
                disabled={option.disabled}
                onMouseEnter={() => !option.disabled && setActiveIndex(index)}
                onClick={(event) => {
                  event.stopPropagation();
                  selectOption(option);
                }}
              >
                <span className={styles.optionLabel} title={option.label}>{option.label}</span>
                {selected ? <span className={styles.checkMark} aria-hidden="true">✓</span> : null}
              </button>
            );
          })
        ) : (
          <div className={styles.stateMessage}>{emptyMessage}</div>
        )}
      </div>
    </div>
  ) : null;

  return (
    <div
      ref={containerRef}
      className={`${styles.root} ${className}`.trim()}
      style={rootStyle}
      data-theme={theme}
      data-disabled={disabled ? "true" : "false"}
      data-invalid={hasError ? "true" : "false"}
      dir={dir}
    >
      {label ? (
        <label htmlFor={controlId} className={styles.label}>
          {label}
          {required ? <span className={styles.required} aria-hidden="true"> *</span> : null}
        </label>
      ) : null}

      {name ? <input type="hidden" name={name} value={value === null ? "" : String(value)} /> : null}

      <button
        ref={buttonRef}
        id={controlId}
        type="button"
        role="combobox"
        className={styles.trigger}
        onClick={(event) => {
          event.stopPropagation();
          if (disabled || loading) return;
          if (isOpen) closeDropdown();
          else openDropdown();
        }}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-required={required}
        aria-invalid={hasError}
        aria-disabled={disabled}
      >
        <span className={styles.triggerContent}>
          {icon ? <span className={styles.icon} aria-hidden="true">{icon}</span> : null}
          <span className={selectedOption ? styles.value : styles.placeholder}>{loading ? loadingMessage : displayValue}</span>
        </span>
        <span className={styles.chevron} data-open={isOpen ? "true" : "false"} aria-hidden="true">⌄</span>
      </button>

      {error ? <span className={styles.errorText} role="alert">{error}</span> : null}
      {isOpen && typeof document !== "undefined" ? createPortal(dropdownContent, document.body) : null}
    </div>
  );
}

export default ComboBox;
