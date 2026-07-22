'use strict';

var chunkXQTJHNP5_cjs = require('./chunk-XQTJHNP5.cjs');
var react = require('react');
var reactDom = require('react-dom');
var agGridReact = require('ag-grid-react');
var lucideReact = require('lucide-react');
var framerMotion = require('framer-motion');
var core = require('@dnd-kit/core');
var sortable = require('@dnd-kit/sortable');
var utilities = require('@dnd-kit/utilities');
require('ag-grid-community/styles/ag-grid.css');
require('ag-grid-community/styles/ag-theme-alpine.css');
var jsxRuntime = require('react/jsx-runtime');

function SortableItem({ id, label, onRemove, isDraggable = true }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = sortable.useSortable({ id });
  const style = {
    transform: utilities.CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1
  };
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "div",
    {
      ref: setNodeRef,
      style: {
        ...style,
        backgroundColor: "var(--accent-soft)",
        color: "var(--accent)",
        boxShadow: isDragging ? "0 8px 20px -8px var(--accent-glow, rgba(0,0,0,0.35))" : "0 1px 2px rgba(0,0,0,0.06)"
      },
      className: "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm font-medium select-none",
      children: [
        isDraggable && /* @__PURE__ */ jsxRuntime.jsx("div", { ...attributes, ...listeners, className: "cursor-grab", style: { color: "var(--accent)", opacity: 0.6 }, children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.GripVertical, { className: "w-3.5 h-3.5" }) }),
        /* @__PURE__ */ jsxRuntime.jsx("span", { className: "truncate max-w-[160px]", children: label }),
        onRemove && /* @__PURE__ */ jsxRuntime.jsx(
          "button",
          {
            onClick: () => onRemove(id),
            className: "ml-0.5 p-0.5 rounded transition-colors",
            style: { color: "var(--accent)" },
            onMouseEnter: (e) => {
              e.currentTarget.style.backgroundColor = "rgba(239,68,68,0.15)";
              e.currentTarget.style.color = "var(--danger, #ef4444)";
            },
            onMouseLeave: (e) => {
              e.currentTarget.style.backgroundColor = "transparent";
              e.currentTarget.style.color = "var(--accent)";
            },
            children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.X, { className: "w-3 h-3" })
          }
        )
      ]
    }
  );
}
var JALALI_MONTHS = ["\u0641\u0631\u0648\u0631\u062F\u06CC\u0646", "\u0627\u0631\u062F\u06CC\u0628\u0647\u0634\u062A", "\u062E\u0631\u062F\u0627\u062F", "\u062A\u06CC\u0631", "\u0645\u0631\u062F\u0627\u062F", "\u0634\u0647\u0631\u06CC\u0648\u0631", "\u0645\u0647\u0631", "\u0622\u0628\u0627\u0646", "\u0622\u0630\u0631", "\u062F\u06CC", "\u0628\u0647\u0645\u0646", "\u0627\u0633\u0641\u0646\u062F"];
function JalaliDatePicker({
  value,
  onChange,
  isRange,
  onRangeChange,
  fromValue,
  toValue,
  placeholder,
  isFa = true
}) {
  const [showPicker, setShowPicker] = react.useState(false);
  const [currentMonth, setCurrentMonth] = react.useState(() => {
    const now = /* @__PURE__ */ new Date();
    const j = chunkXQTJHNP5_cjs.toJalali(now.getFullYear(), now.getMonth() + 1, now.getDate());
    return { year: j.jy, month: j.jm };
  });
  const [tempDate, setTempDate] = react.useState(value);
  const [tempRangeFrom, setTempRangeFrom] = react.useState(fromValue || null);
  const [tempRangeTo, setTempRangeTo] = react.useState(toValue || null);
  const pickerRef = react.useRef(null);
  react.useEffect(() => {
    const handleClickOutside = (e) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) setShowPicker(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);
  const getDaysInMonth = (year, month) => {
    if (month <= 6) return 31;
    if (month <= 11) return 30;
    const isLeap = (year * 8 + 29) % 33 < 8;
    return isLeap ? 30 : 29;
  };
  const getFirstDayOfMonth = (year, month) => chunkXQTJHNP5_cjs.fromJalali(year, month, 1).getDay();
  const handleDateSelect = (day) => {
    const selectedDate = chunkXQTJHNP5_cjs.fromJalali(currentMonth.year, currentMonth.month, day);
    if (!isRange) {
      setTempDate(selectedDate);
      onChange(selectedDate);
      setShowPicker(false);
    } else {
      if (!tempRangeFrom || tempRangeFrom && tempRangeTo) {
        setTempRangeFrom(selectedDate);
        setTempRangeTo(null);
      } else if (tempRangeFrom && !tempRangeTo) {
        if (selectedDate >= tempRangeFrom) {
          setTempRangeTo(selectedDate);
          onRangeChange?.(tempRangeFrom, selectedDate);
          setShowPicker(false);
        } else {
          setTempRangeFrom(selectedDate);
          setTempRangeTo(null);
        }
      }
    }
  };
  const renderCalendar = () => {
    const daysInMonth = getDaysInMonth(currentMonth.year, currentMonth.month);
    const firstDay = getFirstDayOfMonth(currentMonth.year, currentMonth.month);
    const startOffset = (firstDay + 1) % 7;
    const days = [];
    for (let i = 0; i < startOffset; i++) days.push(/* @__PURE__ */ jsxRuntime.jsx("div", { className: "w-8 h-8" }, `empty-${i}`));
    for (let d = 1; d <= daysInMonth; d++) {
      const date = chunkXQTJHNP5_cjs.fromJalali(currentMonth.year, currentMonth.month, d);
      const isSelected = !isRange && tempDate && date.toDateString() === tempDate.toDateString();
      const isInRange = isRange && tempRangeFrom && tempRangeTo && date >= tempRangeFrom && date <= tempRangeTo;
      const isFrom = isRange && tempRangeFrom && date.toDateString() === tempRangeFrom.toDateString();
      const isTo = isRange && tempRangeTo && date.toDateString() === tempRangeTo.toDateString();
      days.push(
        /* @__PURE__ */ jsxRuntime.jsx(
          "button",
          {
            onClick: () => handleDateSelect(d),
            className: `w-8 h-8 rounded-full text-sm transition-colors ${isSelected || isFrom || isTo ? "text-white font-semibold shadow-sm shadow-amber-500/40" : isInRange ? "bg-amber-100 dark:bg-amber-900/50" : "hover:bg-slate-100 dark:hover:bg-slate-800"}`,
            children: chunkXQTJHNP5_cjs.toPersianDigits(d)
          },
          d
        )
      );
    }
    return days;
  };
  const goPrevMonth = () => {
    let newMonth = currentMonth.month - 1;
    let newYear = currentMonth.year;
    if (newMonth < 1) {
      newMonth = 12;
      newYear--;
    }
    setCurrentMonth({ year: newYear, month: newMonth });
  };
  const goNextMonth = () => {
    let newMonth = currentMonth.month + 1;
    let newYear = currentMonth.year;
    if (newMonth > 12) {
      newMonth = 1;
      newYear++;
    }
    setCurrentMonth({ year: newYear, month: newMonth });
  };
  const displayValue = () => {
    if (!isRange) return value ? chunkXQTJHNP5_cjs.formatJalali(value) : placeholder || (isFa ? "\u0627\u0646\u062A\u062E\u0627\u0628 \u062A\u0627\u0631\u06CC\u062E" : "Select date");
    if (fromValue && toValue) return `${chunkXQTJHNP5_cjs.formatJalali(fromValue)} - ${chunkXQTJHNP5_cjs.formatJalali(toValue)}`;
    if (fromValue) return `${chunkXQTJHNP5_cjs.formatJalali(fromValue)} - ?`;
    return placeholder || (isFa ? "\u0628\u0627\u0632\u0647 \u062A\u0627\u0631\u06CC\u062E" : "Date range");
  };
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "relative", ref: pickerRef, children: [
    /* @__PURE__ */ jsxRuntime.jsxs(
      "button",
      {
        type: "button",
        onClick: () => setShowPicker(!showPicker),
        className: "w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm flex items-center justify-between hover:bg-slate-50",
        children: [
          /* @__PURE__ */ jsxRuntime.jsx("span", { className: "truncate text-slate-600 dark:text-slate-300", children: displayValue() }),
          /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Calendar, { className: "w-4 h-4 text-slate-400" })
        ]
      }
    ),
    showPicker && /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "absolute z-[9999999] mt-1 w-72 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 p-3", children: [
      /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex justify-between items-center mb-3", children: [
        /* @__PURE__ */ jsxRuntime.jsx("button", { onClick: goPrevMonth, className: "p-1 rounded hover:bg-slate-100", children: "<" }),
        /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "font-medium", children: [
          JALALI_MONTHS[currentMonth.month - 1],
          " ",
          chunkXQTJHNP5_cjs.toPersianDigits(currentMonth.year)
        ] }),
        /* @__PURE__ */ jsxRuntime.jsx("button", { onClick: goNextMonth, className: "p-1 rounded hover:bg-slate-100", children: ">" })
      ] }),
      /* @__PURE__ */ jsxRuntime.jsx("div", { className: "grid grid-cols-7 gap-1 text-center text-xs text-slate-500 mb-2", children: ["\u0634", "\u06CC", "\u062F", "\u0633", "\u0686", "\u067E", "\u062C"].map((d, i) => /* @__PURE__ */ jsxRuntime.jsx("div", { children: d }, i)) }),
      /* @__PURE__ */ jsxRuntime.jsx("div", { className: "grid grid-cols-7 gap-1", children: renderCalendar() }),
      isRange && tempRangeFrom && !tempRangeTo && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "text-xs text-center mt-2 text-[var(--accent)]", children: "\u0627\u0646\u062A\u062E\u0627\u0628 \u062A\u0627\u0631\u06CC\u062E \u067E\u0627\u06CC\u0627\u0646" }),
      /* @__PURE__ */ jsxRuntime.jsx(
        "button",
        {
          onClick: () => {
            setTempDate(null);
            setTempRangeFrom(null);
            setTempRangeTo(null);
            if (!isRange) onChange(null);
            else onRangeChange?.(null, null);
            setShowPicker(false);
          },
          className: "mt-3 w-full text-xs text-red-500 hover:text-red-700",
          children: isFa ? "\u067E\u0627\u06A9 \u06A9\u0631\u062F\u0646" : "Clear"
        }
      )
    ] })
  ] });
}
function MultiSelect({ options, selected, onChange, placeholder, isFa, label, variant = "default" }) {
  const [open, setOpen] = react.useState(false);
  const [query, setQuery] = react.useState("");
  const [pos, setPos] = react.useState(null);
  const containerRef = react.useRef(null);
  const buttonRef = react.useRef(null);
  const dropdownRef = react.useRef(null);
  const searchRef = react.useRef(null);
  const recalcPosition = react.useCallback(() => {
    const btn = buttonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const estimatedHeight = 300;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < estimatedHeight && rect.top > spaceBelow;
    setPos({
      top: rect.bottom + 4,
      bottom: window.innerHeight - rect.top + 4,
      left: rect.left,
      width: rect.width,
      openUp
    });
  }, []);
  react.useEffect(() => {
    if (!open) {
      setQuery("");
      return;
    }
    recalcPosition();
    const onReposition = () => recalcPosition();
    window.addEventListener("resize", onReposition);
    window.addEventListener("scroll", onReposition, true);
    const focusTimer = setTimeout(() => searchRef.current?.focus(), 30);
    return () => {
      window.removeEventListener("resize", onReposition);
      window.removeEventListener("scroll", onReposition, true);
      clearTimeout(focusTimer);
    };
  }, [open, recalcPosition]);
  react.useEffect(() => {
    const handleClickOutside = (e) => {
      const target = e.target;
      if (containerRef.current && !containerRef.current.contains(target) && dropdownRef.current && !dropdownRef.current.contains(target)) {
        setOpen(false);
      }
    };
    const timeoutId = setTimeout(() => {
      document.addEventListener("mousedown", handleClickOutside);
    }, 0);
    return () => {
      clearTimeout(timeoutId);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);
  const filteredOptions = react.useMemo(() => {
    if (!query.trim()) return options;
    const q = query.trim().toLowerCase();
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, query]);
  const toggleOption = react.useCallback(
    (value) => {
      if (selected.includes(value)) {
        onChange(selected.filter((v) => v !== value));
      } else {
        onChange([...selected, value]);
      }
    },
    [selected, onChange]
  );
  const handleSelectAll = react.useCallback(
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      const visibleValues = filteredOptions.map((o) => o.value);
      onChange(Array.from(/* @__PURE__ */ new Set([...selected, ...visibleValues])));
    },
    [filteredOptions, selected, onChange]
  );
  const handleClearAll = react.useCallback(
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (query.trim()) {
        const visibleValues = new Set(filteredOptions.map((o) => o.value));
        onChange(selected.filter((v) => !visibleValues.has(v)));
      } else {
        onChange([]);
      }
    },
    [filteredOptions, selected, onChange, query]
  );
  const handleCheckboxClick = react.useCallback(
    (e, value) => {
      e.preventDefault();
      e.stopPropagation();
      toggleOption(value);
    },
    [toggleOption]
  );
  const selectedLabels = selected.map((v) => options.find((o) => o.value === v)?.label || v);
  const displayText = selectedLabels.length > 0 ? selectedLabels.join("\u060C ") : placeholder;
  const dropdown = open && pos && /* @__PURE__ */ jsxRuntime.jsxs(
    "div",
    {
      ref: dropdownRef,
      dir: isFa ? "rtl" : "ltr",
      className: "rounded-lg shadow-2xl flex flex-col border",
      style: {
        position: "fixed",
        top: pos.openUp ? void 0 : pos.top,
        bottom: pos.openUp ? pos.bottom : void 0,
        left: pos.left,
        width: Math.max(pos.width, 220),
        maxHeight: 280,
        zIndex: 2147483e3,
        backgroundColor: "var(--card-bg)",
        borderColor: "var(--card-border)",
        boxShadow: "0 20px 48px -16px rgba(0,0,0,0.35)"
      },
      onMouseDown: (e) => e.stopPropagation(),
      children: [
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "p-2 border-b shrink-0", style: { borderBottomColor: "var(--card-border)" }, children: [
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "relative mb-2", children: [
            /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Search, { className: `absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 ${isFa ? "right-2" : "left-2"}`, style: { color: "var(--text-tertiary)" } }),
            /* @__PURE__ */ jsxRuntime.jsx(
              "input",
              {
                ref: searchRef,
                type: "text",
                value: query,
                onChange: (e) => setQuery(e.target.value),
                onClick: (e) => e.stopPropagation(),
                placeholder: isFa ? "\u062C\u0633\u062A\u062C\u0648\u06CC \u0641\u06CC\u0644\u062F..." : "Search fields...",
                className: `w-full h-8 rounded-md border text-xs focus:ring-2 focus:ring-[var(--accent)] outline-none ${isFa ? "pr-7 pl-2" : "pl-7 pr-2"}`,
                style: { borderColor: "var(--card-border)", backgroundColor: "var(--card-bg)", color: "var(--foreground)" }
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex gap-2", children: [
            /* @__PURE__ */ jsxRuntime.jsx(
              "button",
              {
                type: "button",
                onClick: handleSelectAll,
                className: "text-xs px-2 py-1 rounded transition-colors",
                style: { backgroundColor: "var(--accent-soft)", color: "var(--accent)" },
                children: isFa ? "\u0627\u0646\u062A\u062E\u0627\u0628 \u0647\u0645\u0647" : "Select All"
              }
            ),
            /* @__PURE__ */ jsxRuntime.jsx(
              "button",
              {
                type: "button",
                onClick: handleClearAll,
                className: "text-xs px-2 py-1 rounded transition-colors",
                style: { backgroundColor: "var(--hover-bg)", color: "var(--text-secondary)" },
                children: isFa ? "\u062D\u0630\u0641 \u0647\u0645\u0647" : "Clear All"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntime.jsx("div", { className: "overflow-auto", children: filteredOptions.length === 0 ? /* @__PURE__ */ jsxRuntime.jsx("div", { className: "px-3 py-3 text-sm text-center", style: { color: "var(--text-tertiary)" }, children: options.length === 0 ? isFa ? "\u06AF\u0632\u06CC\u0646\u0647\u200C\u0627\u06CC \u0645\u0648\u062C\u0648\u062F \u0646\u06CC\u0633\u062A" : "No options" : isFa ? "\u0646\u062A\u06CC\u062C\u0647\u200C\u0627\u06CC \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" : "No matches" }) : filteredOptions.map((opt) => {
          const isChecked = selected.includes(opt.value);
          return /* @__PURE__ */ jsxRuntime.jsxs(
            "div",
            {
              className: "flex items-center gap-2 px-3 py-2 cursor-pointer text-sm transition-colors",
              style: {
                backgroundColor: isChecked ? "var(--accent-soft)" : "transparent",
                color: isChecked ? "var(--accent)" : "var(--foreground)",
                fontWeight: isChecked ? 600 : 400
              },
              onMouseEnter: (e) => {
                if (!isChecked) e.currentTarget.style.backgroundColor = "var(--hover-bg)";
              },
              onMouseLeave: (e) => {
                if (!isChecked) e.currentTarget.style.backgroundColor = "transparent";
              },
              onClick: (e) => handleCheckboxClick(e, opt.value),
              children: [
                /* @__PURE__ */ jsxRuntime.jsx(
                  "input",
                  {
                    type: "checkbox",
                    checked: isChecked,
                    onChange: () => {
                    },
                    onClick: (e) => e.stopPropagation(),
                    className: "w-4 h-4 rounded accent-[var(--accent)] pointer-events-none shrink-0"
                  }
                ),
                /* @__PURE__ */ jsxRuntime.jsx("span", { className: "truncate", children: opt.label })
              ]
            },
            opt.value
          );
        }) })
      ]
    }
  );
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: variant === "inline-trigger" ? "inline-block relative" : "relative", ref: containerRef, children: [
    label && /* @__PURE__ */ jsxRuntime.jsx("label", { className: "block text-xs font-medium mb-1.5", style: { color: "var(--text-secondary)" }, children: label }),
    variant === "inline-trigger" ? /* @__PURE__ */ jsxRuntime.jsxs(
      "button",
      {
        ref: buttonRef,
        type: "button",
        onClick: (e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((v) => !v);
        },
        className: "flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-sm font-medium border border-dashed transition-colors",
        style: {
          borderColor: "var(--card-border)",
          color: "var(--text-secondary)",
          backgroundColor: open ? "var(--hover-bg)" : "transparent"
        },
        onMouseEnter: (e) => {
          e.currentTarget.style.backgroundColor = "var(--hover-bg)";
        },
        onMouseLeave: (e) => {
          if (!open) e.currentTarget.style.backgroundColor = "transparent";
        },
        children: [
          /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Plus, { className: "w-3.5 h-3.5" }),
          placeholder
        ]
      }
    ) : /* @__PURE__ */ jsxRuntime.jsxs(
      "button",
      {
        ref: buttonRef,
        type: "button",
        onClick: (e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((v) => !v);
        },
        className: "w-full h-9 px-3 rounded-lg border text-sm flex items-center justify-between transition-colors focus:ring-2 focus:ring-[var(--accent)] outline-none",
        style: {
          borderColor: "var(--card-border)",
          backgroundColor: "var(--card-bg)",
          color: "var(--foreground)",
          boxShadow: "0 1px 3px rgba(0,0,0,0.06)"
        },
        onMouseEnter: (e) => {
          e.currentTarget.style.backgroundColor = "var(--hover-bg)";
        },
        onMouseLeave: (e) => {
          e.currentTarget.style.backgroundColor = "var(--card-bg)";
        },
        children: [
          /* @__PURE__ */ jsxRuntime.jsx("span", { className: "truncate", style: { color: "var(--foreground)" }, children: displayText }),
          /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ChevronDown, { className: `w-4 h-4 transition-transform shrink-0 ml-1 ${open ? "rotate-180" : ""}`, style: { color: "var(--text-tertiary)" } })
        ]
      }
    ),
    dropdown && typeof document !== "undefined" ? reactDom.createPortal(dropdown, document.body) : null
  ] });
}
function PivotPagination({ total, page, pageSize, onPageChange, onPageSizeChange, isFa }) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const pageSizes = [20, 50, 100, 200, 500];
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-2 flex-wrap", children: [
    /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-0.5", children: [
      /* @__PURE__ */ jsxRuntime.jsx(
        "button",
        {
          disabled: page === 1,
          onClick: () => onPageChange(1),
          className: "w-7 h-7 flex items-center justify-center rounded border border-slate-200 dark:border-slate-700 text-xs disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors",
          children: "\xAB"
        }
      ),
      /* @__PURE__ */ jsxRuntime.jsx(
        "button",
        {
          disabled: page === 1,
          onClick: () => onPageChange(page - 1),
          className: "w-7 h-7 flex items-center justify-center rounded border border-slate-200 dark:border-slate-700 text-xs disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors",
          children: "\u2039"
        }
      ),
      /* @__PURE__ */ jsxRuntime.jsx("span", { className: "text-xs text-slate-500 px-2 min-w-[70px] text-center", children: isFa ? `${chunkXQTJHNP5_cjs.toPersianDigits(page)} / ${chunkXQTJHNP5_cjs.toPersianDigits(totalPages)}` : `${page} / ${totalPages}` }),
      /* @__PURE__ */ jsxRuntime.jsx(
        "button",
        {
          disabled: page === totalPages,
          onClick: () => onPageChange(page + 1),
          className: "w-7 h-7 flex items-center justify-center rounded border border-slate-200 dark:border-slate-700 text-xs disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors",
          children: "\u203A"
        }
      ),
      /* @__PURE__ */ jsxRuntime.jsx(
        "button",
        {
          disabled: page === totalPages,
          onClick: () => onPageChange(totalPages),
          className: "w-7 h-7 flex items-center justify-center rounded border border-slate-200 dark:border-slate-700 text-xs disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors",
          children: "\xBB"
        }
      )
    ] }),
    /* @__PURE__ */ jsxRuntime.jsx(
      "select",
      {
        value: pageSize,
        onChange: (e) => {
          onPageSizeChange(Number(e.target.value));
          onPageChange(1);
        },
        className: "h-7 px-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs focus:ring-2 focus:ring-[var(--accent)] outline-none",
        children: pageSizes.map((s) => /* @__PURE__ */ jsxRuntime.jsxs("option", { value: s, children: [
          isFa ? chunkXQTJHNP5_cjs.toPersianDigits(s) : s,
          " ",
          isFa ? "\u0631\u062F\u06CC\u0641" : "rows"
        ] }, s))
      }
    )
  ] });
}
function DetailModal({ show, data, columns, title, isFa, onClose }) {
  const [gridReady, setGridReady] = react.useState(false);
  const [quickFilter, setQuickFilter] = react.useState("");
  const gridRef = react.useRef(null);
  const detailGridContainerRef = react.useRef(null);
  const localeText = react.useMemo(() => isFa ? chunkXQTJHNP5_cjs.getPersianLocaleText() : void 0, [isFa]);
  react.useEffect(() => {
    if (show) {
      setGridReady(false);
      setQuickFilter("");
      const timer = setTimeout(() => setGridReady(true), 50);
      return () => clearTimeout(timer);
    }
  }, [show]);
  react.useEffect(() => {
    if (gridReady && gridRef.current?.api) {
      const timer = setTimeout(() => {
        chunkXQTJHNP5_cjs.scheduleAutoFitGridColumns(gridRef.current?.api, { container: detailGridContainerRef.current, delayMs: 180, reason: "detail", measureContent: false, stretchToFill: true });
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [gridReady]);
  react.useEffect(() => {
    if (!gridReady) return;
    const onResize = () => chunkXQTJHNP5_cjs.scheduleAutoFitGridColumns(gridRef.current?.api, { container: detailGridContainerRef.current, delayMs: 180, reason: "detail", measureContent: false, stretchToFill: true });
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [gridReady]);
  const handleExportCsv = react.useCallback(() => {
    gridRef.current?.api?.exportDataAsCsv({ fileName: `detail-${Date.now()}.csv` });
  }, []);
  if (!show) return null;
  return /* @__PURE__ */ jsxRuntime.jsx(framerMotion.AnimatePresence, { children: /* @__PURE__ */ jsxRuntime.jsx(
    framerMotion.motion.div,
    {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0 },
      className: "fixed inset-0 z-[9999999] flex items-center justify-center bg-black/60 p-3",
      onClick: onClose,
      children: /* @__PURE__ */ jsxRuntime.jsxs(
        framerMotion.motion.div,
        {
          initial: { scale: 0.96, y: 18 },
          animate: { scale: 1, y: 0 },
          exit: { scale: 0.96, y: 18 },
          className: "ag-grid-table-detail-modal flex h-[82vh] max-h-[820px] w-[min(94vw,1280px)] flex-col overflow-hidden rounded-2xl border shadow-2xl",
          style: {
            backgroundColor: "var(--ag-grid-table-theme-surface, var(--card-bg))",
            color: "var(--ag-grid-table-theme-text, var(--foreground))",
            borderColor: "var(--ag-grid-table-theme-border, var(--card-border))",
            boxShadow: "0 28px 90px -42px var(--accent-glow)"
          },
          onClick: (e) => e.stopPropagation(),
          children: [
            /* @__PURE__ */ jsxRuntime.jsxs(
              "div",
              {
                className: "flex items-center justify-between gap-3 border-b p-4 shrink-0",
                style: {
                  borderBottomColor: "var(--ag-grid-table-theme-border, var(--card-border))",
                  background: "linear-gradient(135deg, var(--ag-grid-table-theme-surface, var(--card-bg)), var(--ag-grid-table-theme-muted-surface, var(--hover-bg)))"
                },
                children: [
                  /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "min-w-0 flex items-center gap-3", children: [
                    /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-lg", style: { background: "var(--accent-gradient, var(--accent))" }, children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Table2, { className: "h-5 w-5" }) }),
                    /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "min-w-0", children: [
                      /* @__PURE__ */ jsxRuntime.jsx("h3", { className: "truncate text-base font-black", style: { color: "var(--ag-grid-table-theme-text, var(--foreground))" }, children: title }),
                      data.length > 0 && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-0.5 text-xs", style: { color: "var(--text-secondary)" }, children: isFa ? `${chunkXQTJHNP5_cjs.toPersianDigits(data.length)} \u0631\u062F\u06CC\u0641 \u062C\u0632\u0626\u06CC\u0627\u062A` : `${data.length} detail rows` })
                    ] })
                  ] }),
                  /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-2 shrink-0", children: [
                    data.length > 0 && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                      /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "relative hidden sm:block", children: [
                        /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Search, { className: `absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 ${isFa ? "right-2" : "left-2"}` }),
                        /* @__PURE__ */ jsxRuntime.jsx(
                          "input",
                          {
                            type: "text",
                            value: quickFilter,
                            onChange: (e) => setQuickFilter(e.target.value),
                            placeholder: isFa ? "\u062C\u0633\u062A\u062C\u0648 \u062F\u0631 \u062C\u0632\u0626\u06CC\u0627\u062A..." : "Search details...",
                            className: `ag-grid-table-search-ring h-8 w-56 rounded-lg border text-xs outline-none focus:ring-2 focus:ring-[var(--accent)] ${isFa ? "pr-8 pl-3" : "pl-8 pr-3"}`,
                            style: { borderColor: "var(--ag-grid-table-theme-border, var(--card-border))", backgroundColor: "var(--ag-grid-table-theme-surface, var(--card-bg))", color: "var(--ag-grid-table-theme-text, var(--foreground))" }
                          }
                        )
                      ] }),
                      /* @__PURE__ */ jsxRuntime.jsx(
                        "button",
                        {
                          onClick: handleExportCsv,
                          className: "rounded-xl border px-3 py-2 text-xs font-bold transition-colors",
                          style: { borderColor: "var(--ag-grid-table-theme-border, var(--card-border))", color: "var(--ag-grid-table-theme-muted-text, var(--text-secondary))", backgroundColor: "var(--ag-grid-table-theme-surface, var(--card-bg))" },
                          title: isFa ? "\u062E\u0631\u0648\u062C\u06CC CSV \u0627\u0632 \u062C\u0632\u0626\u06CC\u0627\u062A" : "Export details as CSV",
                          children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Download, { className: "h-4 w-4 text-[var(--accent)]" })
                        }
                      )
                    ] }),
                    /* @__PURE__ */ jsxRuntime.jsxs("button", { onClick: onClose, className: "inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition-colors", style: { borderColor: "rgba(239,68,68,0.28)", color: "var(--danger)", backgroundColor: "rgba(239,68,68,0.08)" }, children: [
                      /* @__PURE__ */ jsxRuntime.jsx(lucideReact.X, { className: "w-4 h-4" }),
                      isFa ? "\u062E\u0631\u0648\u062C" : "Exit"
                    ] })
                  ] })
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex-1 overflow-hidden p-4 min-h-0", children: data.length === 0 ? /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-center text-slate-500 py-8", children: isFa ? "\u0647\u06CC\u0686 \u062F\u0627\u062F\u0647\u200C\u0627\u06CC \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" : "No data found" }) : gridReady ? /* @__PURE__ */ jsxRuntime.jsx(
              "div",
              {
                ref: detailGridContainerRef,
                className: "ag-theme-alpine-custom ag-grid-table-detail-grid-shell h-full w-full rounded-2xl border",
                style: { minHeight: "320px", height: "100%", borderColor: "var(--ag-grid-table-theme-border, var(--card-border))", backgroundColor: "var(--ag-grid-table-theme-surface, var(--card-bg))" },
                children: /* @__PURE__ */ jsxRuntime.jsx(
                  agGridReact.AgGridReact,
                  {
                    ref: gridRef,
                    rowData: data,
                    columnDefs: columns,
                    headerHeight: 48,
                    rowHeight: 46,
                    defaultColDef: {
                      sortable: true,
                      resizable: true,
                      filter: true,
                      floatingFilter: false,
                      minWidth: 150
                    },
                    pagination: true,
                    paginationPageSize: 25,
                    paginationPageSizeSelector: [25, 50, 100, 250],
                    enableRtl: isFa,
                    localeText,
                    animateRows: false,
                    rowSelection: "multiple",
                    enableRangeSelection: true,
                    sideBar: false,
                    quickFilterText: quickFilter,
                    onGridReady: (params) => {
                      chunkXQTJHNP5_cjs.scheduleAutoFitGridColumns(params.api, { container: detailGridContainerRef.current, delayMs: 220, reason: "detail", measureContent: false, stretchToFill: true });
                    },
                    onFirstDataRendered: (params) => chunkXQTJHNP5_cjs.scheduleAutoFitGridColumns(params.api, { container: detailGridContainerRef.current, delayMs: 260, reason: "detail", measureContent: false, stretchToFill: true }),
                    onGridSizeChanged: (params) => chunkXQTJHNP5_cjs.scheduleAutoFitGridColumns(params.api, { container: detailGridContainerRef.current, delayMs: 320, reason: "resize", measureContent: false, stretchToFill: true })
                  }
                )
              }
            ) : /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex items-center justify-center h-full", children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Loader2, { className: "w-8 h-8 text-[var(--accent)] animate-spin" }) }) })
          ]
        }
      )
    }
  ) });
}
function PivotView({
  data,
  columns,
  isFa,
  title,
  dataVersion,
  pivotComputeMode = "auto",
  pivotAsyncThresholdRows = 5e3,
  pivotAsyncThresholdCells = 25e3,
  pivotWorkerFactory,
  showPivotAsyncWarnings = true,
  onPivotAsyncWarnings,
  onPivotComputeStatusChange,
  pivotServerSideMode = "off",
  pivotServerSideAdapter,
  pivotServerSideThresholdRows = 1e5,
  pivotServerSideThresholdCells = 25e4,
  showPivotServerSideWarnings = true,
  onPivotServerSideWarnings,
  onClose
}) {
  const allColumnOptions = react.useMemo(
    () => columns.map((c) => ({ value: c.field, label: c.headerName })),
    [columns]
  );
  const numericCols = react.useMemo(
    () => columns.filter(
      (c) => c.fieldType === "number" || data.some((row) => typeof row?.[c.field] === "number")
    ),
    [columns, data]
  );
  const defaultRowField = allColumnOptions[0]?.value || "";
  const defaultColField = allColumnOptions[1]?.value || allColumnOptions[0]?.value || "";
  const [rowFields, setRowFields] = react.useState(defaultRowField ? [defaultRowField] : []);
  const [colFields, setColFields] = react.useState(defaultColField ? [defaultColField] : []);
  const [valueField, setValueField] = react.useState(numericCols[0]?.field || "");
  const [aggFn, setAggFn] = react.useState("sum");
  const [showRowTotals, setShowRowTotals] = react.useState(true);
  const [showColTotals, setShowColTotals] = react.useState(true);
  const [compactView, setCompactView] = react.useState(false);
  const [heatmap, setHeatmap] = react.useState(true);
  const [showDisplayOptionsPanel, setShowDisplayOptionsPanel] = react.useState(false);
  const [rowSearch, setRowSearch] = react.useState("");
  const [colSearch, setColSearch] = react.useState("");
  const [pivotPage, setPivotPage] = react.useState(1);
  const [pivotPageSize, setPivotPageSize] = react.useState(50);
  const [isPending, startTransition] = react.useTransition();
  const deferredRowSearch = react.useDeferredValue(rowSearch);
  const deferredColSearch = react.useDeferredValue(colSearch);
  const [detailData, setDetailData] = react.useState([]);
  const [showDetailGrid, setShowDetailGrid] = react.useState(false);
  const [detailCellInfo, setDetailCellInfo] = react.useState(null);
  const [notice, setNotice] = react.useState(null);
  const [rawResult, setRawResult] = react.useState(null);
  const [pivotComputeStatus, setPivotComputeStatus] = react.useState("idle");
  const [pivotComputeMeta, setPivotComputeMeta] = react.useState(null);
  const [pivotAsyncWarnings, setPivotAsyncWarnings] = react.useState([]);
  const [pivotServerSideWarnings, setPivotServerSideWarnings] = react.useState([]);
  const [showSettings, setShowSettings] = react.useState(true);
  const [isCopied, setIsCopied] = react.useState(false);
  const [readingMode, setReadingMode] = react.useState(false);
  const [selStart, setSelStart] = react.useState(null);
  const [selEnd, setSelEnd] = react.useState(null);
  const [isSelecting, setIsSelecting] = react.useState(false);
  const [presets, setPresets] = react.useState(() => {
    try {
      const saved = localStorage.getItem("pivotPresets");
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [presetName, setPresetName] = react.useState("");
  const [showPresetSave, setShowPresetSave] = react.useState(false);
  const [history, setHistory] = react.useState([]);
  const [historyIndex, setHistoryIndex] = react.useState(-1);
  const rowSearchRef = react.useRef(null);
  const colSearchRef = react.useRef(null);
  const pivotGridContainerRef = react.useRef(null);
  const pivotLocaleText = react.useMemo(() => isFa ? chunkXQTJHNP5_cjs.getPersianLocaleText() : void 0, [isFa]);
  const showNotice = react.useCallback((message) => {
    setNotice(message);
    window.setTimeout(() => setNotice(null), 2400);
  }, []);
  const config = react.useMemo(
    () => ({ rowFields, colFields, valueField, aggFn }),
    [rowFields, colFields, valueField, aggFn]
  );
  const detailColumnDefs = react.useMemo(
    () => columns.map((column) => ({
      field: column.field,
      headerName: column.headerName,
      minWidth: column.minWidth ?? 120,
      width: column.width,
      flex: column.flex,
      sortable: column.sortable !== false,
      resizable: column.resizable !== false,
      filter: column.filter === "jalaliDate" ? true : column.filter !== false,
      valueFormatter: column.valueFormatter
    })),
    [columns]
  );
  react.useEffect(() => {
    if (!config.rowFields.length || !config.colFields.length || !config.valueField) {
      setRawResult(null);
      setPivotComputeStatus("idle");
      setPivotAsyncWarnings([]);
      setPivotServerSideWarnings([]);
      return;
    }
    const estimatedServerSideCells = chunkXQTJHNP5_cjs.estimatePivotServerSideCells(data, config);
    const baseServerSideWarnings = chunkXQTJHNP5_cjs.validatePivotServerSideReadiness({
      mode: pivotServerSideMode,
      hasAdapter: Boolean(pivotServerSideAdapter),
      sourceRows: data.length,
      estimatedCells: estimatedServerSideCells,
      rowFields: config.rowFields,
      colFields: config.colFields,
      valueField: config.valueField,
      aggregation: config.aggFn,
      thresholdRows: pivotServerSideThresholdRows,
      thresholdCells: pivotServerSideThresholdCells
    });
    setPivotServerSideWarnings(baseServerSideWarnings);
    onPivotServerSideWarnings?.(baseServerSideWarnings);
    const cacheKey = chunkXQTJHNP5_cjs.getPivotCacheKey(data, config, showRowTotals, showColTotals, dataVersion);
    const cached = chunkXQTJHNP5_cjs.pivotCache.get(cacheKey);
    if (cached) {
      const cachedWarnings = chunkXQTJHNP5_cjs.validatePivotAsyncReadiness({
        rows: data.length,
        rowGroups: cached.metrics?.rowGroups,
        columnGroups: cached.metrics?.columnGroups,
        estimatedCells: cached.metrics?.cells,
        mode: pivotComputeMode,
        workerSupported: Boolean(pivotWorkerFactory) || chunkXQTJHNP5_cjs.isPivotWorkerSupported(),
        aggregation: config.aggFn
      });
      setRawResult(cached);
      setPivotAsyncWarnings(cachedWarnings);
      onPivotAsyncWarnings?.(cachedWarnings);
      setPivotComputeStatus("completed");
      setPivotComputeMeta({ strategy: "cache", rows: data.length, durationMs: 0 });
      return;
    }
    const abortController = typeof AbortController !== "undefined" ? new AbortController() : null;
    let active = true;
    setRawResult(null);
    setPivotComputeStatus("queued");
    setPivotComputeMeta({ rows: data.length });
    const runServerSidePivot = pivotServerSideAdapter && chunkXQTJHNP5_cjs.shouldUseServerSidePivot({
      mode: pivotServerSideMode,
      hasAdapter: true,
      sourceRows: data.length,
      estimatedCells: estimatedServerSideCells,
      thresholdRows: pivotServerSideThresholdRows,
      thresholdCells: pivotServerSideThresholdCells
    });
    if (runServerSidePivot) {
      setPivotComputeStatus("running");
      setPivotComputeMeta({
        strategy: "server-side Pivot",
        rows: data.length,
        estimatedCells: estimatedServerSideCells
      });
      const query = chunkXQTJHNP5_cjs.createPivotServerSideQuery(config, {
        showRowTotals,
        showColTotals,
        rowCountHint: data.length,
        estimatedCellCount: estimatedServerSideCells,
        dataVersion,
        locale: isFa ? "fa" : "en"
      });
      pivotServerSideAdapter(query, abortController?.signal).then((response) => {
        if (!active) return;
        const normalized = chunkXQTJHNP5_cjs.normalizePivotServerSideResponse(response);
        const resultWarnings = chunkXQTJHNP5_cjs.validatePivotServerSideResult(normalized.result);
        const allServerWarnings = [...baseServerSideWarnings, ...normalized.warnings ?? [], ...resultWarnings];
        setPivotServerSideWarnings(allServerWarnings);
        onPivotServerSideWarnings?.(allServerWarnings);
        if (resultWarnings.some((warning) => warning.severity === "error")) {
          setPivotComputeStatus("failed");
          setPivotComputeMeta({ strategy: "server-side Pivot", warning: "Invalid server-side Pivot response" });
          setRawResult(null);
          return;
        }
        normalized.result.rowFields = config.rowFields;
        normalized.result.colFields = config.colFields;
        if (chunkXQTJHNP5_cjs.pivotCache.size >= 15) chunkXQTJHNP5_cjs.pivotCache.delete(chunkXQTJHNP5_cjs.pivotCache.keys().next().value);
        chunkXQTJHNP5_cjs.pivotCache.set(cacheKey, normalized.result);
        setRawResult(normalized.result);
        setPivotComputeStatus("completed");
        setPivotComputeMeta({
          strategy: "server-side Pivot",
          rows: data.length,
          durationMs: normalized.durationMs ?? 0,
          source: normalized.source ?? "api"
        });
      }).catch((error) => {
        if (!active) return;
        const message = error instanceof Error ? error.message : String(error);
        const warnings = [
          ...baseServerSideWarnings,
          { code: "pivot-server-side-failed", severity: "error", message }
        ];
        setPivotServerSideWarnings(warnings);
        onPivotServerSideWarnings?.(warnings);
        setPivotComputeStatus("failed");
        setPivotComputeMeta({ strategy: "server-side Pivot", rows: data.length, warning: message });
        setRawResult(null);
      });
      return () => {
        active = false;
        abortController?.abort();
      };
    }
    chunkXQTJHNP5_cjs.computePivotResultAsync(data, config, showRowTotals, showColTotals, {
      keepDrillDownIndex: true,
      decimalPlaces: 2,
      mode: pivotComputeMode,
      asyncThresholdRows: pivotAsyncThresholdRows,
      asyncThresholdCells: pivotAsyncThresholdCells,
      workerFactory: pivotWorkerFactory,
      signal: abortController?.signal,
      onStatusChange: (status, meta) => {
        if (!active) return;
        setPivotComputeStatus(status);
        setPivotComputeMeta(meta ?? null);
        onPivotComputeStatusChange?.(status, meta);
      }
    }).then(({ result, warnings }) => {
      if (!active) return;
      const asyncReadinessWarnings = chunkXQTJHNP5_cjs.validatePivotAsyncReadiness({
        rows: data.length,
        rowGroups: result?.metrics?.rowGroups,
        columnGroups: result?.metrics?.columnGroups,
        estimatedCells: result?.metrics?.cells,
        mode: pivotComputeMode,
        workerSupported: Boolean(pivotWorkerFactory) || chunkXQTJHNP5_cjs.isPivotWorkerSupported(),
        aggregation: config.aggFn
      });
      const allWarnings = [...warnings, ...asyncReadinessWarnings];
      setPivotAsyncWarnings(allWarnings);
      onPivotAsyncWarnings?.(allWarnings);
      if (result) {
        result.rowFields = config.rowFields;
        result.colFields = config.colFields;
        if (chunkXQTJHNP5_cjs.pivotCache.size >= 15) chunkXQTJHNP5_cjs.pivotCache.delete(chunkXQTJHNP5_cjs.pivotCache.keys().next().value);
        chunkXQTJHNP5_cjs.pivotCache.set(cacheKey, result);
      }
      setRawResult(result);
    }).catch((error) => {
      if (!active) return;
      const message = error instanceof Error ? error.message : String(error);
      const warnings = [{ code: "pivot-worker-failed", severity: "error", message }];
      setPivotAsyncWarnings(warnings);
      onPivotAsyncWarnings?.(warnings);
      setPivotComputeStatus("failed");
      setPivotComputeMeta({ rows: data.length, warning: message });
      setRawResult(null);
    });
    return () => {
      active = false;
      abortController?.abort();
    };
  }, [
    config,
    data,
    dataVersion,
    onPivotAsyncWarnings,
    onPivotComputeStatusChange,
    pivotAsyncThresholdCells,
    pivotAsyncThresholdRows,
    pivotComputeMode,
    pivotWorkerFactory,
    pivotServerSideAdapter,
    pivotServerSideMode,
    pivotServerSideThresholdRows,
    pivotServerSideThresholdCells,
    onPivotServerSideWarnings,
    isFa,
    showColTotals,
    showRowTotals
  ]);
  const filteredResult = react.useMemo(() => {
    if (!rawResult) return null;
    if (!deferredRowSearch.trim() && !deferredColSearch.trim()) return rawResult;
    return chunkXQTJHNP5_cjs.applyOptimizedPivotSearch(rawResult, deferredRowSearch, deferredColSearch, showRowTotals, showColTotals, 2);
  }, [rawResult, deferredRowSearch, deferredColSearch, showRowTotals, showColTotals]);
  const paginatedResult = react.useMemo(() => {
    if (!filteredResult) return null;
    const start = (pivotPage - 1) * pivotPageSize;
    const end = start + pivotPageSize;
    return { ...filteredResult, rows: filteredResult.rows.slice(start, end) };
  }, [filteredResult, pivotPage, pivotPageSize]);
  const pivotGridRows = react.useMemo(() => {
    if (!paginatedResult) return [];
    const rows = paginatedResult.rows.map((row) => {
      const item = {
        __pivotRowLabel: row.row,
        __pivotRawKey: row.rawKey,
        __pivotRowTotal: row.total
      };
      row.cells.forEach((cell, index) => {
        item[`__pivotValue_${index}`] = cell;
      });
      return item;
    });
    if (showColTotals && paginatedResult.colTotals.length > 0) {
      const totalRow = {
        __pivotRowLabel: isFa ? "\u062C\u0645\u0639 \u06A9\u0644" : "Grand total",
        __pivotRawKey: null,
        __pivotRowTotal: showRowTotals ? paginatedResult.grandTotal : void 0,
        __pivotIsColumnTotal: true
      };
      paginatedResult.colTotals.forEach((cell, index) => {
        totalRow[`__pivotValue_${index}`] = cell;
      });
      rows.push(totalRow);
    }
    return rows;
  }, [isFa, paginatedResult, showColTotals, showRowTotals]);
  const heatmapBounds = react.useMemo(() => {
    if (!heatmap || !filteredResult) return { min: 0, max: 0 };
    let min = Infinity, max = -Infinity;
    for (const row of filteredResult.rows) {
      for (const cell of row.cells) {
        if (typeof cell === "number" && cell !== 0) {
          if (cell < min) min = cell;
          if (cell > max) max = cell;
        }
      }
    }
    return { min: min === Infinity ? 0 : min, max: max === -Infinity ? 0 : max };
  }, [heatmap, filteredResult]);
  const fLabel = react.useCallback(
    (field) => columns.find((c) => c.field === field)?.headerName || field,
    [columns]
  );
  const rowHeaderLabel = react.useMemo(() => rowFields.map(fLabel).join(" / "), [rowFields, fLabel]);
  const pivotGridColumnDefs = react.useMemo(() => {
    if (!paginatedResult) return [];
    const valueColumns = paginatedResult.colValues.map((columnLabel, index) => ({
      field: `__pivotValue_${index}`,
      headerName: String(columnLabel),
      minWidth: compactView ? 110 : 140,
      width: compactView ? 120 : 160,
      type: "numericColumn",
      sortable: true,
      resizable: true,
      filter: "agNumberColumnFilter",
      floatingFilter: false,
      valueFormatter: (params) => chunkXQTJHNP5_cjs.formatPivotCellValue(params.value, isFa),
      cellClass: "ag-grid-table-pivot-value-cell",
      cellStyle: (params) => ({
        cursor: "pointer",
        justifyContent: "center",
        fontWeight: 700,
        color: "var(--ag-foreground-color, var(--foreground))",
        backgroundColor: heatmap && params.value !== 0 && params.value != null && !readingMode ? chunkXQTJHNP5_cjs.getHeatmapColor(params.value, heatmapBounds.min, heatmapBounds.max) : "transparent"
      })
    }));
    return [
      {
        field: "__pivotRowLabel",
        headerName: rowHeaderLabel ? `${rowHeaderLabel} / ${colFields.map(fLabel).join(" / ")}` : isFa ? "\u0631\u062F\u06CC\u0641" : "Row",
        pinned: isFa ? "right" : "left",
        lockPinned: true,
        minWidth: compactView ? 180 : 240,
        width: compactView ? 220 : 280,
        sortable: true,
        resizable: true,
        filter: "agTextColumnFilter",
        floatingFilter: true,
        cellStyle: {
          fontWeight: 800,
          color: "var(--ag-foreground-color, var(--foreground))",
          backgroundColor: "var(--ag-background-color, var(--card-bg))",
          borderInlineEnd: "1px solid var(--ag-border-color, var(--card-border))"
        }
      },
      ...valueColumns,
      ...showRowTotals ? [{
        field: "__pivotRowTotal",
        headerName: isFa ? "\u2211 \u062C\u0645\u0639 \u0631\u062F\u06CC\u0641" : "\u2211 Row Total",
        minWidth: compactView ? 120 : 150,
        width: compactView ? 130 : 170,
        type: "numericColumn",
        sortable: true,
        resizable: true,
        filter: "agNumberColumnFilter",
        floatingFilter: false,
        valueFormatter: (params) => chunkXQTJHNP5_cjs.formatPivotCellValue(params.value, isFa),
        cellClass: "ag-grid-table-pivot-total-cell",
        cellStyle: {
          justifyContent: "center",
          fontWeight: 900,
          color: "var(--ag-grid-table-theme-accent, var(--accent))",
          backgroundColor: "var(--ag-selected-row-background-color, var(--accent-soft))",
          borderInlineStart: "1px solid var(--ag-border-color, rgba(var(--accent-rgb, 99, 102, 241), 0.28))"
        }
      }] : []
    ];
  }, [paginatedResult, compactView, isFa, heatmap, heatmapBounds.min, heatmapBounds.max, readingMode, rowHeaderLabel, colFields, fLabel, showRowTotals]);
  const pivotGridDefaultColDef = react.useMemo(() => ({
    sortable: true,
    resizable: true,
    filter: true,
    floatingFilter: false,
    minWidth: 140,
    menuTabs: ["filterMenuTab", "generalMenuTab", "columnsMenuTab"]
  }), []);
  react.useEffect(() => {
    setPivotPage(1);
  }, [deferredRowSearch, deferredColSearch, rowFields, colFields, valueField, aggFn]);
  react.useEffect(() => {
    setSelStart(null);
    setSelEnd(null);
  }, [pivotPage, pivotPageSize, deferredRowSearch, deferredColSearch, rowFields, colFields, valueField, aggFn]);
  const selectionBounds = react.useMemo(() => {
    if (!selStart || !selEnd) return null;
    return {
      r0: Math.min(selStart.r, selEnd.r),
      r1: Math.max(selStart.r, selEnd.r),
      c0: Math.min(selStart.c, selEnd.c),
      c1: Math.max(selStart.c, selEnd.c)
    };
  }, [selStart, selEnd]);
  const selectionMetrics = react.useMemo(() => {
    if (!selectionBounds || !paginatedResult) return null;
    const { r0, r1, c0, c1 } = selectionBounds;
    let totalCells2 = 0, numericCount = 0, sum = 0, min = Infinity, max = -Infinity;
    for (let r = r0; r <= r1; r++) {
      const row = paginatedResult.rows[r];
      if (!row) continue;
      for (let c = c0; c <= c1; c++) {
        const cell = row.cells[c];
        if (cell === void 0) continue;
        totalCells2++;
        if (typeof cell === "number" && !isNaN(cell)) {
          numericCount++;
          sum += cell;
          if (cell < min) min = cell;
          if (cell > max) max = cell;
        }
      }
    }
    if (totalCells2 === 0) return null;
    const hasNumeric = numericCount > 0;
    return {
      totalCells: totalCells2,
      numericCount,
      sum: hasNumeric ? sum : null,
      avg: hasNumeric ? sum / numericCount : null,
      min: hasNumeric ? min : null,
      max: hasNumeric ? max : null
    };
  }, [selectionBounds, paginatedResult]);
  const advancedStats = react.useMemo(() => {
    if (!filteredResult) return null;
    const allValues = [];
    for (const row of filteredResult.rows) {
      for (const cell of row.cells) {
        if (typeof cell === "number" && !isNaN(cell)) allValues.push(cell);
      }
    }
    if (allValues.length === 0) return null;
    const sum = allValues.reduce((a, b) => a + b, 0);
    const avg = sum / allValues.length;
    const sorted = [...allValues].sort((a, b) => a - b);
    const median = sorted.length % 2 === 0 ? (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2 : sorted[Math.floor(sorted.length / 2)];
    const min = sorted[0];
    const max = sorted[sorted.length - 1];
    const variance = allValues.reduce((a, b) => a + (b - avg) ** 2, 0) / allValues.length;
    const stdDev = Math.sqrt(variance);
    return { sum, avg, median, min, max, variance, stdDev, count: allValues.length };
  }, [filteredResult]);
  react.useCallback(() => {
    if (!presetName.trim()) {
      showNotice(isFa ? "\u0644\u0637\u0641\u0627\u064B \u0646\u0627\u0645\u06CC \u0628\u0631\u0627\u06CC \u0630\u062E\u06CC\u0631\u0647 \u0648\u0627\u0631\u062F \u06A9\u0646\u06CC\u062F" : "Please enter a name to save");
      return;
    }
    const preset = {
      rowFields,
      colFields,
      valueField,
      aggFn,
      showRowTotals,
      showColTotals,
      compactView,
      heatmap
    };
    const newPresets = { ...presets, [presetName]: preset };
    setPresets(newPresets);
    localStorage.setItem("pivotPresets", JSON.stringify(newPresets));
    setPresetName("");
    setShowPresetSave(false);
    showNotice(isFa ? `\u2705 \u062A\u0646\u0638\u06CC\u0645\u0627\u062A \u0628\u0627 \u0646\u0627\u0645 "${presetName}" \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F` : `\u2705 Preset "${presetName}" saved`);
  }, [presetName, presets, rowFields, colFields, valueField, aggFn, showRowTotals, showColTotals, compactView, heatmap, isFa, showNotice]);
  const loadPreset = react.useCallback(
    (name) => {
      const preset = presets[name];
      if (!preset) return;
      setRowFields(preset.rowFields || []);
      setColFields(preset.colFields || []);
      setValueField(preset.valueField || "");
      setAggFn(preset.aggFn || "sum");
      setShowRowTotals(preset.showRowTotals !== void 0 ? preset.showRowTotals : true);
      setShowColTotals(preset.showColTotals !== void 0 ? preset.showColTotals : true);
      setCompactView(preset.compactView || false);
      setHeatmap(preset.heatmap !== void 0 ? preset.heatmap : true);
      showNotice(isFa ? `\u2705 \u062A\u0646\u0638\u06CC\u0645\u0627\u062A "${name}" \u0628\u0627\u0631\u06AF\u0630\u0627\u0631\u06CC \u0634\u062F` : `\u2705 Preset "${name}" loaded`);
    },
    [presets, isFa, showNotice]
  );
  react.useCallback(
    (name) => {
      const newPresets = { ...presets };
      delete newPresets[name];
      setPresets(newPresets);
      localStorage.setItem("pivotPresets", JSON.stringify(newPresets));
      showNotice(isFa ? `\u{1F5D1}\uFE0F "${name}" \u062D\u0630\u0641 \u0634\u062F` : `\u{1F5D1}\uFE0F "${name}" deleted`);
    },
    [presets, isFa, showNotice]
  );
  const pushHistory = react.useCallback(() => {
    const state = { rowFields, colFields, valueField, aggFn, showRowTotals, showColTotals, compactView, heatmap };
    setHistory((prev) => {
      const newHistory = prev.slice(0, historyIndex + 1);
      newHistory.push(state);
      if (newHistory.length > 50) newHistory.shift();
      return newHistory;
    });
    setHistoryIndex((prev) => Math.min(prev + 1, 49));
  }, [rowFields, colFields, valueField, aggFn, showRowTotals, showColTotals, compactView, heatmap, historyIndex]);
  react.useCallback(() => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      const state = history[newIndex];
      if (state) {
        setRowFields(state.rowFields || []);
        setColFields(state.colFields || []);
        setValueField(state.valueField || "");
        setAggFn(state.aggFn || "sum");
        setShowRowTotals(state.showRowTotals !== void 0 ? state.showRowTotals : true);
        setShowColTotals(state.showColTotals !== void 0 ? state.showColTotals : true);
        setCompactView(state.compactView || false);
        setHeatmap(state.heatmap !== void 0 ? state.heatmap : true);
        setHistoryIndex(newIndex);
        showNotice(isFa ? "\u21A9\uFE0F \u0628\u0627\u0632\u06AF\u0634\u062A \u0628\u0647 \u0639\u0642\u0628" : "\u21A9\uFE0F Undo");
      }
    }
  }, [history, historyIndex, isFa, showNotice]);
  react.useCallback(() => {
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      const state = history[newIndex];
      if (state) {
        setRowFields(state.rowFields || []);
        setColFields(state.colFields || []);
        setValueField(state.valueField || "");
        setAggFn(state.aggFn || "sum");
        setShowRowTotals(state.showRowTotals !== void 0 ? state.showRowTotals : true);
        setShowColTotals(state.showColTotals !== void 0 ? state.showColTotals : true);
        setCompactView(state.compactView || false);
        setHeatmap(state.heatmap !== void 0 ? state.heatmap : true);
        setHistoryIndex(newIndex);
        showNotice(isFa ? "\u21AA\uFE0F \u0628\u0627\u0632\u06AF\u0634\u062A \u0628\u0647 \u062C\u0644\u0648" : "\u21AA\uFE0F Redo");
      }
    }
  }, [history, historyIndex, isFa, showNotice]);
  const handleCellClick = react.useCallback(
    (rowRawKey, rawColKey, colLabel) => {
      const rows = chunkXQTJHNP5_cjs.findPivotDrillDownRows(data, rawResult, rowRawKey, rawColKey);
      const rowLabel = rawResult?.rowKeyParts?.[rowRawKey]?.join(" \u2192 ") || rowRawKey;
      setDetailData(rows);
      setDetailCellInfo({ rowKey: rowLabel, colKey: colLabel });
      setShowDetailGrid(true);
    },
    [data, rawResult]
  );
  const handlePivotGridCellClick = react.useCallback((params) => {
    const field = params?.colDef?.field;
    if (params?.data?.__pivotIsColumnTotal || !field?.startsWith("__pivotValue_") || !paginatedResult) return;
    const index = Number(field.replace("__pivotValue_", ""));
    if (!Number.isFinite(index)) return;
    const rawColKey = paginatedResult.rawColValues[index];
    const colLabel = paginatedResult.colValues[index];
    if (rawColKey == null || params?.data?.__pivotRawKey == null) return;
    handleCellClick(String(params.data.__pivotRawKey), rawColKey, colLabel);
  }, [paginatedResult, handleCellClick]);
  react.useCallback((r, c) => {
    setIsSelecting(true);
    setSelStart({ r, c });
    setSelEnd({ r, c });
  }, []);
  react.useCallback(
    (r, c) => {
      if (!isSelecting) return;
      setSelEnd((prev) => prev && prev.r === r && prev.c === c ? prev : { r, c });
    },
    [isSelecting]
  );
  react.useCallback(
    (r, c, rowRawKey, rawColKey, colLabel) => {
      setIsSelecting(false);
      if (selStart && selStart.r === r && selStart.c === c) {
        handleCellClick(rowRawKey, rawColKey, colLabel);
      }
    },
    [selStart, handleCellClick]
  );
  const clearSelection = react.useCallback(() => {
    setSelStart(null);
    setSelEnd(null);
  }, []);
  react.useEffect(() => {
    if (!isSelecting) return;
    const stopSelecting = () => setIsSelecting(false);
    window.addEventListener("mouseup", stopSelecting);
    return () => window.removeEventListener("mouseup", stopSelecting);
  }, [isSelecting]);
  const resetToDefaults = react.useCallback(() => {
    pushHistory();
    setRowFields(defaultRowField ? [defaultRowField] : []);
    setColFields(defaultColField ? [defaultColField] : []);
    setValueField(numericCols[0]?.field || "");
    setAggFn("sum");
    setShowRowTotals(true);
    setShowColTotals(true);
    setCompactView(false);
    setHeatmap(true);
    setRowSearch("");
    setColSearch("");
    setPivotPage(1);
    showNotice(isFa ? "\u2705 \u062A\u0646\u0638\u06CC\u0645\u0627\u062A \u0628\u0627\u0632\u0646\u0634\u0627\u0646\u06CC \u0634\u062F" : "\u2705 Settings reset");
  }, [defaultRowField, defaultColField, numericCols, isFa, showNotice, pushHistory]);
  const handleCopyToClipboard = react.useCallback(async () => {
    if (!filteredResult) return;
    const { headers, rows } = chunkXQTJHNP5_cjs.createPivotMatrixRows(
      filteredResult,
      rowHeaderLabel,
      showRowTotals,
      showColTotals,
      isFa ? "\u062C\u0645\u0639 \u0631\u062F\u06CC\u0641" : "Row Total",
      isFa ? "\u062C\u0645\u0639 \u0633\u062A\u0648\u0646" : "Col Total"
    );
    try {
      await navigator.clipboard.writeText([headers, ...rows].map((r) => r.join("	")).join("\n"));
      setIsCopied(true);
      showNotice(isFa ? "\u2705 \u062C\u062F\u0648\u0644 \u06A9\u067E\u06CC \u0634\u062F" : "\u2705 Table copied to clipboard");
      setTimeout(() => setIsCopied(false), 2e3);
    } catch {
    }
  }, [filteredResult, rowHeaderLabel, showRowTotals, showColTotals, isFa, showNotice]);
  const escapePivotPrintHtml = react.useCallback((value) => String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\"/g, "&quot;").replace(/'/g, "&#39;"), []);
  const handlePrint = react.useCallback(() => {
    if (!filteredResult) {
      showNotice(isFa ? "\u0628\u0631\u0627\u06CC \u0686\u0627\u067E\u060C \u0627\u0628\u062A\u062F\u0627 \u062E\u0631\u0648\u062C\u06CC Pivot \u0631\u0627 \u0628\u0633\u0627\u0632\u06CC\u062F." : "Create a Pivot result before printing.");
      return;
    }
    const { headers, rows } = chunkXQTJHNP5_cjs.createPivotMatrixRows(
      filteredResult,
      rowHeaderLabel,
      showRowTotals,
      showColTotals,
      isFa ? "\u062C\u0645\u0639 \u0631\u062F\u06CC\u0641" : "Row Total",
      isFa ? "\u062C\u0645\u0639 \u0633\u062A\u0648\u0646" : "Col Total"
    );
    const reportTitle = title || (isFa ? "\u06AF\u0632\u0627\u0631\u0634 Pivot \u0633\u0641\u0627\u0631\u0634\u06CC" : "Custom Pivot Report");
    const generatedAt = (/* @__PURE__ */ new Date()).toLocaleString(isFa ? "fa-IR" : "en-US");
    const direction = isFa ? "rtl" : "ltr";
    const tableHtml = `
      <table>
        <thead><tr>${headers.map((header) => `<th>${escapePivotPrintHtml(header)}</th>`).join("")}</tr></thead>
        <tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${escapePivotPrintHtml(cell)}</td>`).join("")}</tr>`).join("")}</tbody>
      </table>`;
    const html = `<!doctype html>
      <html lang="${isFa ? "fa" : "en"}" dir="${direction}">
      <head>
        <meta charset="utf-8" />
        <title>${escapePivotPrintHtml(reportTitle)}</title>
        <style>
          @page { size: A4 landscape; margin: 14mm; }
          @font-face { font-family: 'Vazir Light UI'; src: local('Vazir Light UI'), local('Vazir'), local('Vazirmatn Regular'), url('https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/fonts/webfonts/Vazirmatn-Regular.woff2') format('woff2'); font-weight: 400; font-style: normal; font-display: swap; }
          @font-face { font-family: 'Vazir Light UI'; src: local('Vazir Bold'), local('Vazirmatn Bold'), url('https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/fonts/webfonts/Vazirmatn-Bold.woff2') format('woff2'); font-weight: 700; font-style: normal; font-display: swap; }
          * { box-sizing: border-box; }
          body { margin: 0; font-family: 'Vazir Light UI', 'Vazir', 'Vazirmatn', Tahoma, Arial, sans-serif; color: #111827; background: #fff; }
          .report-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin-bottom: 18px; padding-bottom: 12px; border-bottom: 2px solid #e5e7eb; }
          h1 { margin: 0 0 8px; font-size: 22px; font-weight: 700; }
          .meta { font-size: 12px; color: #4b5563; line-height: 1.8; }
          table { width: 100%; border-collapse: collapse; table-layout: auto; font-size: 14px; }
          th, td { border: 1px solid #d1d5db; padding: 8px 10px; text-align: ${isFa ? "right" : "left"}; vertical-align: middle; white-space: nowrap; }
          th { background: #f3f4f6; color: #111827; font-weight: 700; }
          tbody tr:nth-child(even) td { background: #f9fafb; }
        </style>
      </head>
      <body>
        <section class="report-header">
          <div>
            <h1>${escapePivotPrintHtml(reportTitle)}</h1>
            <div class="meta">${isFa ? "\u06AF\u0632\u0627\u0631\u0634 \u062E\u0631\u0648\u062C\u06CC \u062C\u062F\u0648\u0644 Pivot" : "Pivot table output report"}</div>
          </div>
          <div class="meta">${isFa ? "\u062A\u0627\u0631\u06CC\u062E \u0648 \u0632\u0645\u0627\u0646 \u062A\u0648\u0644\u06CC\u062F:" : "Generated at:"}<br />${escapePivotPrintHtml(generatedAt)}</div>
        </section>
        ${tableHtml}
      </body></html>`;
    const iframe = document.createElement("iframe");
    iframe.setAttribute("title", reportTitle);
    iframe.style.position = "fixed";
    iframe.style.insetInlineEnd = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.style.opacity = "0";
    document.body.appendChild(iframe);
    const frameWindow = iframe.contentWindow;
    const frameDocument = iframe.contentDocument || frameWindow?.document;
    if (!frameWindow || !frameDocument) {
      iframe.remove();
      showNotice(isFa ? "\u0622\u0645\u0627\u062F\u0647\u200C\u0633\u0627\u0632\u06CC \u0686\u0627\u067E \u0646\u0627\u0645\u0648\u0641\u0642 \u0628\u0648\u062F." : "Failed to prepare print output.");
      return;
    }
    frameDocument.open();
    frameDocument.write(html);
    frameDocument.close();
    const cleanup = () => window.setTimeout(() => iframe.remove(), 700);
    window.setTimeout(() => {
      if (!document.body.contains(iframe)) return;
      try {
        frameWindow.focus();
        frameWindow.print();
      } finally {
        cleanup();
      }
    }, 250);
  }, [escapePivotPrintHtml, filteredResult, isFa, rowHeaderLabel, showColTotals, showNotice, showRowTotals, title]);
  react.useEffect(() => {
    const onKey = (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        if (e.key === "Escape" && !showDetailGrid) onClose();
        return;
      }
      if (e.ctrlKey || e.metaKey) {
        switch (e.key.toLowerCase()) {
          case "c":
            e.preventDefault();
            handleCopyToClipboard();
            break;
          case "e":
            e.preventDefault();
            if (filteredResult) chunkXQTJHNP5_cjs.exportPivotResultAsExcelXml(filteredResult, rowHeaderLabel, showRowTotals, showColTotals, isFa, title || "pivot");
            break;
          case "r":
            e.preventDefault();
            resetToDefaults();
            break;
          case "f":
            e.preventDefault();
            rowSearchRef.current?.focus();
            break;
          case "s":
            break;
          case "o":
            e.preventDefault();
            const presetNames = Object.keys(presets);
            if (presetNames.length > 0) loadPreset(presetNames[presetNames.length - 1]);
            break;
        }
        if (e.key === "Shift" && e.key.toLowerCase() === "f") {
          e.preventDefault();
          colSearchRef.current?.focus();
        }
        if (e.key === "Shift" && e.key.toLowerCase() === "c") {
          e.preventDefault();
          if (filteredResult) chunkXQTJHNP5_cjs.exportPivotResultAsCsv(filteredResult, rowHeaderLabel, showRowTotals, showColTotals, isFa, title || "pivot");
        }
        if (e.key === "Shift" && e.key.toLowerCase() === "j") {
          e.preventDefault();
          if (filteredResult) chunkXQTJHNP5_cjs.exportPivotResultAsJson(filteredResult, rowHeaderLabel, showRowTotals, showColTotals, isFa, title || "pivot");
        }
      }
      if (e.key === "Escape") {
        if (selStart) clearSelection();
        else if (showDetailGrid) setShowDetailGrid(false);
        else if (showPresetSave) setShowPresetSave(false);
        else onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    onClose,
    showDetailGrid,
    showPresetSave,
    filteredResult,
    rowHeaderLabel,
    showRowTotals,
    showColTotals,
    isFa,
    title,
    handleCopyToClipboard,
    resetToDefaults,
    loadPreset,
    presets,
    selStart,
    clearSelection
  ]);
  react.useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);
  react.useEffect(() => {
    if (history.length === 0) pushHistory();
  }, []);
  const sensors = core.useSensors(
    core.useSensor(core.PointerSensor),
    core.useSensor(core.KeyboardSensor, { coordinateGetter: sortable.sortableKeyboardCoordinates })
  );
  const handleRowDragEnd = (event) => {
    const { active, over } = event;
    if (active.id !== over?.id) {
      const oldIndex = rowFields.indexOf(active.id);
      const newIndex = rowFields.indexOf(over?.id);
      if (oldIndex !== -1 && newIndex !== -1) {
        pushHistory();
        setRowFields(sortable.arrayMove(rowFields, oldIndex, newIndex));
      }
    }
  };
  const handleColDragEnd = (event) => {
    const { active, over } = event;
    if (active.id !== over?.id) {
      const oldIndex = colFields.indexOf(active.id);
      const newIndex = colFields.indexOf(over?.id);
      if (oldIndex !== -1 && newIndex !== -1) {
        pushHistory();
        setColFields(sortable.arrayMove(colFields, oldIndex, newIndex));
      }
    }
  };
  const hasConfig = rowFields.length > 0 && colFields.length > 0 && valueField;
  const totalCells = filteredResult ? filteredResult.rows.length * filteredResult.colValues.length : 0;
  const valueFieldLabel = valueField ? fLabel(valueField) : isFa ? "\u0627\u0646\u062A\u062E\u0627\u0628 \u0646\u0634\u062F\u0647" : "Not selected";
  const rowFieldsLabel = rowFields.length > 0 ? rowFields.map(fLabel).join("\u060C ") : isFa ? "\u0627\u0646\u062A\u062E\u0627\u0628 \u0646\u0634\u062F\u0647" : "Not selected";
  const colFieldsLabel = colFields.length > 0 ? colFields.map(fLabel).join("\u060C ") : isFa ? "\u0627\u0646\u062A\u062E\u0627\u0628 \u0646\u0634\u062F\u0647" : "Not selected";
  const aggLabel = react.useMemo(() => {
    const labels = isFa ? { sum: "\u062C\u0645\u0639", count: "\u062A\u0639\u062F\u0627\u062F", avg: "\u0645\u06CC\u0627\u0646\u06AF\u06CC\u0646", min: "\u06A9\u0645\u06CC\u0646\u0647", max: "\u0628\u06CC\u0634\u06CC\u0646\u0647", variance: "\u0648\u0627\u0631\u06CC\u0627\u0646\u0633", stdDev: "\u0627\u0646\u062D\u0631\u0627\u0641 \u0645\u0639\u06CC\u0627\u0631", median: "\u0645\u06CC\u0627\u0646\u0647", distinct: "\u062A\u0639\u062F\u0627\u062F \u06CC\u06A9\u062A\u0627" } : { sum: "Sum", count: "Count", avg: "Average", min: "Minimum", max: "Maximum", variance: "Variance", stdDev: "Standard deviation", median: "Median", distinct: "Distinct count" };
    return labels[aggFn] || aggFn;
  }, [aggFn, isFa]);
  const selectedNumericColumn = react.useMemo(
    () => numericCols.some((column) => String(column.field) === valueField),
    [numericCols, valueField]
  );
  const pivotConfigIssues = react.useMemo(() => {
    const issues = [];
    if (rowFields.length === 0) issues.push(isFa ? "\u062D\u062F\u0627\u0642\u0644 \u06CC\u06A9 \u0641\u06CC\u0644\u062F \u0628\u0631\u0627\u06CC \u0631\u062F\u06CC\u0641 \u0627\u0646\u062A\u062E\u0627\u0628 \u06A9\u0646\u06CC\u062F." : "Select at least one row field.");
    if (colFields.length === 0) issues.push(isFa ? "\u062D\u062F\u0627\u0642\u0644 \u06CC\u06A9 \u0641\u06CC\u0644\u062F \u0628\u0631\u0627\u06CC \u0633\u062A\u0648\u0646 \u0627\u0646\u062A\u062E\u0627\u0628 \u06A9\u0646\u06CC\u062F." : "Select at least one column field.");
    if (!valueField) issues.push(isFa ? "\u0641\u06CC\u0644\u062F \u0645\u0642\u062F\u0627\u0631 \u0639\u062F\u062F\u06CC \u0627\u0646\u062A\u062E\u0627\u0628 \u0646\u0634\u062F\u0647 \u0627\u0633\u062A." : "No numeric value field is selected.");
    if (valueField && !selectedNumericColumn && aggFn !== "count" && aggFn !== "distinct") {
      issues.push(isFa ? "\u0628\u0631\u0627\u06CC \u0627\u06CC\u0646 \u062A\u0627\u0628\u0639 \u062A\u062C\u0645\u06CC\u0639\u060C \u0641\u06CC\u0644\u062F \u0645\u0642\u062F\u0627\u0631 \u0628\u0627\u06CC\u062F \u0639\u062F\u062F\u06CC \u0628\u0627\u0634\u062F." : "This aggregation requires a numeric value field.");
    }
    return issues;
  }, [rowFields.length, colFields.length, valueField, selectedNumericColumn, aggFn, isFa]);
  const pivotWarnings = react.useMemo(
    () => [
      ...chunkXQTJHNP5_cjs.validatePivotAnalyticsReadiness(filteredResult?.metrics, aggFn, data.length),
      ...showPivotAsyncWarnings ? pivotAsyncWarnings : [],
      ...showPivotServerSideWarnings ? pivotServerSideWarnings : []
    ],
    [filteredResult?.metrics, aggFn, data.length, pivotAsyncWarnings, pivotServerSideWarnings, showPivotAsyncWarnings, showPivotServerSideWarnings]
  );
  return /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
    /* @__PURE__ */ jsxRuntime.jsx(
      framerMotion.motion.div,
      {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
        role: "dialog",
        "aria-modal": "true",
        "aria-label": isFa ? "Pivot \u0633\u0641\u0627\u0631\u0634\u06CC" : "Custom Pivot",
        className: "fixed inset-0 z-[999999] flex items-center justify-center bg-black/55 print:bg-white print:p-0",
        onClick: (e) => {
          if (e.target === e.currentTarget) onClose();
        },
        children: /* @__PURE__ */ jsxRuntime.jsxs(
          framerMotion.motion.div,
          {
            initial: { scale: 0.98, y: 12 },
            animate: { scale: 1, x: 0, y: 0 },
            exit: { scale: 0.98, y: 12 },
            transition: { duration: 0.22, ease: "easeOut" },
            className: `ag-grid-table-pivot-workspace ag-grid-table-pivot-redesign flex h-full w-full flex-col overflow-hidden rounded-none shadow-2xl ${readingMode ? "print:shadow-none" : ""}`,
            style: {
              backgroundColor: "var(--card-bg)",
              color: "var(--foreground)",
              borderColor: "var(--card-border)"
            },
            onClick: (e) => e.stopPropagation(),
            children: [
              /* @__PURE__ */ jsxRuntime.jsxs(
                "div",
                {
                  className: "pivot-chrome-compact ag-grid-table-pivot-header flex items-center justify-between gap-4 border-b px-6 py-4 shrink-0 print:hidden",
                  style: {
                    borderBottomColor: "var(--card-border)",
                    background: "linear-gradient(135deg, var(--card-bg), var(--hover-bg))"
                  },
                  children: [
                    /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-4", children: [
                      /* @__PURE__ */ jsxRuntime.jsx("div", { className: "w-9 h-9 rounded-xl flex items-center justify-center shadow-lg", style: { background: "var(--accent-gradient, var(--accent))", boxShadow: "0 12px 28px -16px var(--accent-glow)" }, children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Table2, { className: "w-5 h-5", style: { color: "var(--accent-foreground, #ffffff)" } }) }),
                      /* @__PURE__ */ jsxRuntime.jsxs("div", { children: [
                        /* @__PURE__ */ jsxRuntime.jsxs("h2", { className: "pivot-title text-lg font-bold flex items-center gap-2", style: { color: "var(--foreground)" }, children: [
                          isFa ? "Pivot \u0633\u0641\u0627\u0631\u0634\u06CC" : "Custom Pivot",
                          !!title && /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "text-sm font-normal", style: { color: "var(--text-secondary)" }, children: [
                            "\u2014 ",
                            title
                          ] })
                        ] }),
                        /* @__PURE__ */ jsxRuntime.jsx("div", { className: "pivot-subtitle flex items-center gap-3 text-xs", style: { color: "var(--text-secondary)" }, children: filteredResult != null && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                          /* @__PURE__ */ jsxRuntime.jsxs("span", { children: [
                            "\u{1F4CA} ",
                            isFa ? chunkXQTJHNP5_cjs.toPersianDigits(filteredResult.rows.length) : filteredResult.rows.length,
                            " \xD7",
                            " ",
                            isFa ? chunkXQTJHNP5_cjs.toPersianDigits(filteredResult.colValues.length) : filteredResult.colValues.length,
                            " ",
                            isFa ? "\u0633\u0644\u0648\u0644" : "cells"
                          ] }),
                          pivotComputeStatus !== "idle" && /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "flex items-center gap-1", children: [
                            /* @__PURE__ */ jsxRuntime.jsx("span", { className: `w-2 h-2 rounded-full ${pivotComputeStatus === "completed" ? "bg-green-500" : pivotComputeStatus === "running" ? "bg-yellow-500 animate-pulse" : pivotComputeStatus === "failed" ? "bg-red-500" : "bg-slate-400"}` }),
                            pivotComputeStatus
                          ] })
                        ] }) })
                      ] })
                    ] }),
                    /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-1", children: [
                      /* @__PURE__ */ jsxRuntime.jsx(
                        "button",
                        {
                          onClick: () => setShowSettings(!showSettings),
                          className: "ag-grid-table-pivot-action p-2 rounded-lg transition-colors",
                          style: {
                            color: showSettings ? "var(--accent)" : "var(--text-secondary)",
                            backgroundColor: showSettings ? "var(--accent-soft)" : "transparent"
                          },
                          title: isFa ? "\u062A\u0646\u0638\u06CC\u0645\u0627\u062A" : "Settings",
                          children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Settings, { className: "w-4 h-4" })
                        }
                      ),
                      /* @__PURE__ */ jsxRuntime.jsx(
                        "button",
                        {
                          onClick: onClose,
                          className: "ag-grid-table-pivot-action p-2 rounded-lg transition-colors group",
                          style: { color: "var(--text-secondary)" },
                          onMouseEnter: (e) => {
                            e.currentTarget.style.backgroundColor = "rgba(239,68,68,0.1)";
                            e.currentTarget.style.color = "var(--danger)";
                          },
                          onMouseLeave: (e) => {
                            e.currentTarget.style.backgroundColor = "transparent";
                            e.currentTarget.style.color = "var(--text-secondary)";
                          },
                          children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.X, { className: "w-5 h-5 transition-colors" })
                        }
                      )
                    ] })
                  ]
                }
              ),
              /* @__PURE__ */ jsxRuntime.jsx(framerMotion.AnimatePresence, { children: false }),
              /* @__PURE__ */ jsxRuntime.jsx(framerMotion.AnimatePresence, { children: showSettings && !readingMode && /* @__PURE__ */ jsxRuntime.jsx(
                framerMotion.motion.div,
                {
                  initial: { height: 0, opacity: 0 },
                  animate: { height: "auto", opacity: 1 },
                  exit: { height: 0, opacity: 0 },
                  transition: { duration: 0.2 },
                  className: "overflow-hidden border-b",
                  style: { borderBottomColor: "var(--card-border)", background: "linear-gradient(135deg, var(--hover-bg), var(--card-bg))" },
                  children: /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "ag-grid-table-pivot-builder px-5 py-3 space-y-3", children: [
                    /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "ag-grid-table-pivot-intro hidden rounded-2xl border p-5", style: { borderColor: "var(--card-border)", backgroundColor: "var(--hover-bg)" }, children: [
                      /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-start justify-between gap-3", children: [
                        /* @__PURE__ */ jsxRuntime.jsxs("div", { children: [
                          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-2", children: [
                            /* @__PURE__ */ jsxRuntime.jsx(lucideReact.LayoutDashboard, { className: "h-4 w-4", style: { color: "var(--accent)" } }),
                            /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-base font-bold", style: { color: "var(--foreground)" }, children: isFa ? "\u0645\u0633\u06CC\u0631 \u0633\u0627\u062E\u062A Pivot" : "Pivot build flow" })
                          ] }),
                          /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-1 text-xs leading-6", style: { color: "var(--text-secondary)" }, children: isFa ? "\u06F1) \u0631\u062F\u06CC\u0641\u200C\u0647\u0627 \u0631\u0627 \u0628\u0631\u0627\u06CC \u06AF\u0631\u0648\u0647\u200C\u0628\u0646\u062F\u06CC \u0627\u0646\u062A\u062E\u0627\u0628 \u06A9\u0646\u06CC\u062F\u060C \u06F2) \u0633\u062A\u0648\u0646\u200C\u0647\u0627 \u0631\u0627 \u0628\u0631\u0627\u06CC \u0633\u0627\u062E\u062A \u0645\u0627\u062A\u0631\u06CC\u0633 \u0627\u0646\u062A\u062E\u0627\u0628 \u06A9\u0646\u06CC\u062F\u060C \u06F3) \u0645\u0642\u062F\u0627\u0631 \u0639\u062F\u062F\u06CC \u0648 \u062A\u0627\u0628\u0639 \u062A\u062C\u0645\u06CC\u0639 \u0631\u0627 \u0645\u0634\u062E\u0635 \u06A9\u0646\u06CC\u062F\u060C \u0633\u067E\u0633 \u067E\u06CC\u0634\u200C\u0646\u0645\u0627\u06CC\u0634 \u067E\u0627\u06CC\u06CC\u0646 \u0631\u0627 \u0628\u0631\u0631\u0633\u06CC \u06A9\u0646\u06CC\u062F." : "1) Choose row groups, 2) choose matrix columns, 3) choose a numeric value and aggregation, then review the live preview below." })
                        ] }),
                        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "grid min-w-[260px] grid-cols-1 gap-1 text-xs sm:grid-cols-2", style: { color: "var(--text-secondary)" }, children: [
                          /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "rounded-lg px-2 py-1", style: { backgroundColor: "var(--hover-bg)" }, children: [
                            isFa ? "\u0631\u062F\u06CC\u0641:" : "Rows:",
                            " ",
                            /* @__PURE__ */ jsxRuntime.jsx("b", { style: { color: "var(--foreground)" }, children: rowFieldsLabel })
                          ] }),
                          /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "rounded-lg px-2 py-1", style: { backgroundColor: "var(--hover-bg)" }, children: [
                            isFa ? "\u0633\u062A\u0648\u0646:" : "Columns:",
                            " ",
                            /* @__PURE__ */ jsxRuntime.jsx("b", { style: { color: "var(--foreground)" }, children: colFieldsLabel })
                          ] }),
                          /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "rounded-lg px-2 py-1", style: { backgroundColor: "var(--hover-bg)" }, children: [
                            isFa ? "\u0645\u0642\u062F\u0627\u0631:" : "Value:",
                            " ",
                            /* @__PURE__ */ jsxRuntime.jsx("b", { style: { color: "var(--foreground)" }, children: valueFieldLabel })
                          ] }),
                          /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "rounded-lg px-2 py-1", style: { backgroundColor: "var(--hover-bg)" }, children: [
                            isFa ? "\u062A\u062C\u0645\u06CC\u0639:" : "Aggregation:",
                            " ",
                            /* @__PURE__ */ jsxRuntime.jsx("b", { style: { color: "var(--foreground)" }, children: aggLabel })
                          ] })
                        ] })
                      ] }),
                      pivotConfigIssues.length > 0 && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "mt-3 rounded-xl border p-2.5 text-xs", style: { borderColor: "var(--warning)", backgroundColor: "rgba(245,158,11,0.12)", color: "var(--warning)" }, children: /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-start gap-2", children: [
                        /* @__PURE__ */ jsxRuntime.jsx(lucideReact.AlertCircle, { className: "mt-0.5 h-4 w-4 shrink-0" }),
                        /* @__PURE__ */ jsxRuntime.jsx("div", { className: "space-y-1", children: pivotConfigIssues.map((issue) => /* @__PURE__ */ jsxRuntime.jsxs("div", { children: [
                          "\u2022 ",
                          issue
                        ] }, issue)) })
                      ] }) })
                    ] }),
                    /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "ag-grid-table-pivot-steps grid grid-cols-1 gap-3 xl:grid-cols-5", children: [
                      /* @__PURE__ */ jsxRuntime.jsxs("div", { children: [
                        /* @__PURE__ */ jsxRuntime.jsxs("label", { className: "ag-grid-table-pivot-step-title", style: { color: "var(--foreground)" }, children: [
                          /* @__PURE__ */ jsxRuntime.jsx("span", { className: "ag-grid-table-pivot-step-index", children: "\u06F1" }),
                          /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Rows3, { className: "h-4 w-4" }),
                          isFa ? "\u06AF\u0631\u0648\u0647\u200C\u0628\u0646\u062F\u06CC \u0631\u062F\u06CC\u0641\u200C\u0647\u0627" : "Row grouping"
                        ] }),
                        /* @__PURE__ */ jsxRuntime.jsx("p", { className: "ag-grid-table-pivot-step-help", style: { color: "var(--text-secondary)" }, children: isFa ? "\u0633\u062A\u0648\u0646\u200C\u0647\u0627\u06CC\u06CC \u0631\u0627 \u0627\u0646\u062A\u062E\u0627\u0628 \u06A9\u0646\u06CC\u062F \u06A9\u0647 \u0631\u062F\u06CC\u0641\u200C\u0647\u0627\u06CC \u062E\u0631\u0648\u062C\u06CC \u0628\u0631 \u0627\u0633\u0627\u0633 \u0622\u0646\u200C\u0647\u0627 \u0633\u0627\u062E\u062A\u0647 \u0634\u0648\u0646\u062F." : "Choose fields that build the output rows." }),
                        /* @__PURE__ */ jsxRuntime.jsx(
                          "div",
                          {
                            className: "ag-grid-table-pivot-drop-zone rounded-2xl border p-3 transition-shadow",
                            style: {
                              borderColor: "var(--card-border)",
                              backgroundColor: "var(--card-bg)",
                              boxShadow: "0 6px 18px -12px rgba(0,0,0,0.28)"
                            },
                            children: /* @__PURE__ */ jsxRuntime.jsx(core.DndContext, { sensors, collisionDetection: core.closestCenter, onDragEnd: handleRowDragEnd, children: /* @__PURE__ */ jsxRuntime.jsx(sortable.SortableContext, { items: rowFields, strategy: sortable.verticalListSortingStrategy, children: /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-center gap-1.5 min-h-[36px]", children: [
                              rowFields.length === 0 && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "text-xs px-1", style: { color: "var(--text-tertiary)" }, children: isFa ? "\u0647\u06CC\u0686 \u0641\u06CC\u0644\u062F\u06CC \u0627\u0646\u062A\u062E\u0627\u0628 \u0646\u0634\u062F\u0647" : "No fields selected" }),
                              rowFields.map((field) => {
                                const label = allColumnOptions.find((o) => o.value === field)?.label || field;
                                return /* @__PURE__ */ jsxRuntime.jsx(
                                  SortableItem,
                                  {
                                    id: field,
                                    label,
                                    onRemove: () => {
                                      pushHistory();
                                      setRowFields(rowFields.filter((f) => f !== field));
                                    }
                                  },
                                  field
                                );
                              }),
                              /* @__PURE__ */ jsxRuntime.jsx(
                                MultiSelect,
                                {
                                  options: allColumnOptions,
                                  selected: rowFields,
                                  onChange: (v) => {
                                    pushHistory();
                                    setRowFields(v);
                                  },
                                  placeholder: isFa ? "\u0627\u0641\u0632\u0648\u062F\u0646 \u0641\u06CC\u0644\u062F" : "Add field",
                                  isFa,
                                  variant: "inline-trigger"
                                }
                              )
                            ] }) }) })
                          }
                        )
                      ] }),
                      /* @__PURE__ */ jsxRuntime.jsxs("div", { children: [
                        /* @__PURE__ */ jsxRuntime.jsxs("label", { className: "ag-grid-table-pivot-step-title", style: { color: "var(--foreground)" }, children: [
                          /* @__PURE__ */ jsxRuntime.jsx("span", { className: "ag-grid-table-pivot-step-index", children: "\u06F2" }),
                          /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Columns3, { className: "h-4 w-4" }),
                          isFa ? "\u0633\u062A\u0648\u0646\u200C\u0647\u0627\u06CC \u0645\u0627\u062A\u0631\u06CC\u0633" : "Matrix columns"
                        ] }),
                        /* @__PURE__ */ jsxRuntime.jsx("p", { className: "ag-grid-table-pivot-step-help", style: { color: "var(--text-secondary)" }, children: isFa ? "\u0627\u06CC\u0646 \u0641\u06CC\u0644\u062F\u0647\u0627 \u0633\u0631\u0633\u062A\u0648\u0646\u200C\u0647\u0627\u06CC \u062C\u062F\u0648\u0644 Pivot \u0631\u0627 \u0645\u06CC\u200C\u0633\u0627\u0632\u0646\u062F." : "These fields create the Pivot table column headers." }),
                        /* @__PURE__ */ jsxRuntime.jsx(
                          "div",
                          {
                            className: "ag-grid-table-pivot-drop-zone rounded-2xl border p-3 transition-shadow",
                            style: {
                              borderColor: "var(--card-border)",
                              backgroundColor: "var(--card-bg)",
                              boxShadow: "0 6px 18px -12px rgba(0,0,0,0.28)"
                            },
                            children: /* @__PURE__ */ jsxRuntime.jsx(core.DndContext, { sensors, collisionDetection: core.closestCenter, onDragEnd: handleColDragEnd, children: /* @__PURE__ */ jsxRuntime.jsx(sortable.SortableContext, { items: colFields, strategy: sortable.verticalListSortingStrategy, children: /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-center gap-1.5 min-h-[36px]", children: [
                              colFields.length === 0 && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "text-xs px-1", style: { color: "var(--text-tertiary)" }, children: isFa ? "\u0647\u06CC\u0686 \u0641\u06CC\u0644\u062F\u06CC \u0627\u0646\u062A\u062E\u0627\u0628 \u0646\u0634\u062F\u0647" : "No fields selected" }),
                              colFields.map((field) => {
                                const label = allColumnOptions.find((o) => o.value === field)?.label || field;
                                return /* @__PURE__ */ jsxRuntime.jsx(
                                  SortableItem,
                                  {
                                    id: field,
                                    label,
                                    onRemove: () => {
                                      pushHistory();
                                      setColFields(colFields.filter((f) => f !== field));
                                    }
                                  },
                                  field
                                );
                              }),
                              /* @__PURE__ */ jsxRuntime.jsx(
                                MultiSelect,
                                {
                                  options: allColumnOptions,
                                  selected: colFields,
                                  onChange: (v) => {
                                    pushHistory();
                                    setColFields(v);
                                  },
                                  placeholder: isFa ? "\u0627\u0641\u0632\u0648\u062F\u0646 \u0641\u06CC\u0644\u062F" : "Add field",
                                  isFa,
                                  variant: "inline-trigger"
                                }
                              )
                            ] }) }) })
                          }
                        )
                      ] }),
                      /* @__PURE__ */ jsxRuntime.jsxs("div", { children: [
                        /* @__PURE__ */ jsxRuntime.jsxs("label", { className: "ag-grid-table-pivot-step-title", style: { color: "var(--foreground)" }, children: [
                          /* @__PURE__ */ jsxRuntime.jsx("span", { className: "ag-grid-table-pivot-step-index", children: "\u06F3" }),
                          /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Sigma, { className: "h-4 w-4" }),
                          isFa ? "\u0645\u0642\u062F\u0627\u0631 \u0648 \u062A\u062C\u0645\u06CC\u0639" : "Value and aggregation"
                        ] }),
                        /* @__PURE__ */ jsxRuntime.jsx("p", { className: "ag-grid-table-pivot-step-help", style: { color: "var(--text-secondary)" }, children: isFa ? "\u06CC\u06A9 \u0645\u0642\u062F\u0627\u0631 \u0639\u062F\u062F\u06CC \u0648 \u0646\u0648\u0639 \u0645\u062D\u0627\u0633\u0628\u0647 \u0631\u0627 \u0628\u0631\u0627\u06CC \u062E\u0627\u0646\u0647\u200C\u0647\u0627\u06CC \u062C\u062F\u0648\u0644 \u0627\u0646\u062A\u062E\u0627\u0628 \u06A9\u0646\u06CC\u062F." : "Select the numeric value and calculation used inside the table." }),
                        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex gap-2", children: [
                          /* @__PURE__ */ jsxRuntime.jsxs(
                            "select",
                            {
                              className: "flex-1 h-9 px-3 rounded-lg border text-sm focus:ring-2 focus:ring-[var(--accent)] outline-none",
                              style: { borderColor: "var(--card-border)", backgroundColor: "var(--card-bg)", color: "var(--foreground)", boxShadow: "0 1px 3px rgba(0,0,0,0.06)" },
                              value: valueField,
                              onChange: (e) => {
                                pushHistory();
                                setValueField(e.target.value);
                              },
                              children: [
                                numericCols.map((c) => /* @__PURE__ */ jsxRuntime.jsx("option", { value: c.field, children: c.headerName }, c.field)),
                                numericCols.length === 0 && /* @__PURE__ */ jsxRuntime.jsx("option", { disabled: true, children: isFa ? "\u0641\u06CC\u0644\u062F \u0639\u062F\u062F\u06CC \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" : "No numeric fields" })
                              ]
                            }
                          ),
                          /* @__PURE__ */ jsxRuntime.jsxs(
                            "select",
                            {
                              className: "h-9 px-3 rounded-lg border text-sm focus:ring-2 focus:ring-[var(--accent)] outline-none",
                              style: { borderColor: "var(--card-border)", backgroundColor: "var(--card-bg)", color: "var(--foreground)", boxShadow: "0 1px 3px rgba(0,0,0,0.06)" },
                              value: aggFn,
                              onChange: (e) => {
                                pushHistory();
                                setAggFn(e.target.value);
                              },
                              children: [
                                /* @__PURE__ */ jsxRuntime.jsxs("option", { value: "sum", children: [
                                  "\u2211 ",
                                  isFa ? "\u062C\u0645\u0639" : "Sum"
                                ] }),
                                /* @__PURE__ */ jsxRuntime.jsxs("option", { value: "count", children: [
                                  "# ",
                                  isFa ? "\u062A\u0639\u062F\u0627\u062F" : "Count"
                                ] }),
                                /* @__PURE__ */ jsxRuntime.jsxs("option", { value: "avg", children: [
                                  "\xF8 ",
                                  isFa ? "\u0645\u06CC\u0627\u0646\u06AF\u06CC\u0646" : "Average"
                                ] }),
                                /* @__PURE__ */ jsxRuntime.jsxs("option", { value: "min", children: [
                                  "\u25BC ",
                                  isFa ? "\u06A9\u0645\u06CC\u0646\u0647" : "Min"
                                ] }),
                                /* @__PURE__ */ jsxRuntime.jsxs("option", { value: "max", children: [
                                  "\u25B2 ",
                                  isFa ? "\u0628\u06CC\u0634\u06CC\u0646\u0647" : "Max"
                                ] }),
                                /* @__PURE__ */ jsxRuntime.jsxs("option", { value: "variance", children: [
                                  "\u03C3\xB2 ",
                                  isFa ? "\u0648\u0627\u0631\u06CC\u0627\u0646\u0633" : "Variance"
                                ] }),
                                /* @__PURE__ */ jsxRuntime.jsxs("option", { value: "stdDev", children: [
                                  "\u03C3 ",
                                  isFa ? "\u0627\u0646\u062D\u0631\u0627\u0641 \u0645\u0639\u06CC\u0627\u0631" : "Std Dev"
                                ] }),
                                /* @__PURE__ */ jsxRuntime.jsxs("option", { value: "median", children: [
                                  "\xBD ",
                                  isFa ? "\u0645\u06CC\u0627\u0646\u0647" : "Median"
                                ] }),
                                /* @__PURE__ */ jsxRuntime.jsxs("option", { value: "distinct", children: [
                                  "\u25C7 ",
                                  isFa ? "\u062A\u0639\u062F\u0627\u062F \u06CC\u06A9\u062A\u0627" : "Distinct"
                                ] })
                              ]
                            }
                          )
                        ] })
                      ] }),
                      /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "ag-grid-table-pivot-display-options rounded-2xl border px-3 py-2", style: { borderColor: "var(--card-border)", backgroundColor: "var(--card-bg)" }, children: [
                        /* @__PURE__ */ jsxRuntime.jsxs(
                          "button",
                          {
                            type: "button",
                            onClick: () => setShowDisplayOptionsPanel((value) => !value),
                            className: "flex w-full items-center justify-between gap-2 text-xs font-bold",
                            style: { color: "var(--foreground)" },
                            "aria-expanded": showDisplayOptionsPanel,
                            children: [
                              /* @__PURE__ */ jsxRuntime.jsx("span", { children: isFa ? "\u06AF\u0632\u06CC\u0646\u0647\u200C\u0647\u0627\u06CC \u0646\u0645\u0627\u06CC\u0634" : "Display options" }),
                              /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ChevronDown, { className: `h-4 w-4 transition-transform ${showDisplayOptionsPanel ? "rotate-180" : ""}` })
                            ]
                          }
                        ),
                        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "mt-1 flex flex-wrap gap-1 text-[11px]", style: { color: "var(--text-secondary)" }, children: [
                          showRowTotals && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "rounded-lg px-2 py-0.5", style: { backgroundColor: "var(--hover-bg)" }, children: isFa ? "\u062C\u0645\u0639 \u0631\u062F\u06CC\u0641\u200C\u0647\u0627" : "Row totals" }),
                          showColTotals && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "rounded-lg px-2 py-0.5", style: { backgroundColor: "var(--hover-bg)" }, children: isFa ? "\u062C\u0645\u0639 \u0633\u062A\u0648\u0646\u200C\u0647\u0627" : "Column totals" }),
                          heatmap && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "rounded-lg px-2 py-0.5", style: { backgroundColor: "var(--hover-bg)" }, children: isFa ? "\u0647\u06CC\u062A\u200C\u0645\u067E" : "Heatmap" })
                        ] }),
                        showDisplayOptionsPanel && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "mt-2 space-y-1 rounded-xl border p-2", style: { borderColor: "var(--card-border)", backgroundColor: "var(--card-bg)" }, children: [
                          { key: "rowTotals", label: isFa ? "\u062C\u0645\u0639 \u0631\u062F\u06CC\u0641\u200C\u0647\u0627" : "Row totals", checked: showRowTotals, set: setShowRowTotals },
                          { key: "colTotals", label: isFa ? "\u062C\u0645\u0639 \u0633\u062A\u0648\u0646\u200C\u0647\u0627" : "Column totals", checked: showColTotals, set: setShowColTotals },
                          { key: "heatmap", label: isFa ? "\u0647\u06CC\u062A\u200C\u0645\u067E" : "Heatmap", checked: heatmap, set: setHeatmap }
                        ].map((option) => /* @__PURE__ */ jsxRuntime.jsxs("label", { className: "flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-sm", style: { color: "var(--foreground)", backgroundColor: option.checked ? "var(--accent-soft)" : "transparent" }, children: [
                          /* @__PURE__ */ jsxRuntime.jsx("span", { children: option.label }),
                          /* @__PURE__ */ jsxRuntime.jsx(
                            "input",
                            {
                              type: "checkbox",
                              checked: option.checked,
                              onChange: (event) => {
                                pushHistory();
                                option.set(event.target.checked);
                              },
                              className: "h-4 w-4 accent-[var(--accent)]"
                            }
                          )
                        ] }, option.key)) })
                      ] })
                    ] }),
                    /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex flex-wrap items-center gap-4 mt-4", children: /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-1 gap-2 min-w-[280px]", children: [
                      /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "relative flex-1", children: [
                        /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Search, { className: `absolute top-1/2 -translate-y-1/2 w-4 h-4 ${isFa ? "right-2" : "left-2"}`, style: { color: "var(--text-tertiary)" } }),
                        /* @__PURE__ */ jsxRuntime.jsx(
                          "input",
                          {
                            ref: rowSearchRef,
                            type: "text",
                            placeholder: isFa ? "\u062C\u0633\u062A\u062C\u0648 \u062F\u0631 \u0631\u062F\u06CC\u0641\u200C\u0647\u0627..." : "Search rows...",
                            value: rowSearch,
                            onChange: (e) => startTransition(() => setRowSearch(e.target.value)),
                            className: `ag-grid-table-search-ring w-full h-9 rounded-lg border text-sm focus:ring-2 focus:ring-[var(--accent)] outline-none ${isFa ? "pr-10 pl-3" : "pl-10 pr-3"}`,
                            style: { borderColor: "var(--card-border)", backgroundColor: "var(--card-bg)", color: "var(--foreground)", boxShadow: "0 1px 3px rgba(0,0,0,0.06)" }
                          }
                        )
                      ] }),
                      /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "relative flex-1", children: [
                        /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Filter, { className: `absolute top-1/2 -translate-y-1/2 w-4 h-4 ${isFa ? "right-2" : "left-2"}`, style: { color: "var(--text-tertiary)" } }),
                        /* @__PURE__ */ jsxRuntime.jsx(
                          "input",
                          {
                            ref: colSearchRef,
                            type: "text",
                            placeholder: isFa ? "\u062C\u0633\u062A\u062C\u0648 \u062F\u0631 \u0633\u062A\u0648\u0646\u200C\u0647\u0627..." : "Search columns...",
                            value: colSearch,
                            onChange: (e) => startTransition(() => setColSearch(e.target.value)),
                            className: `ag-grid-table-search-ring w-full h-9 rounded-lg border text-sm focus:ring-2 focus:ring-[var(--accent)] outline-none ${isFa ? "pr-10 pl-3" : "pl-10 pr-3"}`,
                            style: { borderColor: "var(--card-border)", backgroundColor: "var(--card-bg)", color: "var(--foreground)", boxShadow: "0 1px 3px rgba(0,0,0,0.06)" }
                          }
                        )
                      ] })
                    ] }) }),
                    pivotWarnings.length > 0 && /* @__PURE__ */ jsxRuntime.jsx(
                      "div",
                      {
                        className: "mt-2 mx-2 mb-2 p-2.5 rounded-xl border",
                        style: { backgroundColor: "var(--accent-soft)", borderColor: "var(--accent)", color: "var(--accent)" },
                        children: /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-start gap-2 text-xs", children: [
                          /* @__PURE__ */ jsxRuntime.jsx(lucideReact.AlertCircle, { className: "w-4 h-4 mt-0.5 shrink-0" }),
                          /* @__PURE__ */ jsxRuntime.jsxs("div", { children: [
                            /* @__PURE__ */ jsxRuntime.jsx("p", { className: "font-medium", children: isFa ? `${chunkXQTJHNP5_cjs.toPersianDigits(totalCells)} \u0633\u0644\u0648\u0644 Pivot` : `${totalCells.toLocaleString()} pivot cells` }),
                            pivotWarnings.map((warning) => /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "mt-0.5", children: [
                              "\u2022 ",
                              warning.message
                            ] }, warning.code))
                          ] })
                        ] })
                      }
                    )
                  ] })
                }
              ) }),
              !hasConfig ? /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex-1 flex items-center justify-center p-8", children: /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "text-center max-w-sm", children: [
                /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Table2, { className: "w-16 h-16 mx-auto mb-4", style: { color: "var(--text-tertiary)" } }),
                /* @__PURE__ */ jsxRuntime.jsx("h3", { className: "text-lg font-semibold mb-2", style: { color: "var(--text-secondary)" }, children: isFa ? "\u067E\u06CC\u06A9\u0631\u0628\u0646\u062F\u06CC Pivot" : "Pivot Configuration" }),
                /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-sm", style: { color: "var(--text-tertiary)" }, children: isFa ? "\u062D\u062F\u0627\u0642\u0644 \u06CC\u06A9 \u0641\u06CC\u0644\u062F \u0631\u062F\u06CC\u0641\u060C \u06CC\u06A9 \u0641\u06CC\u0644\u062F \u0633\u062A\u0648\u0646 \u0648 \u06CC\u06A9 \u0641\u06CC\u0644\u062F \u0645\u0642\u062F\u0627\u0631 \u0627\u0646\u062A\u062E\u0627\u0628 \u06A9\u0646\u06CC\u062F." : "Select at least one row field, one column field, and a value field." }),
                /* @__PURE__ */ jsxRuntime.jsx(
                  "button",
                  {
                    onClick: () => setShowSettings(true),
                    className: "mt-4 px-4 py-2 text-white font-medium rounded-lg hover:opacity-90 transition-colors text-sm",
                    style: { backgroundColor: "var(--accent)" },
                    children: isFa ? "\u{1F527} \u0628\u0627\u0632 \u06A9\u0631\u062F\u0646 \u062A\u0646\u0638\u06CC\u0645\u0627\u062A" : "\u{1F527} Open Settings"
                  }
                )
              ] }) }) : paginatedResult == null ? /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex-1 flex items-center justify-center p-8", children: /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "text-center", children: [
                /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Loader2, { className: "w-12 h-12 text-[var(--accent)] animate-spin mx-auto mb-4" }),
                /* @__PURE__ */ jsxRuntime.jsxs("p", { className: "text-sm", style: { color: "var(--text-secondary)" }, children: [
                  isFa ? "\u062F\u0631 \u062D\u0627\u0644 \u0645\u062D\u0627\u0633\u0628\u0647 Pivot..." : "Computing Pivot...",
                  pivotComputeMeta?.strategy != null && /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "block text-xs", style: { color: "var(--text-tertiary)" }, children: [
                    isFa ? "\u0627\u0633\u062A\u0631\u0627\u062A\u0698\u06CC:" : "Strategy:",
                    " ",
                    String(pivotComputeMeta.strategy)
                  ] })
                ] })
              ] }) }) : /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                /* @__PURE__ */ jsxRuntime.jsxs(
                  "div",
                  {
                    className: "pivot-chrome-compact flex items-center justify-between px-3 py-2 border-b shrink-0 text-xs flex-wrap gap-2 print:hidden",
                    style: { borderBottomColor: "var(--card-border)", color: "var(--text-secondary)", backgroundColor: "var(--hover-bg)" },
                    children: [
                      /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-4 flex-wrap", children: [
                        /* @__PURE__ */ jsxRuntime.jsxs("span", { children: [
                          "\u{1F4CA} ",
                          isFa ? chunkXQTJHNP5_cjs.toPersianDigits(paginatedResult.rows.length) : paginatedResult.rows.length,
                          " ",
                          isFa ? "\u0631\u062F\u06CC\u0641" : "rows"
                        ] }),
                        /* @__PURE__ */ jsxRuntime.jsxs("span", { children: [
                          "\u{1F4CB} ",
                          isFa ? chunkXQTJHNP5_cjs.toPersianDigits(paginatedResult.colValues.length) : paginatedResult.colValues.length,
                          " ",
                          isFa ? "\u0633\u062A\u0648\u0646" : "cols"
                        ] }),
                        /* @__PURE__ */ jsxRuntime.jsxs("span", { children: [
                          "\u{1F522} ",
                          isFa ? chunkXQTJHNP5_cjs.toPersianDigits(totalCells) : totalCells.toLocaleString(),
                          " ",
                          isFa ? "\u0633\u0644\u0648\u0644" : "cells"
                        ] }),
                        filteredResult?.metrics != null && /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "pivot-extra-stat", children: [
                          "\u{1F9E0} ",
                          filteredResult.metrics.estimatedMemoryMb,
                          " MB"
                        ] }),
                        advancedStats != null && /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "pivot-extra-stat", style: { color: "var(--accent)" }, children: [
                          "\u{1F4C8} ",
                          isFa ? "\u0645\u06CC\u0627\u0646\u06AF\u06CC\u0646:" : "Avg:",
                          " ",
                          isFa ? chunkXQTJHNP5_cjs.toPersianDigits(Math.round(advancedStats.avg)) : Math.round(advancedStats.avg)
                        ] })
                      ] }),
                      /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-2 flex-wrap", children: [
                        /* @__PURE__ */ jsxRuntime.jsxs(
                          "button",
                          {
                            onClick: handleCopyToClipboard,
                            className: "ag-grid-table-pivot-action flex items-center gap-1.5 px-2 py-1 rounded-lg transition-colors",
                            style: {
                              color: isCopied ? "var(--success)" : "var(--text-secondary)",
                              backgroundColor: isCopied ? "rgba(16,185,129,0.2)" : "transparent"
                            },
                            onMouseEnter: (e) => {
                              if (!isCopied) e.currentTarget.style.backgroundColor = "var(--hover-bg)";
                            },
                            onMouseLeave: (e) => {
                              if (!isCopied) e.currentTarget.style.backgroundColor = "transparent";
                            },
                            children: [
                              /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Copy, { className: "w-3.5 h-3.5" }),
                              isCopied ? isFa ? "\u06A9\u067E\u06CC \u0634\u062F \u2713" : "Copied \u2713" : isFa ? "\u06A9\u067E\u06CC" : "Copy"
                            ]
                          }
                        ),
                        /* @__PURE__ */ jsxRuntime.jsxs(
                          "button",
                          {
                            onClick: () => filteredResult && chunkXQTJHNP5_cjs.exportPivotResultAsCsv(filteredResult, rowHeaderLabel, showRowTotals, showColTotals, isFa, title || "pivot"),
                            className: "ag-grid-table-pivot-action flex items-center gap-1.5 px-2 py-1 rounded-lg transition-colors",
                            style: { color: "var(--foreground)" },
                            onMouseEnter: (e) => e.currentTarget.style.backgroundColor = "var(--hover-bg)",
                            onMouseLeave: (e) => e.currentTarget.style.backgroundColor = "transparent",
                            children: [
                              /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Download, { className: "w-3.5 h-3.5 text-[var(--accent)]" }),
                              "CSV"
                            ]
                          }
                        ),
                        /* @__PURE__ */ jsxRuntime.jsxs(
                          "button",
                          {
                            onClick: () => filteredResult && chunkXQTJHNP5_cjs.exportPivotResultAsExcelXml(filteredResult, rowHeaderLabel, showRowTotals, showColTotals, isFa, title || "pivot"),
                            className: "ag-grid-table-pivot-action flex items-center gap-1.5 px-2 py-1 rounded-lg transition-colors",
                            style: { color: "var(--foreground)" },
                            onMouseEnter: (e) => e.currentTarget.style.backgroundColor = "var(--hover-bg)",
                            onMouseLeave: (e) => e.currentTarget.style.backgroundColor = "transparent",
                            children: [
                              /* @__PURE__ */ jsxRuntime.jsx(lucideReact.FileSpreadsheet, { className: "w-3.5 h-3.5 text-[var(--accent)]" }),
                              "Excel"
                            ]
                          }
                        ),
                        /* @__PURE__ */ jsxRuntime.jsxs(
                          "button",
                          {
                            onClick: handlePrint,
                            disabled: !filteredResult,
                            className: "ag-grid-table-pivot-action flex items-center gap-1.5 px-2 py-1 rounded-lg transition-colors disabled:opacity-40",
                            style: { color: "var(--foreground)" },
                            onMouseEnter: (e) => {
                              if (!e.currentTarget.disabled) e.currentTarget.style.backgroundColor = "var(--hover-bg)";
                            },
                            onMouseLeave: (e) => e.currentTarget.style.backgroundColor = "transparent",
                            children: [
                              /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Printer, { className: "w-3.5 h-3.5 text-[var(--accent)]" }),
                              isFa ? "\u0686\u0627\u067E" : "Print"
                            ]
                          }
                        ),
                        /* @__PURE__ */ jsxRuntime.jsxs(
                          "button",
                          {
                            onClick: resetToDefaults,
                            className: "ag-grid-table-pivot-action flex items-center gap-1.5 px-2 py-1 rounded-lg transition-colors",
                            style: { color: "var(--foreground)" },
                            onMouseEnter: (e) => e.currentTarget.style.backgroundColor = "var(--hover-bg)",
                            onMouseLeave: (e) => e.currentTarget.style.backgroundColor = "transparent",
                            children: [
                              /* @__PURE__ */ jsxRuntime.jsx(lucideReact.RotateCcw, { className: "w-3.5 h-3.5 text-[var(--accent)]" }),
                              isFa ? "\u0628\u0627\u0632\u0646\u0634\u0627\u0646\u06CC" : "Reset"
                            ]
                          }
                        ),
                        /* @__PURE__ */ jsxRuntime.jsxs(
                          "button",
                          {
                            onClick: () => filteredResult && chunkXQTJHNP5_cjs.exportPivotResultAsJson(filteredResult, rowHeaderLabel, showRowTotals, showColTotals, isFa, title || "pivot"),
                            className: "ag-grid-table-pivot-action flex items-center gap-1.5 px-2 py-1 rounded-lg transition-colors",
                            style: { color: "var(--foreground)" },
                            onMouseEnter: (e) => e.currentTarget.style.backgroundColor = "var(--hover-bg)",
                            onMouseLeave: (e) => e.currentTarget.style.backgroundColor = "transparent",
                            children: [
                              /* @__PURE__ */ jsxRuntime.jsx(lucideReact.FileJson, { className: "w-3.5 h-3.5 text-[var(--accent)]" }),
                              "JSON"
                            ]
                          }
                        ),
                        /* @__PURE__ */ jsxRuntime.jsx(
                          PivotPagination,
                          {
                            total: filteredResult?.rows.length ?? 0,
                            page: pivotPage,
                            pageSize: pivotPageSize,
                            onPageChange: setPivotPage,
                            onPageSizeChange: setPivotPageSize,
                            isFa
                          }
                        )
                      ] })
                    ]
                  }
                ),
                selectionMetrics != null && !readingMode && /* @__PURE__ */ jsxRuntime.jsxs(
                  "div",
                  {
                    className: "flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b shrink-0 print:hidden",
                    style: { borderBottomColor: "var(--card-border)", backgroundColor: "var(--card-bg)" },
                    children: [
                      /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap items-center gap-2 text-xs", style: { color: "var(--text-secondary)" }, children: [
                        /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-semibold", style: { color: "var(--foreground)" }, children: isFa ? "\u0645\u062D\u062F\u0648\u062F\u0647 \u0627\u0646\u062A\u062E\u0627\u0628\u200C\u0634\u062F\u0647" : "Selected range" }),
                        /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "rounded-lg px-2 py-1", style: { backgroundColor: "var(--hover-bg)" }, children: [
                          isFa ? "\u0633\u0644\u0648\u0644:" : "Cells:",
                          " ",
                          isFa ? chunkXQTJHNP5_cjs.toPersianDigits(selectionMetrics.totalCells) : selectionMetrics.totalCells
                        ] }),
                        /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "rounded-lg px-2 py-1", style: { backgroundColor: "var(--hover-bg)" }, children: [
                          isFa ? "\u0639\u062F\u062F\u06CC:" : "Numeric:",
                          " ",
                          isFa ? chunkXQTJHNP5_cjs.toPersianDigits(selectionMetrics.numericCount) : selectionMetrics.numericCount
                        ] }),
                        selectionMetrics.sum != null && /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "rounded-lg px-2 py-1", style: { backgroundColor: "var(--accent-soft)", color: "var(--accent)" }, children: [
                          isFa ? "\u062C\u0645\u0639:" : "Sum:",
                          " ",
                          chunkXQTJHNP5_cjs.formatPivotCellValue(selectionMetrics.sum, isFa)
                        ] }),
                        selectionMetrics.avg != null && /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "rounded-lg px-2 py-1", style: { backgroundColor: "var(--hover-bg)" }, children: [
                          isFa ? "\u0645\u06CC\u0627\u0646\u06AF\u06CC\u0646:" : "Avg:",
                          " ",
                          chunkXQTJHNP5_cjs.formatPivotCellValue(selectionMetrics.avg, isFa)
                        ] }),
                        selectionMetrics.min != null && /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "rounded-lg px-2 py-1", style: { backgroundColor: "var(--hover-bg)" }, children: [
                          isFa ? "\u06A9\u0645\u06CC\u0646\u0647:" : "Min:",
                          " ",
                          chunkXQTJHNP5_cjs.formatPivotCellValue(selectionMetrics.min, isFa)
                        ] }),
                        selectionMetrics.max != null && /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "rounded-lg px-2 py-1", style: { backgroundColor: "var(--hover-bg)" }, children: [
                          isFa ? "\u0628\u06CC\u0634\u06CC\u0646\u0647:" : "Max:",
                          " ",
                          chunkXQTJHNP5_cjs.formatPivotCellValue(selectionMetrics.max, isFa)
                        ] })
                      ] }),
                      /* @__PURE__ */ jsxRuntime.jsx(
                        "button",
                        {
                          onClick: clearSelection,
                          className: "ag-grid-table-pivot-action p-2 rounded-lg transition-colors shrink-0",
                          style: { color: "var(--foreground)" },
                          onMouseEnter: (e) => e.currentTarget.style.backgroundColor = "var(--hover-bg)",
                          onMouseLeave: (e) => e.currentTarget.style.backgroundColor = "transparent",
                          title: isFa ? "\u0644\u063A\u0648 \u0627\u0646\u062A\u062E\u0627\u0628 (Esc)" : "Clear selection (Esc)",
                          children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.X, { className: "w-4 h-4" })
                        }
                      )
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntime.jsx(
                  "div",
                  {
                    className: `flex-1 min-h-0 p-1.5 ${readingMode ? "print:p-0" : ""}`,
                    style: isSelecting ? { userSelect: "none" } : void 0,
                    children: /* @__PURE__ */ jsxRuntime.jsx(
                      "div",
                      {
                        ref: pivotGridContainerRef,
                        className: "ag-theme-alpine-custom ag-grid-table-pivot-grid-shell h-full w-full overflow-hidden rounded-2xl border shadow-sm",
                        style: {
                          minHeight: "calc(100vh - 190px)",
                          height: "100%",
                          borderColor: "var(--ag-grid-table-theme-border, var(--card-border))",
                          backgroundColor: "var(--ag-grid-table-theme-surface, var(--card-bg))",
                          boxShadow: "0 24px 80px -48px var(--accent-glow)"
                        },
                        children: /* @__PURE__ */ jsxRuntime.jsx(
                          agGridReact.AgGridReact,
                          {
                            rowData: pivotGridRows,
                            columnDefs: pivotGridColumnDefs,
                            headerHeight: 48,
                            rowHeight: 46,
                            defaultColDef: pivotGridDefaultColDef,
                            enableRtl: isFa,
                            localeText: pivotLocaleText,
                            animateRows: false,
                            suppressCellFocus: false,
                            rowSelection: "multiple",
                            enableRangeSelection: true,
                            getRowClass: (params) => params.data?.__pivotIsColumnTotal ? "ag-grid-table-pivot-column-total-row" : "",
                            sideBar: false,
                            statusBar: {
                              statusPanels: [
                                { statusPanel: "agTotalAndFilteredRowCountComponent", align: isFa ? "right" : "left" },
                                { statusPanel: "agSelectedRowCountComponent" },
                                { statusPanel: "agAggregationComponent" }
                              ]
                            },
                            quickFilterText: deferredRowSearch,
                            onCellClicked: handlePivotGridCellClick,
                            onGridReady: (params) => {
                              chunkXQTJHNP5_cjs.scheduleAutoFitGridColumns(params.api, { container: pivotGridContainerRef.current, delayMs: 240, reason: "pivot", measureContent: false, stretchToFill: true });
                            },
                            onFirstDataRendered: (params) => chunkXQTJHNP5_cjs.scheduleAutoFitGridColumns(params.api, { container: pivotGridContainerRef.current, delayMs: 320, reason: "pivot", measureContent: false, stretchToFill: true }),
                            onGridSizeChanged: (params) => chunkXQTJHNP5_cjs.scheduleAutoFitGridColumns(params.api, { container: pivotGridContainerRef.current, delayMs: 360, reason: "resize", measureContent: false, stretchToFill: true })
                          }
                        )
                      }
                    )
                  }
                ),
                advancedStats != null && !readingMode && /* @__PURE__ */ jsxRuntime.jsx(
                  "div",
                  {
                    className: "mt-2 mx-2 mb-2 p-2.5 rounded-xl border",
                    style: { backgroundColor: "var(--hover-bg)", borderColor: "var(--card-border)" },
                    children: /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap gap-4 text-xs", style: { color: "var(--text-secondary)" }, children: [
                      /* @__PURE__ */ jsxRuntime.jsxs("span", { children: [
                        "\u{1F4CA} ",
                        isFa ? "\u062A\u0639\u062F\u0627\u062F" : "Count",
                        ": ",
                        advancedStats.count
                      ] }),
                      /* @__PURE__ */ jsxRuntime.jsxs("span", { children: [
                        "\u2211 ",
                        isFa ? "\u062C\u0645\u0639" : "Sum",
                        ": ",
                        isFa ? chunkXQTJHNP5_cjs.toPersianDigits(Math.round(advancedStats.sum)) : Math.round(advancedStats.sum)
                      ] }),
                      /* @__PURE__ */ jsxRuntime.jsxs("span", { children: [
                        "\xF8 ",
                        isFa ? "\u0645\u06CC\u0627\u0646\u06AF\u06CC\u0646" : "Avg",
                        ": ",
                        isFa ? chunkXQTJHNP5_cjs.toPersianDigits(Math.round(advancedStats.avg)) : Math.round(advancedStats.avg)
                      ] }),
                      /* @__PURE__ */ jsxRuntime.jsxs("span", { children: [
                        "\xBD ",
                        isFa ? "\u0645\u06CC\u0627\u0646\u0647" : "Median",
                        ": ",
                        isFa ? chunkXQTJHNP5_cjs.toPersianDigits(Math.round(advancedStats.median)) : Math.round(advancedStats.median)
                      ] }),
                      /* @__PURE__ */ jsxRuntime.jsxs("span", { children: [
                        "\u25BC ",
                        isFa ? "\u06A9\u0645\u06CC\u0646\u0647" : "Min",
                        ": ",
                        isFa ? chunkXQTJHNP5_cjs.toPersianDigits(Math.round(advancedStats.min)) : Math.round(advancedStats.min)
                      ] }),
                      /* @__PURE__ */ jsxRuntime.jsxs("span", { children: [
                        "\u25B2 ",
                        isFa ? "\u0628\u06CC\u0634\u06CC\u0646\u0647" : "Max",
                        ": ",
                        isFa ? chunkXQTJHNP5_cjs.toPersianDigits(Math.round(advancedStats.max)) : Math.round(advancedStats.max)
                      ] }),
                      /* @__PURE__ */ jsxRuntime.jsxs("span", { children: [
                        "\u03C3 ",
                        isFa ? "\u0627\u0646\u062D\u0631\u0627\u0641 \u0645\u0639\u06CC\u0627\u0631" : "StdDev",
                        ": ",
                        isFa ? chunkXQTJHNP5_cjs.toPersianDigits(Math.round(advancedStats.stdDev)) : Math.round(advancedStats.stdDev)
                      ] })
                    ] })
                  }
                )
              ] }),
              notice != null && notice.length > 0 && /* @__PURE__ */ jsxRuntime.jsxs(
                framerMotion.motion.div,
                {
                  initial: { opacity: 0, y: 10 },
                  animate: { opacity: 1, y: 0 },
                  exit: { opacity: 0, y: 10 },
                  className: "absolute bottom-6 right-6 text-white text-sm px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 z-[9999999] print:hidden",
                  style: { backgroundColor: "var(--card-bg)", color: "var(--foreground)" },
                  children: [
                    notice.includes("\u2705") || notice.includes("\u{1F5D1}\uFE0F") ? /* @__PURE__ */ jsxRuntime.jsx("span", { className: "text-green-400", children: notice.includes("\u{1F5D1}\uFE0F") ? "\u{1F5D1}\uFE0F" : "\u2705" }) : notice.includes("\u21A9\uFE0F") || notice.includes("\u21AA\uFE0F") ? /* @__PURE__ */ jsxRuntime.jsx("span", { className: "text-blue-400", children: notice.includes("\u21A9\uFE0F") ? "\u21A9\uFE0F" : "\u21AA\uFE0F" }) : /* @__PURE__ */ jsxRuntime.jsx("span", { children: "\u{1F4A1}" }),
                    notice
                  ]
                }
              ),
              isPending && !readingMode && /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "absolute bottom-6 left-6 text-white font-medium text-xs px-4 py-2 rounded-full shadow-lg flex items-center gap-2 z-[9999999] print:hidden", style: { backgroundColor: "var(--accent)" }, children: [
                /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Loader2, { className: "w-4 h-4 animate-spin" }),
                isFa ? "\u062F\u0631 \u062D\u0627\u0644 \u0645\u062D\u0627\u0633\u0628\u0647..." : "Computing..."
              ] })
            ]
          }
        )
      }
    ),
    /* @__PURE__ */ jsxRuntime.jsx(
      DetailModal,
      {
        show: showDetailGrid,
        data: detailData,
        columns: detailColumnDefs,
        title: `${isFa ? "\u062C\u0632\u0626\u06CC\u0627\u062A \u0631\u062F\u06CC\u0641\u200C\u0647\u0627" : "Detail Rows"} \u2014 ${detailCellInfo?.rowKey || ""} / ${detailCellInfo?.colKey || ""}`,
        isFa,
        onClose: () => {
          setShowDetailGrid(false);
          setDetailData([]);
          setDetailCellInfo(null);
        }
      }
    )
  ] });
}

exports.JalaliDatePicker = JalaliDatePicker;
exports.MultiSelect = MultiSelect;
exports.PivotPagination = PivotPagination;
exports.PivotView = PivotView;
//# sourceMappingURL=components-ZBNX73NG.cjs.map
//# sourceMappingURL=components-ZBNX73NG.cjs.map