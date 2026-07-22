import React, {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
  useTransition,
  useDeferredValue,
} from 'react';
import { createPortal } from 'react-dom';
import { AgGridReact } from 'ag-grid-react';
import { ColDef } from 'ag-grid-community';
import {
  Table2, X, Search, Filter, ChevronDown, Calendar, Copy, Download,
  FileSpreadsheet, RotateCcw, Palette, FileJson, Settings,
  AlertCircle, Loader2, Printer,
  GripVertical, HelpCircle, Plus, Columns3, Rows3, Sigma, LayoutDashboard,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor,
  useSensors, DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove, SortableContext, sortableKeyboardCoordinates,
  verticalListSortingStrategy, useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { AGGridColumn, PivotConfig, PivotResult, SelectionAggregationMetrics } from './types';
import {
  toJalali, fromJalali, formatJalali, toPersianDigits, getPivotCacheKey,
  getHeatmapColor, pivotCache, scheduleAutoFitGridColumns, getPersianLocaleText,
} from './utils';
import {
  applyOptimizedPivotSearch, createPivotMatrixRows, exportPivotResultAsCsv,
  exportPivotResultAsExcelXml, exportPivotResultAsJson, findPivotDrillDownRows,
  formatPivotCellValue, validatePivotAnalyticsReadiness,
} from './pivotAnalytics';
import {
  computePivotResultAsync, isPivotWorkerSupported, validatePivotAsyncReadiness,
  type PivotAsyncWarning, type PivotComputeMode, type PivotComputeStatus,
} from './pivotAsync';
import {
  createPivotServerSideQuery, estimatePivotServerSideCells,
  normalizePivotServerSideResponse, shouldUseServerSidePivot,
  validatePivotServerSideReadiness, validatePivotServerSideResult,
  type PivotServerSideAdapter, type PivotServerSideMode, type PivotServerSideWarning,
} from './pivotServerSide';
import 'ag-grid-community/styles/ag-grid.css';
import 'ag-grid-community/styles/ag-theme-alpine.css';

// ============================================================
// Shortcut Help
// ============================================================
interface ShortcutHelpProps { isFa: boolean; onClose: () => void; }
function ShortcutHelp({ isFa, onClose }: ShortcutHelpProps) {
  const shortcuts = isFa
    ? [
        { keys: ['Ctrl+C'], desc: 'کپی جدول' },
        { keys: ['Ctrl+E'], desc: 'خروجی Excel' },
        { keys: ['Ctrl+Shift+C'], desc: 'خروجی CSV' },
        { keys: ['Ctrl+Shift+J'], desc: 'خروجی JSON' },
        { keys: ['Ctrl+R'], desc: 'بازنشانی تنظیمات' },
        { keys: ['Ctrl+F'], desc: 'فوکوس جستجوی سطر' },
        { keys: ['Ctrl+Shift+F'], desc: 'فوکوس جستجوی ستون' },
        { keys: ['Ctrl+S'], desc: 'ذخیره تنظیمات' },
        { keys: ['Ctrl+O'], desc: 'بارگذاری تنظیمات' },
        { keys: ['Drag'], desc: 'انتخاب محدوده سلول‌ها' },
        { keys: ['ESC'], desc: 'خروج' },
        { keys: ['?'], desc: 'نمایش این راهنما' },
      ]
    : [
        { keys: ['Ctrl+C'], desc: 'Copy table' },
        { keys: ['Ctrl+E'], desc: 'Export Excel' },
        { keys: ['Ctrl+Shift+C'], desc: 'Export CSV' },
        { keys: ['Ctrl+Shift+J'], desc: 'Export JSON' },
        { keys: ['Ctrl+R'], desc: 'Reset settings' },
        { keys: ['Ctrl+F'], desc: 'Focus row search' },
        { keys: ['Ctrl+Shift+F'], desc: 'Focus column search' },
        { keys: ['Ctrl+S'], desc: 'Save preset' },
        { keys: ['Ctrl+O'], desc: 'Load preset' },
        { keys: ['Drag'], desc: 'Select cell range' },
        { keys: ['ESC'], desc: 'Exit' },
        { keys: ['?'], desc: 'Show help' },
      ];
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[9999999] bg-black/50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
        className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl max-w-md w-full p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">
            {isFa ? '⌨️ کلیدهای میانبر' : '⌨️ Shortcut Keys'}
          </h3>
          <button onClick={onClose} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>
        <div className="space-y-2 max-h-[60vh] overflow-auto">
          {shortcuts.map(({ keys, desc }) => (
            <div key={keys.join('-')} className="flex items-center justify-between text-sm">
              <span className="text-slate-600 dark:text-slate-400">{desc}</span>
              <span className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded text-slate-700 dark:text-slate-300">
                {keys.join(' ')}
              </span>
            </div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}

// ============================================================
// Sortable Item
// — Restyled to use theme variables (accent-soft background +
// accent text) instead of hardcoded slate colors, so chips match
// the site's theme in both light and dark modes. Also given a
// touch more padding/rounding and a subtle shadow so it reads
// clearly as a "chip" against the field box behind it.
// ============================================================
interface SortableItemProps {
  id: string; label: string; onRemove?: (id: string) => void; isDraggable?: boolean;
}
function SortableItem({ id, label, onRemove, isDraggable = true }: SortableItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const style = {
    transform: CSS.Transform.toString(transform), transition,
    opacity: isDragging ? 0.6 : 1,
  };
  return (
    <div
      ref={setNodeRef} style={{
        ...style,
        backgroundColor: 'var(--accent-soft)',
        color: 'var(--accent)',
        boxShadow: isDragging ? '0 8px 20px -8px var(--accent-glow, rgba(0,0,0,0.35))' : '0 1px 2px rgba(0,0,0,0.06)',
      }}
      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm font-medium select-none"
    >
      {isDraggable && (
        <div {...attributes} {...listeners} className="cursor-grab" style={{ color: 'var(--accent)', opacity: 0.6 }}>
          <GripVertical className="w-3.5 h-3.5" />
        </div>
      )}
      <span className="truncate max-w-[160px]">{label}</span>
      {onRemove && (
        <button
          onClick={() => onRemove(id)}
          className="ml-0.5 p-0.5 rounded transition-colors"
          style={{ color: 'var(--accent)' }}
          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'rgba(239,68,68,0.15)'; e.currentTarget.style.color = 'var(--danger, #ef4444)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = 'var(--accent)'; }}
        >
          <X className="w-3 h-3" />
        </button>
      )}
    </div>
  );
}

// ============================================================
// JalaliDatePicker
// ============================================================
const JALALI_MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
interface JalaliDatePickerProps {
  value: Date | null; onChange: (date: Date | null) => void;
  isRange?: false; onRangeChange?: (from: Date | null, to: Date | null) => void;
  fromValue?: Date | null; toValue?: Date | null;
  placeholder?: string; isFa?: boolean;
}
export function JalaliDatePicker({
  value, onChange, isRange, onRangeChange, fromValue, toValue, placeholder, isFa = true,
}: JalaliDatePickerProps) {
  const [showPicker, setShowPicker] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    const j = toJalali(now.getFullYear(), now.getMonth() + 1, now.getDate());
    return { year: j.jy, month: j.jm };
  });
  const [tempDate, setTempDate] = useState<Date | null>(value);
  const [tempRangeFrom, setTempRangeFrom] = useState<Date | null>(fromValue || null);
  const [tempRangeTo, setTempRangeTo] = useState<Date | null>(toValue || null);
  const pickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) setShowPicker(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getDaysInMonth = (year: number, month: number) => {
    if (month <= 6) return 31;
    if (month <= 11) return 30;
    const isLeap = (year * 8 + 29) % 33 < 8;
    return isLeap ? 30 : 29;
  };
  const getFirstDayOfMonth = (year: number, month: number) => fromJalali(year, month, 1).getDay();

  const handleDateSelect = (day: number) => {
    const selectedDate = fromJalali(currentMonth.year, currentMonth.month, day);
    if (!isRange) {
      setTempDate(selectedDate);
      onChange(selectedDate);
      setShowPicker(false);
    } else {
      if (!tempRangeFrom || (tempRangeFrom && tempRangeTo)) {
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
    const days: React.ReactElement[] = [];
    for (let i = 0; i < startOffset; i++) days.push(<div key={`empty-${i}`} className="w-8 h-8" />);
    for (let d = 1; d <= daysInMonth; d++) {
      const date = fromJalali(currentMonth.year, currentMonth.month, d);
      const isSelected = !isRange && tempDate && date.toDateString() === tempDate.toDateString();
      const isInRange = isRange && tempRangeFrom && tempRangeTo && date >= tempRangeFrom && date <= tempRangeTo;
      const isFrom = isRange && tempRangeFrom && date.toDateString() === tempRangeFrom.toDateString();
      const isTo = isRange && tempRangeTo && date.toDateString() === tempRangeTo.toDateString();
      days.push(
        <button
          key={d} onClick={() => handleDateSelect(d)}
          className={`w-8 h-8 rounded-full text-sm transition-colors ${
            isSelected || isFrom || isTo
              ? 'text-white font-semibold shadow-sm shadow-amber-500/40'
              : isInRange
              ? 'bg-amber-100 dark:bg-amber-900/50'
              : 'hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          {toPersianDigits(d)}
        </button>
      );
    }
    return days;
  };

  const goPrevMonth = () => {
    let newMonth = currentMonth.month - 1;
    let newYear = currentMonth.year;
    if (newMonth < 1) { newMonth = 12; newYear--; }
    setCurrentMonth({ year: newYear, month: newMonth });
  };
  const goNextMonth = () => {
    let newMonth = currentMonth.month + 1;
    let newYear = currentMonth.year;
    if (newMonth > 12) { newMonth = 1; newYear++; }
    setCurrentMonth({ year: newYear, month: newMonth });
  };

  const displayValue = () => {
    if (!isRange) return value ? formatJalali(value) : placeholder || (isFa ? 'انتخاب تاریخ' : 'Select date');
    if (fromValue && toValue) return `${formatJalali(fromValue)} - ${formatJalali(toValue)}`;
    if (fromValue) return `${formatJalali(fromValue)} - ?`;
    return placeholder || (isFa ? 'بازه تاریخ' : 'Date range');
  };

  return (
    <div className="relative" ref={pickerRef}>
      <button
        type="button" onClick={() => setShowPicker(!showPicker)}
        className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm flex items-center justify-between hover:bg-slate-50"
      >
        <span className="truncate text-slate-600 dark:text-slate-300">{displayValue()}</span>
        <Calendar className="w-4 h-4 text-slate-400" />
      </button>
      {showPicker && (
        <div className="absolute z-[9999999] mt-1 w-72 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 p-3">
          <div className="flex justify-between items-center mb-3">
            <button onClick={goPrevMonth} className="p-1 rounded hover:bg-slate-100">&lt;</button>
            <span className="font-medium">
              {JALALI_MONTHS[currentMonth.month - 1]} {toPersianDigits(currentMonth.year)}
            </span>
            <button onClick={goNextMonth} className="p-1 rounded hover:bg-slate-100">&gt;</button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs text-slate-500 mb-2">
            {['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'].map((d, i) => (<div key={i}>{d}</div>))}
          </div>
          <div className="grid grid-cols-7 gap-1">{renderCalendar()}</div>
          {isRange && tempRangeFrom && !tempRangeTo && (
            <div className="text-xs text-center mt-2 text-[var(--accent)]">انتخاب تاریخ پایان</div>
          )}
          <button
            onClick={() => {
              setTempDate(null); setTempRangeFrom(null); setTempRangeTo(null);
              if (!isRange) onChange(null); else onRangeChange?.(null, null);
              setShowPicker(false);
            }}
            className="mt-3 w-full text-xs text-red-500 hover:text-red-700"
          >
            {isFa ? 'پاک کردن' : 'Clear'}
          </button>
        </div>
      )}
    </div>
  );
}

// ============================================================
// MultiSelect - PORTAL VERSION (fixes dropdown being clipped by
// overflow-hidden ancestors — this is why "Add field" used to show
// nothing to click on; the panel now renders into document.body and
// is positioned with fixed coordinates, so no parent's overflow can
// hide it. A small search box was also added for quicker filtering
// when there are many columns.)
//
// Restyle pass: the trigger button now uses theme CSS variables
// (--card-bg / --foreground / --card-border) instead of hardcoded
// slate/white colors so it matches the site theme in light & dark
// mode, plus a soft shadow for better visual separation. A new
// `variant="inline-trigger"` renders as a small chip-style "+ Add"
// button instead of a full-width input — meant to sit inline next
// to the SortableItem chips inside the same field box.
// ============================================================
interface MultiSelectProps {
  options: { value: string; label: string }[];
  selected: string[];
  onChange: (selected: string[]) => void;
  placeholder: string;
  isFa: boolean;
  label?: string;
  variant?: 'default' | 'inline-trigger';
}
export function MultiSelect({ options, selected, onChange, placeholder, isFa, label, variant = 'default' }: MultiSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [pos, setPos] = useState<{ top: number; bottom: number; left: number; width: number; openUp: boolean } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const recalcPosition = useCallback(() => {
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
      openUp,
    });
  }, []);

  // باز شدن: محاسبه موقعیت و فوکوس روی جستجو
  useEffect(() => {
    if (!open) { setQuery(''); return; }
    recalcPosition();
    const onReposition = () => recalcPosition();
    window.addEventListener('resize', onReposition);
    window.addEventListener('scroll', onReposition, true);
    const focusTimer = setTimeout(() => searchRef.current?.focus(), 30);
    return () => {
      window.removeEventListener('resize', onReposition);
      window.removeEventListener('scroll', onReposition, true);
      clearTimeout(focusTimer);
    };
  }, [open, recalcPosition]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        dropdownRef.current &&
        !dropdownRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    // تأخیر کوتاه برای جلوگیری از بسته شدن فوری
    const timeoutId = setTimeout(() => {
      document.addEventListener('mousedown', handleClickOutside);
    }, 0);
    return () => {
      clearTimeout(timeoutId);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const filteredOptions = useMemo(() => {
    if (!query.trim()) return options;
    const q = query.trim().toLowerCase();
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, query]);

  const toggleOption = useCallback(
    (value: string) => {
      if (selected.includes(value)) {
        onChange(selected.filter((v) => v !== value));
      } else {
        onChange([...selected, value]);
      }
    },
    [selected, onChange]
  );

  const handleSelectAll = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const visibleValues = filteredOptions.map((o) => o.value);
      onChange(Array.from(new Set([...selected, ...visibleValues])));
    },
    [filteredOptions, selected, onChange]
  );

  const handleClearAll = useCallback(
    (e: React.MouseEvent) => {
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

  const handleCheckboxClick = useCallback(
    (e: React.MouseEvent, value: string) => {
      e.preventDefault();
      e.stopPropagation();
      toggleOption(value);
    },
    [toggleOption]
  );

  const selectedLabels = selected.map((v) => options.find((o) => o.value === v)?.label || v);
  const displayText = selectedLabels.length > 0 ? selectedLabels.join('، ') : placeholder;

  const dropdown = open && pos && (
    <div
      ref={dropdownRef}
      dir={isFa ? 'rtl' : 'ltr'}
      className="rounded-lg shadow-2xl flex flex-col border"
      style={{
        position: 'fixed',
        top: pos.openUp ? undefined : pos.top,
        bottom: pos.openUp ? pos.bottom : undefined,
        left: pos.left,
        width: Math.max(pos.width, 220),
        maxHeight: 280,
        zIndex: 2147483000,
        backgroundColor: 'var(--card-bg)',
        borderColor: 'var(--card-border)',
        boxShadow: '0 20px 48px -16px rgba(0,0,0,0.35)',
      }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div className="p-2 border-b shrink-0" style={{ borderBottomColor: 'var(--card-border)' }}>
        <div className="relative mb-2">
          <Search className={`absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 ${isFa ? 'right-2' : 'left-2'}`} style={{ color: 'var(--text-tertiary)' }} />
          <input
            ref={searchRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onClick={(e) => e.stopPropagation()}
            placeholder={isFa ? 'جستجوی فیلد...' : 'Search fields...'}
            className={`w-full h-8 rounded-md border text-xs focus:ring-2 focus:ring-[var(--accent)] outline-none ${isFa ? 'pr-7 pl-2' : 'pl-7 pr-2'}`}
            style={{ borderColor: 'var(--card-border)', backgroundColor: 'var(--card-bg)', color: 'var(--foreground)' }}
          />
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleSelectAll}
            className="text-xs px-2 py-1 rounded transition-colors"
            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
          >
            {isFa ? 'انتخاب همه' : 'Select All'}
          </button>
          <button
            type="button"
            onClick={handleClearAll}
            className="text-xs px-2 py-1 rounded transition-colors"
            style={{ backgroundColor: 'var(--hover-bg)', color: 'var(--text-secondary)' }}
          >
            {isFa ? 'حذف همه' : 'Clear All'}
          </button>
        </div>
      </div>
      <div className="overflow-auto">
        {filteredOptions.length === 0 ? (
          <div className="px-3 py-3 text-sm text-center" style={{ color: 'var(--text-tertiary)' }}>
            {options.length === 0
              ? (isFa ? 'گزینه‌ای موجود نیست' : 'No options')
              : (isFa ? 'نتیجه‌ای یافت نشد' : 'No matches')}
          </div>
        ) : (
          filteredOptions.map((opt) => {
            const isChecked = selected.includes(opt.value);
            return (
              <div
                key={opt.value}
                className="flex items-center gap-2 px-3 py-2 cursor-pointer text-sm transition-colors"
                style={{
                  backgroundColor: isChecked ? 'var(--accent-soft)' : 'transparent',
                  color: isChecked ? 'var(--accent)' : 'var(--foreground)',
                  fontWeight: isChecked ? 600 : 400,
                }}
                onMouseEnter={(e) => { if (!isChecked) e.currentTarget.style.backgroundColor = 'var(--hover-bg)'; }}
                onMouseLeave={(e) => { if (!isChecked) e.currentTarget.style.backgroundColor = 'transparent'; }}
                onClick={(e) => handleCheckboxClick(e, opt.value)}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => {}}
                  onClick={(e) => e.stopPropagation()}
                  className="w-4 h-4 rounded accent-[var(--accent)] pointer-events-none shrink-0"
                />
                <span className="truncate">{opt.label}</span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  return (
    <div className={variant === 'inline-trigger' ? 'inline-block relative' : 'relative'} ref={containerRef}>
      {label && <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>{label}</label>}
      {variant === 'inline-trigger' ? (
        <button
          ref={buttonRef}
          type="button"
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen((v) => !v); }}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-sm font-medium border border-dashed transition-colors"
          style={{
            borderColor: 'var(--card-border)',
            color: 'var(--text-secondary)',
            backgroundColor: open ? 'var(--hover-bg)' : 'transparent',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'var(--hover-bg)'; }}
          onMouseLeave={(e) => { if (!open) e.currentTarget.style.backgroundColor = 'transparent'; }}
        >
          <Plus className="w-3.5 h-3.5" />
          {placeholder}
        </button>
      ) : (
        <button
          ref={buttonRef}
          type="button"
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen((v) => !v); }}
          className="w-full h-9 px-3 rounded-lg border text-sm flex items-center justify-between transition-colors focus:ring-2 focus:ring-[var(--accent)] outline-none"
          style={{
            borderColor: 'var(--card-border)',
            backgroundColor: 'var(--card-bg)',
            color: 'var(--foreground)',
            boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'var(--hover-bg)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'var(--card-bg)'; }}
        >
          <span className="truncate" style={{ color: 'var(--foreground)' }}>{displayText}</span>
          <ChevronDown className={`w-4 h-4 transition-transform shrink-0 ml-1 ${open ? 'rotate-180' : ''}`} style={{ color: 'var(--text-tertiary)' }} />
        </button>
      )}
      {dropdown && typeof document !== 'undefined' ? createPortal(dropdown, document.body) : null}
    </div>
  );
}

// ============================================================
// PivotPagination
// ============================================================
interface PivotPaginationProps {
  total: number; page: number; pageSize: number;
  onPageChange: (page: number) => void; onPageSizeChange: (size: number) => void;
  isFa: boolean;
}
export function PivotPagination({ total, page, pageSize, onPageChange, onPageSizeChange, isFa }: PivotPaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const pageSizes = [20, 50, 100, 200, 500];
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <div className="flex items-center gap-0.5">
        <button disabled={page === 1} onClick={() => onPageChange(1)}
          className="w-7 h-7 flex items-center justify-center rounded border border-slate-200 dark:border-slate-700 text-xs disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">«</button>
        <button disabled={page === 1} onClick={() => onPageChange(page - 1)}
          className="w-7 h-7 flex items-center justify-center rounded border border-slate-200 dark:border-slate-700 text-xs disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">‹</button>
        <span className="text-xs text-slate-500 px-2 min-w-[70px] text-center">
          {isFa ? `${toPersianDigits(page)} / ${toPersianDigits(totalPages)}` : `${page} / ${totalPages}`}
        </span>
        <button disabled={page === totalPages} onClick={() => onPageChange(page + 1)}
          className="w-7 h-7 flex items-center justify-center rounded border border-slate-200 dark:border-slate-700 text-xs disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">›</button>
        <button disabled={page === totalPages} onClick={() => onPageChange(totalPages)}
          className="w-7 h-7 flex items-center justify-center rounded border border-slate-200 dark:border-slate-700 text-xs disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">»</button>
      </div>
      <select
        value={pageSize}
        onChange={(e) => { onPageSizeChange(Number(e.target.value)); onPageChange(1); }}
        className="h-7 px-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs focus:ring-2 focus:ring-[var(--accent)] outline-none"
      >
        {pageSizes.map((s) => (
          <option key={s} value={s}>{isFa ? toPersianDigits(s) : s} {isFa ? 'ردیف' : 'rows'}</option>
        ))}
      </select>
    </div>
  );
}

// ============================================================
// SelectionAggregationStatusPanel
// ============================================================
// interface SelectionAggregationStatusPanelProps { metrics: SelectionAggregationMetrics; isFa: boolean; }
// export function SelectionAggregationStatusPanel({ metrics, isFa }: SelectionAggregationStatusPanelProps) {
//   const formatNumber = (num: number | null): string => {
//     if (num === null) return '—';
//     const rounded = Math.round(num);
//     return isFa ? toPersianDigits(rounded.toLocaleString('en-US')) : rounded.toLocaleString('en-US');
//   };
//   if (metrics.totalCells === 0) {
//     return (
//       <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs text-slate-400">
//         {isFa ? '⬡ سلولی انتخاب نشده — برای مشاهده آمار، محدوده‌ای را انتخاب کنید' : '⬡ No cells selected — select a range to see aggregation'}
//       </div>
//     );
//   }
//   const items: { label: string; value: string; color: string }[] = [
//     { label: isFa ? 'سلول‌های انتخاب شده' : 'Selected cells', value: formatNumber(metrics.totalCells), color: '#64748b' },
//     { label: isFa ? 'مقادیر عددی' : 'Numeric count', value: formatNumber(metrics.numericCount), color: '#8b5cf6' },
//   ];
//   if (metrics.sum !== null) {
//     items.push(
//       { label: isFa ? 'جمع' : 'Sum', value: formatNumber(metrics.sum), color: '#10b981' },
//       { label: isFa ? 'میانگین' : 'Avg', value: formatNumber(metrics.avg), color: '#f59e0b' },
//       { label: isFa ? 'کمینه' : 'Min', value: formatNumber(metrics.min), color: '#3b82f6' },
//       { label: isFa ? 'بیشینه' : 'Max', value: formatNumber(metrics.max), color: '#ef4444' }
//     );
//   }
//   return (
//     <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-2 flex items-center gap-5 flex-wrap text-xs">
//       <span className="font-bold text-[var(--accent)] dark:text-amber-400">{isFa ? '📊 انتخاب:' : '📊 Selection:'}</span>
//       {items.map((item) => (
//         <span key={item.label} className="text-slate-600 dark:text-slate-300">
//           {item.label}: <strong style={{ color: item.color }}>{item.value}</strong>
//         </span>
//       ))}
//     </div>
//   );
// }

// ============================================================
// DetailModal - FIXED: AgGrid با ارتفاع واقعی، نه فقط max-height
// (دلیل اصلی باگ «فقط pagination نشون میداد»: کانتینر در حالت غیر
// تمام‌صفحه فقط max-h داشت، نه height واقعی، پس height:100% گرید به
// صفر resolve میشد. حالا h-[85vh] ارتفاع واقعی میده.)
// ============================================================
interface DetailModalProps<T> {
  show: boolean;
  data: T[];
  columns: ColDef[];
  title: string;
  isFa: boolean;
  onClose: () => void;
}
function DetailModal<T>({ show, data, columns, title, isFa, onClose }: DetailModalProps<T>) {
  const [gridReady, setGridReady] = useState(false);
  const [quickFilter, setQuickFilter] = useState('');
  const gridRef = useRef<AgGridReact<T>>(null);
  const detailGridContainerRef = useRef<HTMLDivElement>(null);
  const localeText = useMemo(() => (isFa ? getPersianLocaleText() : undefined), [isFa]);

  // ریست کردن state وقتی مدال باز میشه
  useEffect(() => {
    if (show) {
      setGridReady(false);
      setQuickFilter('');
      // تأخیر کوتاه برای اینکه container اندازه بگیره
      const timer = setTimeout(() => setGridReady(true), 50);
      return () => clearTimeout(timer);
    }
  }, [show]);

  useEffect(() => {
    if (gridReady && gridRef.current?.api) {
      const timer = setTimeout(() => {
        scheduleAutoFitGridColumns(gridRef.current?.api, { container: detailGridContainerRef.current, delayMs: 180, reason: 'detail', measureContent: false, stretchToFill: true });
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [gridReady]);

  // اگر اندازه پنجره مرورگر تغییر کرد هم گرید را دوباره اندازه بده
  useEffect(() => {
    if (!gridReady) return;
    const onResize = () => scheduleAutoFitGridColumns(gridRef.current?.api, { container: detailGridContainerRef.current, delayMs: 180, reason: 'detail', measureContent: false, stretchToFill: true });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [gridReady]);

  const handleExportCsv = useCallback(() => {
    gridRef.current?.api?.exportDataAsCsv({ fileName: `detail-${Date.now()}.csv` });
  }, []);

  if (!show) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-[9999999] flex items-center justify-center bg-black/60 p-3"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.96, y: 18 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.96, y: 18 }}
          className="ag-grid-table-detail-modal flex h-[82vh] max-h-[820px] w-[min(94vw,1280px)] flex-col overflow-hidden rounded-2xl border shadow-2xl"
          style={{
            backgroundColor: 'var(--ag-grid-table-theme-surface, var(--card-bg))',
            color: 'var(--ag-grid-table-theme-text, var(--foreground))',
            borderColor: 'var(--ag-grid-table-theme-border, var(--card-border))',
            boxShadow: '0 28px 90px -42px var(--accent-glow)',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div
            className="flex items-center justify-between gap-3 border-b p-4 shrink-0"
            style={{
              borderBottomColor: 'var(--ag-grid-table-theme-border, var(--card-border))',
              background: 'linear-gradient(135deg, var(--ag-grid-table-theme-surface, var(--card-bg)), var(--ag-grid-table-theme-muted-surface, var(--hover-bg)))',
            }}
          >
            <div className="min-w-0 flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-lg" style={{ background: 'var(--accent-gradient, var(--accent))' }}>
                <Table2 className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h3 className="truncate text-base font-black" style={{ color: 'var(--ag-grid-table-theme-text, var(--foreground))' }}>{title}</h3>
                {data.length > 0 && (
                  <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {isFa ? `${toPersianDigits(data.length)} ردیف جزئیات` : `${data.length} detail rows`}
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {data.length > 0 && (
                <>
                  <div className="relative hidden sm:block">
                    <Search className={`absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 ${isFa ? 'right-2' : 'left-2'}`} />
                    <input
                      type="text"
                      value={quickFilter}
                      onChange={(e) => setQuickFilter(e.target.value)}
                      placeholder={isFa ? 'جستجو در جزئیات...' : 'Search details...'}
                      className={`ag-grid-table-search-ring h-8 w-56 rounded-lg border text-xs outline-none focus:ring-2 focus:ring-[var(--accent)] ${isFa ? 'pr-8 pl-3' : 'pl-8 pr-3'}`}
                      style={{ borderColor: 'var(--ag-grid-table-theme-border, var(--card-border))', backgroundColor: 'var(--ag-grid-table-theme-surface, var(--card-bg))', color: 'var(--ag-grid-table-theme-text, var(--foreground))' }}
                    />
                  </div>
                  <button
                    onClick={handleExportCsv}
                    className="rounded-xl border px-3 py-2 text-xs font-bold transition-colors"
                    style={{ borderColor: 'var(--ag-grid-table-theme-border, var(--card-border))', color: 'var(--ag-grid-table-theme-muted-text, var(--text-secondary))', backgroundColor: 'var(--ag-grid-table-theme-surface, var(--card-bg))' }}
                    title={isFa ? 'خروجی CSV از جزئیات' : 'Export details as CSV'}
                  >
                    <Download className="h-4 w-4 text-[var(--accent)]" />
                  </button>
                </>
              )}
              <button onClick={onClose} className="inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition-colors" style={{ borderColor: 'rgba(239,68,68,0.28)', color: 'var(--danger)', backgroundColor: 'rgba(239,68,68,0.08)' }}>
                <X className="w-4 h-4" />
                {isFa ? 'خروج' : 'Exit'}
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-hidden p-4 min-h-0">
            {data.length === 0 ? (
              <p className="text-center text-slate-500 py-8">{isFa ? 'هیچ داده‌ای یافت نشد' : 'No data found'}</p>
            ) : gridReady ? (
              <div
                ref={detailGridContainerRef}
                className="ag-theme-alpine-custom ag-grid-table-detail-grid-shell h-full w-full rounded-2xl border"
                style={{ minHeight: '320px', height: '100%', borderColor: 'var(--ag-grid-table-theme-border, var(--card-border))', backgroundColor: 'var(--ag-grid-table-theme-surface, var(--card-bg))' }}
              >
                <AgGridReact<T>
                  ref={gridRef}
                  rowData={data}
                  columnDefs={columns}
                  headerHeight={48}
                  rowHeight={46}
                  defaultColDef={{
                    sortable: true,
                    resizable: true,
                    filter: true,
                    floatingFilter: false,
                    minWidth: 150,
                  }}
                  pagination
                  paginationPageSize={25}
                  paginationPageSizeSelector={[25, 50, 100, 250]}
                  enableRtl={isFa}
                  localeText={localeText}
                  animateRows={false}
                  rowSelection="multiple"
                  enableRangeSelection
                  sideBar={false as any}
                  quickFilterText={quickFilter}
                  onGridReady={(params) => {
                    scheduleAutoFitGridColumns(params.api, { container: detailGridContainerRef.current, delayMs: 220, reason: 'detail', measureContent: false, stretchToFill: true });
                  }}
                  onFirstDataRendered={(params) => scheduleAutoFitGridColumns(params.api, { container: detailGridContainerRef.current, delayMs: 260, reason: 'detail', measureContent: false, stretchToFill: true })}
                  onGridSizeChanged={(params) => scheduleAutoFitGridColumns(params.api, { container: detailGridContainerRef.current, delayMs: 320, reason: 'resize', measureContent: false, stretchToFill: true })}
                />
              </div>
            ) : (
              <div className="flex items-center justify-center h-full">
                <Loader2 className="w-8 h-8 text-[var(--accent)] animate-spin" />
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// ============================================================
// PivotView - FIXED VERSION
// ============================================================
interface PivotViewProps<T> {
  data: T[];
  columns: AGGridColumn<T>[];
  isFa: boolean;
  title?: string;
  dataVersion?: string | number;
  pivotComputeMode?: PivotComputeMode;
  pivotAsyncThresholdRows?: number;
  pivotAsyncThresholdCells?: number;
  pivotWorkerFactory?: () => Worker | null | undefined;
  showPivotAsyncWarnings?: boolean;
  onPivotAsyncWarnings?: (warnings: PivotAsyncWarning[]) => void;
  onPivotComputeStatusChange?: (status: PivotComputeStatus, meta?: Record<string, unknown>) => void;
  pivotServerSideMode?: PivotServerSideMode;
  pivotServerSideAdapter?: PivotServerSideAdapter;
  pivotServerSideThresholdRows?: number;
  pivotServerSideThresholdCells?: number;
  showPivotServerSideWarnings?: boolean;
  onPivotServerSideWarnings?: (warnings: PivotServerSideWarning[]) => void;
  onClose: () => void;
}
export function PivotView<T>({
  data, columns, isFa, title, dataVersion,
  pivotComputeMode = 'auto',
  pivotAsyncThresholdRows = 5000, pivotAsyncThresholdCells = 25000,
  pivotWorkerFactory, showPivotAsyncWarnings = true,
  onPivotAsyncWarnings, onPivotComputeStatusChange,
  pivotServerSideMode = 'off', pivotServerSideAdapter,
  pivotServerSideThresholdRows = 100000, pivotServerSideThresholdCells = 250000,
  showPivotServerSideWarnings = true, onPivotServerSideWarnings,
  onClose,
}: PivotViewProps<T>) {
  // ------------------------------------------------------------
  // State
  // ------------------------------------------------------------
  const allColumnOptions = useMemo(
    () => columns.map((c) => ({ value: c.field as string, label: c.headerName })),
    [columns]
  );
  const numericCols = useMemo(
    () => columns.filter(
      (c) => c.fieldType === 'number' || data.some((row) => typeof (row as any)?.[c.field] === 'number')
    ),
    [columns, data]
  );
  const defaultRowField = allColumnOptions[0]?.value || '';
  const defaultColField = allColumnOptions[1]?.value || allColumnOptions[0]?.value || '';

  const [rowFields, setRowFields] = useState<string[]>(defaultRowField ? [defaultRowField] : []);
  const [colFields, setColFields] = useState<string[]>(defaultColField ? [defaultColField] : []);
  const [valueField, setValueField] = useState<string>((numericCols[0]?.field as string) || '');
  const [aggFn, setAggFn] = useState<PivotConfig['aggFn']>('sum');
  const [showRowTotals, setShowRowTotals] = useState(true);
  const [showColTotals, setShowColTotals] = useState(true);
  const [compactView, setCompactView] = useState(false);
  const [heatmap, setHeatmap] = useState(true);
  const [showDisplayOptionsPanel, setShowDisplayOptionsPanel] = useState(false);
  const [rowSearch, setRowSearch] = useState('');
  const [colSearch, setColSearch] = useState('');
  const [pivotPage, setPivotPage] = useState(1);
  const [pivotPageSize, setPivotPageSize] = useState(50);
  const [isPending, startTransition] = useTransition();
  const deferredRowSearch = useDeferredValue(rowSearch);
  const deferredColSearch = useDeferredValue(colSearch);

  const [detailData, setDetailData] = useState<T[]>([]);
  const [showDetailGrid, setShowDetailGrid] = useState(false);
  const [detailCellInfo, setDetailCellInfo] = useState<{ rowKey: string; colKey: string } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [rawResult, setRawResult] = useState<PivotResult | null>(null);
  const [pivotComputeStatus, setPivotComputeStatus] = useState<PivotComputeStatus>('idle');
  const [pivotComputeMeta, setPivotComputeMeta] = useState<Record<string, unknown> | null>(null);
  const [pivotAsyncWarnings, setPivotAsyncWarnings] = useState<PivotAsyncWarning[]>([]);
  const [pivotServerSideWarnings, setPivotServerSideWarnings] = useState<PivotServerSideWarning[]>([]);
  const [showSettings, setShowSettings] = useState(true);
  const [isCopied, setIsCopied] = useState(false);
  const [readingMode, setReadingMode] = useState(false);

  // انتخاب محدوده سلول (مثل اکسل) — کلیک+کشیدن روی سلول‌ها برای دیدن
  // جمع/میانگین/کمینه/بیشینه محدوده انتخاب‌شده
  const [selStart, setSelStart] = useState<{ r: number; c: number } | null>(null);
  const [selEnd, setSelEnd] = useState<{ r: number; c: number } | null>(null);
  const [isSelecting, setIsSelecting] = useState(false);

  // Presets
  const [presets, setPresets] = useState<Record<string, any>>(() => {
    try {
      const saved = localStorage.getItem('pivotPresets');
      return saved ? JSON.parse(saved) : {};
    } catch { return {}; }
  });
  const [presetName, setPresetName] = useState('');
  const [showPresetSave, setShowPresetSave] = useState(false);

  // Undo/Redo
  const [history, setHistory] = useState<any[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const rowSearchRef = useRef<HTMLInputElement>(null);
  const colSearchRef = useRef<HTMLInputElement>(null);
  const pivotGridContainerRef = useRef<HTMLDivElement>(null);
  const pivotLocaleText = useMemo(() => (isFa ? getPersianLocaleText() : undefined), [isFa]);

  // ------------------------------------------------------------
  // Helpers
  // ------------------------------------------------------------
  const showNotice = useCallback((message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(null), 2400);
  }, []);

  const config = useMemo<PivotConfig>(
    () => ({ rowFields, colFields, valueField, aggFn }),
    [rowFields, colFields, valueField, aggFn]
  );

  const detailColumnDefs = useMemo<ColDef[]>(
    () => columns.map((column) => ({
      field: column.field as string,
      headerName: column.headerName,
      minWidth: column.minWidth ?? 120,
      width: column.width,
      flex: column.flex,
      sortable: column.sortable !== false,
      resizable: column.resizable !== false,
      filter: column.filter === 'jalaliDate' ? true : column.filter !== false,
      valueFormatter: column.valueFormatter as any,
    })),
    [columns]
  );

  // ------------------------------------------------------------
  // Pivot Compute Logic
  // ------------------------------------------------------------
  useEffect(() => {
    if (!config.rowFields.length || !config.colFields.length || !config.valueField) {
      setRawResult(null);
      setPivotComputeStatus('idle');
      setPivotAsyncWarnings([]);
      setPivotServerSideWarnings([]);
      return;
    }

    const estimatedServerSideCells = estimatePivotServerSideCells(data, config);
    const baseServerSideWarnings = validatePivotServerSideReadiness({
      mode: pivotServerSideMode,
      hasAdapter: Boolean(pivotServerSideAdapter),
      sourceRows: data.length,
      estimatedCells: estimatedServerSideCells,
      rowFields: config.rowFields, colFields: config.colFields,
      valueField: config.valueField, aggregation: config.aggFn,
      thresholdRows: pivotServerSideThresholdRows,
      thresholdCells: pivotServerSideThresholdCells,
    });
    setPivotServerSideWarnings(baseServerSideWarnings);
    onPivotServerSideWarnings?.(baseServerSideWarnings);

    const cacheKey = getPivotCacheKey(data, config, showRowTotals, showColTotals, dataVersion);
    const cached = pivotCache.get(cacheKey);
    if (cached) {
      const cachedWarnings = validatePivotAsyncReadiness({
        rows: data.length,
        rowGroups: cached.metrics?.rowGroups,
        columnGroups: cached.metrics?.columnGroups,
        estimatedCells: cached.metrics?.cells,
        mode: pivotComputeMode,
        workerSupported: Boolean(pivotWorkerFactory) || isPivotWorkerSupported(),
        aggregation: config.aggFn,
      });
      setRawResult(cached);
      setPivotAsyncWarnings(cachedWarnings);
      onPivotAsyncWarnings?.(cachedWarnings);
      setPivotComputeStatus('completed');
      setPivotComputeMeta({ strategy: 'cache', rows: data.length, durationMs: 0 });
      return;
    }

    const abortController = typeof AbortController !== 'undefined' ? new AbortController() : null;
    let active = true;
    setRawResult(null);
    setPivotComputeStatus('queued');
    setPivotComputeMeta({ rows: data.length });

    const runServerSidePivot =
      pivotServerSideAdapter &&
      shouldUseServerSidePivot({
        mode: pivotServerSideMode, hasAdapter: true,
        sourceRows: data.length, estimatedCells: estimatedServerSideCells,
        thresholdRows: pivotServerSideThresholdRows,
        thresholdCells: pivotServerSideThresholdCells,
      });

    if (runServerSidePivot) {
      setPivotComputeStatus('running');
      setPivotComputeMeta({
        strategy: 'server-side Pivot', rows: data.length,
        estimatedCells: estimatedServerSideCells,
      });
      const query = createPivotServerSideQuery(config, {
        showRowTotals, showColTotals, rowCountHint: data.length,
        estimatedCellCount: estimatedServerSideCells, dataVersion,
        locale: isFa ? 'fa' : 'en',
      });
      pivotServerSideAdapter(query, abortController?.signal)
        .then((response) => {
          if (!active) return;
          const normalized = normalizePivotServerSideResponse(response);
          const resultWarnings = validatePivotServerSideResult(normalized.result);
          const allServerWarnings = [...baseServerSideWarnings, ...(normalized.warnings ?? []), ...resultWarnings];
          setPivotServerSideWarnings(allServerWarnings);
          onPivotServerSideWarnings?.(allServerWarnings);
          if (resultWarnings.some((warning) => warning.severity === 'error')) {
            setPivotComputeStatus('failed');
            setPivotComputeMeta({ strategy: 'server-side Pivot', warning: 'Invalid server-side Pivot response' });
            setRawResult(null);
            return;
          }
          normalized.result.rowFields = config.rowFields;
          normalized.result.colFields = config.colFields;
          if (pivotCache.size >= 15) pivotCache.delete(pivotCache.keys().next().value!);
          pivotCache.set(cacheKey, normalized.result);
          setRawResult(normalized.result);
          setPivotComputeStatus('completed');
          setPivotComputeMeta({
            strategy: 'server-side Pivot', rows: data.length,
            durationMs: normalized.durationMs ?? 0, source: normalized.source ?? 'api',
          });
        })
        .catch((error) => {
          if (!active) return;
          const message = error instanceof Error ? error.message : String(error);
          const warnings: PivotServerSideWarning[] = [
            ...baseServerSideWarnings,
            { code: 'pivot-server-side-failed', severity: 'error', message },
          ];
          setPivotServerSideWarnings(warnings);
          onPivotServerSideWarnings?.(warnings);
          setPivotComputeStatus('failed');
          setPivotComputeMeta({ strategy: 'server-side Pivot', rows: data.length, warning: message });
          setRawResult(null);
        });
      return () => { active = false; abortController?.abort(); };
    }

    computePivotResultAsync(data, config, showRowTotals, showColTotals, {
      keepDrillDownIndex: true, decimalPlaces: 2,
      mode: pivotComputeMode,
      asyncThresholdRows: pivotAsyncThresholdRows,
      asyncThresholdCells: pivotAsyncThresholdCells,
      workerFactory: pivotWorkerFactory,
      signal: abortController?.signal,
      onStatusChange: (status, meta) => {
        if (!active) return;
        setPivotComputeStatus(status);
        setPivotComputeMeta((meta as Record<string, unknown>) ?? null);
        onPivotComputeStatusChange?.(status, meta as Record<string, unknown> | undefined);
      },
    })
      .then(({ result, warnings }) => {
        if (!active) return;
        const asyncReadinessWarnings = validatePivotAsyncReadiness({
          rows: data.length,
          rowGroups: result?.metrics?.rowGroups,
          columnGroups: result?.metrics?.columnGroups,
          estimatedCells: result?.metrics?.cells,
          mode: pivotComputeMode,
          workerSupported: Boolean(pivotWorkerFactory) || isPivotWorkerSupported(),
          aggregation: config.aggFn,
        });
        const allWarnings = [...warnings, ...asyncReadinessWarnings];
        setPivotAsyncWarnings(allWarnings);
        onPivotAsyncWarnings?.(allWarnings);
        if (result) {
          result.rowFields = config.rowFields;
          result.colFields = config.colFields;
          if (pivotCache.size >= 15) pivotCache.delete(pivotCache.keys().next().value!);
          pivotCache.set(cacheKey, result);
        }
        setRawResult(result);
      })
      .catch((error) => {
        if (!active) return;
        const message = error instanceof Error ? error.message : String(error);
        const warnings: PivotAsyncWarning[] = [{ code: 'pivot-worker-failed', severity: 'error', message }];
        setPivotAsyncWarnings(warnings);
        onPivotAsyncWarnings?.(warnings);
        setPivotComputeStatus('failed');
        setPivotComputeMeta({ rows: data.length, warning: message });
        setRawResult(null);
      });

    return () => { active = false; abortController?.abort(); };
  }, [
    config, data, dataVersion, onPivotAsyncWarnings, onPivotComputeStatusChange,
    pivotAsyncThresholdCells, pivotAsyncThresholdRows, pivotComputeMode,
    pivotWorkerFactory, pivotServerSideAdapter, pivotServerSideMode,
    pivotServerSideThresholdRows, pivotServerSideThresholdCells,
    onPivotServerSideWarnings, isFa, showColTotals, showRowTotals,
  ]);

  // ------------------------------------------------------------
  // Derived data
  // ------------------------------------------------------------
  const filteredResult = useMemo<PivotResult | null>(() => {
    if (!rawResult) return null;
    if (!deferredRowSearch.trim() && !deferredColSearch.trim()) return rawResult;
    return applyOptimizedPivotSearch(rawResult, deferredRowSearch, deferredColSearch, showRowTotals, showColTotals, 2);
  }, [rawResult, deferredRowSearch, deferredColSearch, showRowTotals, showColTotals]);

  const paginatedResult = useMemo(() => {
    if (!filteredResult) return null;
    const start = (pivotPage - 1) * pivotPageSize;
    const end = start + pivotPageSize;
    return { ...filteredResult, rows: filteredResult.rows.slice(start, end) };
  }, [filteredResult, pivotPage, pivotPageSize]);

  const pivotGridRows = useMemo(() => {
    if (!paginatedResult) return [] as Array<Record<string, unknown>>;
    const rows = paginatedResult.rows.map((row) => {
      const item: Record<string, unknown> = {
        __pivotRowLabel: row.row,
        __pivotRawKey: row.rawKey,
        __pivotRowTotal: row.total,
      };
      row.cells.forEach((cell, index) => {
        item[`__pivotValue_${index}`] = cell;
      });
      return item;
    });
    if (showColTotals && paginatedResult.colTotals.length > 0) {
      const totalRow: Record<string, unknown> = {
        __pivotRowLabel: isFa ? 'جمع کل' : 'Grand total',
        __pivotRawKey: null,
        __pivotRowTotal: showRowTotals ? paginatedResult.grandTotal : undefined,
        __pivotIsColumnTotal: true,
      };
      paginatedResult.colTotals.forEach((cell, index) => {
        totalRow[`__pivotValue_${index}`] = cell;
      });
      rows.push(totalRow);
    }
    return rows;
  }, [isFa, paginatedResult, showColTotals, showRowTotals]);

  const heatmapBounds = useMemo(() => {
    if (!heatmap || !filteredResult) return { min: 0, max: 0 };
    let min = Infinity, max = -Infinity;
    for (const row of filteredResult.rows) {
      for (const cell of row.cells) {
        if (typeof cell === 'number' && cell !== 0) {
          if (cell < min) min = cell;
          if (cell > max) max = cell;
        }
      }
    }
    return { min: min === Infinity ? 0 : min, max: max === -Infinity ? 0 : max };
  }, [heatmap, filteredResult]);

  const fLabel = useCallback(
    (field: string) => columns.find((c) => c.field === field)?.headerName || field,
    [columns]
  );
  const rowHeaderLabel = useMemo(() => rowFields.map(fLabel).join(' / '), [rowFields, fLabel]);

  const pivotGridColumnDefs = useMemo<ColDef[]>(() => {
    if (!paginatedResult) return [];

    const valueColumns: ColDef[] = paginatedResult.colValues.map((columnLabel, index) => ({
      field: `__pivotValue_${index}`,
      headerName: String(columnLabel),
      minWidth: compactView ? 110 : 140,
      width: compactView ? 120 : 160,
      type: 'numericColumn',
      sortable: true,
      resizable: true,
      filter: 'agNumberColumnFilter',
      floatingFilter: false,
      valueFormatter: (params) => formatPivotCellValue(params.value, isFa),
      cellClass: 'ag-grid-table-pivot-value-cell',
      cellStyle: (params) => ({
        cursor: 'pointer',
        justifyContent: 'center',
        fontWeight: 700,
        color: 'var(--ag-foreground-color, var(--foreground))',
        backgroundColor: heatmap && params.value !== 0 && params.value != null && !readingMode
          ? getHeatmapColor(params.value, heatmapBounds.min, heatmapBounds.max)
          : 'transparent',
      }),
    }));

    return [
      {
        field: '__pivotRowLabel',
        headerName: rowHeaderLabel ? `${rowHeaderLabel} / ${colFields.map(fLabel).join(' / ')}` : (isFa ? 'ردیف' : 'Row'),
        pinned: isFa ? 'right' : 'left',
        lockPinned: true,
        minWidth: compactView ? 180 : 240,
        width: compactView ? 220 : 280,
        sortable: true,
        resizable: true,
        filter: 'agTextColumnFilter',
        floatingFilter: true,
        cellStyle: {
          fontWeight: 800,
          color: 'var(--ag-foreground-color, var(--foreground))',
          backgroundColor: 'var(--ag-background-color, var(--card-bg))',
          borderInlineEnd: '1px solid var(--ag-border-color, var(--card-border))',
        },
      },
      ...valueColumns,
      ...(showRowTotals ? [{
        field: '__pivotRowTotal',
        headerName: isFa ? '∑ جمع ردیف' : '∑ Row Total',
        minWidth: compactView ? 120 : 150,
        width: compactView ? 130 : 170,
        type: 'numericColumn',
        sortable: true,
        resizable: true,
        filter: 'agNumberColumnFilter',
        floatingFilter: false,
        valueFormatter: (params: any) => formatPivotCellValue(params.value, isFa),
        cellClass: 'ag-grid-table-pivot-total-cell',
        cellStyle: {
          justifyContent: 'center',
          fontWeight: 900,
          color: 'var(--ag-grid-table-theme-accent, var(--accent))',
          backgroundColor: 'var(--ag-selected-row-background-color, var(--accent-soft))',
          borderInlineStart: '1px solid var(--ag-border-color, rgba(var(--accent-rgb, 99, 102, 241), 0.28))',
        },
      } as ColDef] : []),
    ];
  }, [paginatedResult, compactView, isFa, heatmap, heatmapBounds.min, heatmapBounds.max, readingMode, rowHeaderLabel, colFields, fLabel, showRowTotals]);

  const pivotGridDefaultColDef = useMemo<ColDef>(() => ({
    sortable: true,
    resizable: true,
    filter: true,
    floatingFilter: false,
    minWidth: 140,
    menuTabs: ['filterMenuTab', 'generalMenuTab', 'columnsMenuTab'],
  }), []);

  useEffect(() => { setPivotPage(1); }, [deferredRowSearch, deferredColSearch, rowFields, colFields, valueField, aggFn]);

  // وقتی صفحه، فیلدها یا جستجو تغییر کند، اندیس‌های انتخاب‌شده دیگر معتبر
  // نیستند پس باید پاک شوند
  useEffect(() => {
    setSelStart(null);
    setSelEnd(null);
  }, [pivotPage, pivotPageSize, deferredRowSearch, deferredColSearch, rowFields, colFields, valueField, aggFn]);

  const selectionBounds = useMemo(() => {
    if (!selStart || !selEnd) return null;
    return {
      r0: Math.min(selStart.r, selEnd.r), r1: Math.max(selStart.r, selEnd.r),
      c0: Math.min(selStart.c, selEnd.c), c1: Math.max(selStart.c, selEnd.c),
    };
  }, [selStart, selEnd]);

  // آمار سلول‌های انتخاب‌شده (مثل نوار وضعیت اکسل: جمع/میانگین/کمینه/بیشینه)
  const selectionMetrics = useMemo<SelectionAggregationMetrics | null>(() => {
    if (!selectionBounds || !paginatedResult) return null;
    const { r0, r1, c0, c1 } = selectionBounds;
    let totalCells = 0, numericCount = 0, sum = 0, min = Infinity, max = -Infinity;
    for (let r = r0; r <= r1; r++) {
      const row = paginatedResult.rows[r];
      if (!row) continue;
      for (let c = c0; c <= c1; c++) {
        const cell = row.cells[c];
        if (cell === undefined) continue;
        totalCells++;
        if (typeof cell === 'number' && !isNaN(cell)) {
          numericCount++;
          sum += cell;
          if (cell < min) min = cell;
          if (cell > max) max = cell;
        }
      }
    }
    if (totalCells === 0) return null;
    const hasNumeric = numericCount > 0;
    return {
      totalCells, numericCount,
      sum: hasNumeric ? sum : null,
      avg: hasNumeric ? sum / numericCount : null,
      min: hasNumeric ? min : null,
      max: hasNumeric ? max : null,
    } as SelectionAggregationMetrics;
  }, [selectionBounds, paginatedResult]);

  // ------------------------------------------------------------
  // Advanced Stats
  // ------------------------------------------------------------
  const advancedStats = useMemo(() => {
    if (!filteredResult) return null;
    const allValues: number[] = [];
    for (const row of filteredResult.rows) {
      for (const cell of row.cells) {
        if (typeof cell === 'number' && !isNaN(cell)) allValues.push(cell);
      }
    }
    if (allValues.length === 0) return null;
    const sum = allValues.reduce((a, b) => a + b, 0);
    const avg = sum / allValues.length;
    const sorted = [...allValues].sort((a, b) => a - b);
    const median = sorted.length % 2 === 0
      ? (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
      : sorted[Math.floor(sorted.length / 2)];
    const min = sorted[0];
    const max = sorted[sorted.length - 1];
    const variance = allValues.reduce((a, b) => a + (b - avg) ** 2, 0) / allValues.length;
    const stdDev = Math.sqrt(variance);
    return { sum, avg, median, min, max, variance, stdDev, count: allValues.length };
  }, [filteredResult]);

  // ------------------------------------------------------------
  // Presets
  // ------------------------------------------------------------
  const savePreset = useCallback(() => {
    if (!presetName.trim()) {
      showNotice(isFa ? 'لطفاً نامی برای ذخیره وارد کنید' : 'Please enter a name to save');
      return;
    }
    const preset = {
      rowFields, colFields, valueField, aggFn,
      showRowTotals, showColTotals, compactView, heatmap,
    };
    const newPresets = { ...presets, [presetName]: preset };
    setPresets(newPresets);
    localStorage.setItem('pivotPresets', JSON.stringify(newPresets));
    setPresetName('');
    setShowPresetSave(false);
    showNotice(isFa ? `✅ تنظیمات با نام "${presetName}" ذخیره شد` : `✅ Preset "${presetName}" saved`);
  }, [presetName, presets, rowFields, colFields, valueField, aggFn, showRowTotals, showColTotals, compactView, heatmap, isFa, showNotice]);

  const loadPreset = useCallback(
    (name: string) => {
      const preset = presets[name];
      if (!preset) return;
      setRowFields(preset.rowFields || []);
      setColFields(preset.colFields || []);
      setValueField(preset.valueField || '');
      setAggFn(preset.aggFn || 'sum');
      setShowRowTotals(preset.showRowTotals !== undefined ? preset.showRowTotals : true);
      setShowColTotals(preset.showColTotals !== undefined ? preset.showColTotals : true);
      setCompactView(preset.compactView || false);
      setHeatmap(preset.heatmap !== undefined ? preset.heatmap : true);
      showNotice(isFa ? `✅ تنظیمات "${name}" بارگذاری شد` : `✅ Preset "${name}" loaded`);
    },
    [presets, isFa, showNotice]
  );

  const deletePreset = useCallback(
    (name: string) => {
      const newPresets = { ...presets };
      delete newPresets[name];
      setPresets(newPresets);
      localStorage.setItem('pivotPresets', JSON.stringify(newPresets));
      showNotice(isFa ? `🗑️ "${name}" حذف شد` : `🗑️ "${name}" deleted`);
    },
    [presets, isFa, showNotice]
  );

  // ------------------------------------------------------------
  // Undo/Redo
  // ------------------------------------------------------------
  const pushHistory = useCallback(() => {
    const state = { rowFields, colFields, valueField, aggFn, showRowTotals, showColTotals, compactView, heatmap };
    setHistory((prev) => {
      const newHistory = prev.slice(0, historyIndex + 1);
      newHistory.push(state);
      if (newHistory.length > 50) newHistory.shift();
      return newHistory;
    });
    setHistoryIndex((prev) => Math.min(prev + 1, 49));
  }, [rowFields, colFields, valueField, aggFn, showRowTotals, showColTotals, compactView, heatmap, historyIndex]);

  const undo = useCallback(() => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      const state = history[newIndex];
      if (state) {
        setRowFields(state.rowFields || []);
        setColFields(state.colFields || []);
        setValueField(state.valueField || '');
        setAggFn(state.aggFn || 'sum');
        setShowRowTotals(state.showRowTotals !== undefined ? state.showRowTotals : true);
        setShowColTotals(state.showColTotals !== undefined ? state.showColTotals : true);
        setCompactView(state.compactView || false);
        setHeatmap(state.heatmap !== undefined ? state.heatmap : true);
        setHistoryIndex(newIndex);
        showNotice(isFa ? '↩️ بازگشت به عقب' : '↩️ Undo');
      }
    }
  }, [history, historyIndex, isFa, showNotice]);

  const redo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      const state = history[newIndex];
      if (state) {
        setRowFields(state.rowFields || []);
        setColFields(state.colFields || []);
        setValueField(state.valueField || '');
        setAggFn(state.aggFn || 'sum');
        setShowRowTotals(state.showRowTotals !== undefined ? state.showRowTotals : true);
        setShowColTotals(state.showColTotals !== undefined ? state.showColTotals : true);
        setCompactView(state.compactView || false);
        setHeatmap(state.heatmap !== undefined ? state.heatmap : true);
        setHistoryIndex(newIndex);
        showNotice(isFa ? '↪️ بازگشت به جلو' : '↪️ Redo');
      }
    }
  }, [history, historyIndex, isFa, showNotice]);

  // ------------------------------------------------------------
  // Handlers
  // ------------------------------------------------------------
  const handleCellClick = useCallback(
    (rowRawKey: string, rawColKey: string, colLabel: string) => {
      const rows = findPivotDrillDownRows(data, rawResult, rowRawKey, rawColKey);
      const rowLabel = rawResult?.rowKeyParts?.[rowRawKey]?.join(' → ') || rowRawKey;
      setDetailData(rows);
      setDetailCellInfo({ rowKey: rowLabel, colKey: colLabel });
      setShowDetailGrid(true);
    },
    [data, rawResult]
  );

  const handlePivotGridCellClick = useCallback((params: any) => {
    const field = params?.colDef?.field as string | undefined;
    if (params?.data?.__pivotIsColumnTotal || !field?.startsWith('__pivotValue_') || !paginatedResult) return;
    const index = Number(field.replace('__pivotValue_', ''));
    if (!Number.isFinite(index)) return;
    const rawColKey = paginatedResult.rawColValues[index];
    const colLabel = paginatedResult.colValues[index];
    if (rawColKey == null || params?.data?.__pivotRawKey == null) return;
    handleCellClick(String(params.data.__pivotRawKey), rawColKey, colLabel);
  }, [paginatedResult, handleCellClick]);

  // شروع انتخاب محدوده با mousedown روی یک سلول
  const beginSelection = useCallback((r: number, c: number) => {
    setIsSelecting(true);
    setSelStart({ r, c });
    setSelEnd({ r, c });
  }, []);

  // گسترش محدوده هنگام کشیدن ماوس روی سلول‌های دیگر
  const extendSelection = useCallback(
    (r: number, c: number) => {
      if (!isSelecting) return;
      setSelEnd((prev) => (prev && prev.r === r && prev.c === c ? prev : { r, c }));
    },
    [isSelecting]
  );

  // پایان انتخاب: اگر فقط روی یک سلول کلیک شده (بدون کشیدن)، جزئیات همان سلول باز شود
  const finishSelection = useCallback(
    (r: number, c: number, rowRawKey: string, rawColKey: string, colLabel: string) => {
      setIsSelecting(false);
      if (selStart && selStart.r === r && selStart.c === c) {
        handleCellClick(rowRawKey, rawColKey, colLabel);
      }
    },
    [selStart, handleCellClick]
  );

  const clearSelection = useCallback(() => {
    setSelStart(null);
    setSelEnd(null);
  }, []);

  // اگر mouseup بیرون از سلول‌ها اتفاق بیفتد هم باید کشیدن متوقف شود
  useEffect(() => {
    if (!isSelecting) return;
    const stopSelecting = () => setIsSelecting(false);
    window.addEventListener('mouseup', stopSelecting);
    return () => window.removeEventListener('mouseup', stopSelecting);
  }, [isSelecting]);

  const resetToDefaults = useCallback(() => {
    pushHistory();
    setRowFields(defaultRowField ? [defaultRowField] : []);
    setColFields(defaultColField ? [defaultColField] : []);
    setValueField((numericCols[0]?.field as string) || '');
    setAggFn('sum');
    setShowRowTotals(true);
    setShowColTotals(true);
    setCompactView(false);
    setHeatmap(true);
    setRowSearch('');
    setColSearch('');
    setPivotPage(1);
    showNotice(isFa ? '✅ تنظیمات بازنشانی شد' : '✅ Settings reset');
  }, [defaultRowField, defaultColField, numericCols, isFa, showNotice, pushHistory]);

  const handleCopyToClipboard = useCallback(async () => {
    if (!filteredResult) return;
    const { headers, rows } = createPivotMatrixRows(
      filteredResult, rowHeaderLabel, showRowTotals, showColTotals,
      isFa ? 'جمع ردیف' : 'Row Total', isFa ? 'جمع ستون' : 'Col Total'
    );
    try {
      await navigator.clipboard.writeText([headers, ...rows].map((r) => r.join('\t')).join('\n'));
      setIsCopied(true);
      showNotice(isFa ? '✅ جدول کپی شد' : '✅ Table copied to clipboard');
      setTimeout(() => setIsCopied(false), 2000);
    } catch { /* silent */ }
  }, [filteredResult, rowHeaderLabel, showRowTotals, showColTotals, isFa, showNotice]);


  const escapePivotPrintHtml = useCallback((value: unknown) => String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\"/g, '&quot;')
    .replace(/'/g, '&#39;'), []);

  const handlePrint = useCallback(() => {
    if (!filteredResult) {
      showNotice(isFa ? 'برای چاپ، ابتدا خروجی Pivot را بسازید.' : 'Create a Pivot result before printing.');
      return;
    }

    const { headers, rows } = createPivotMatrixRows(
      filteredResult, rowHeaderLabel, showRowTotals, showColTotals,
      isFa ? 'جمع ردیف' : 'Row Total', isFa ? 'جمع ستون' : 'Col Total'
    );
    const reportTitle = title || (isFa ? 'گزارش Pivot سفارشی' : 'Custom Pivot Report');
    const generatedAt = new Date().toLocaleString(isFa ? 'fa-IR' : 'en-US');
    const direction = isFa ? 'rtl' : 'ltr';
    const tableHtml = `
      <table>
        <thead><tr>${headers.map((header) => `<th>${escapePivotPrintHtml(header)}</th>`).join('')}</tr></thead>
        <tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${escapePivotPrintHtml(cell)}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>`;
    const html = `<!doctype html>
      <html lang="${isFa ? 'fa' : 'en'}" dir="${direction}">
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
          th, td { border: 1px solid #d1d5db; padding: 8px 10px; text-align: ${isFa ? 'right' : 'left'}; vertical-align: middle; white-space: nowrap; }
          th { background: #f3f4f6; color: #111827; font-weight: 700; }
          tbody tr:nth-child(even) td { background: #f9fafb; }
        </style>
      </head>
      <body>
        <section class="report-header">
          <div>
            <h1>${escapePivotPrintHtml(reportTitle)}</h1>
            <div class="meta">${isFa ? 'گزارش خروجی جدول Pivot' : 'Pivot table output report'}</div>
          </div>
          <div class="meta">${isFa ? 'تاریخ و زمان تولید:' : 'Generated at:'}<br />${escapePivotPrintHtml(generatedAt)}</div>
        </section>
        ${tableHtml}
      </body></html>`;

    const iframe = document.createElement('iframe');
    iframe.setAttribute('title', reportTitle);
    iframe.style.position = 'fixed';
    iframe.style.insetInlineEnd = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.style.opacity = '0';
    document.body.appendChild(iframe);

    const frameWindow = iframe.contentWindow;
    const frameDocument = iframe.contentDocument || frameWindow?.document;
    if (!frameWindow || !frameDocument) {
      iframe.remove();
      showNotice(isFa ? 'آماده‌سازی چاپ ناموفق بود.' : 'Failed to prepare print output.');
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

  // ------------------------------------------------------------
  // Keyboard Shortcuts
  // ------------------------------------------------------------
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        if (e.key === 'Escape' && !showDetailGrid) onClose();
        return;
      }
      if (e.ctrlKey || e.metaKey) {
        switch (e.key.toLowerCase()) {
          case 'c': e.preventDefault(); handleCopyToClipboard(); break;
          case 'e':
            e.preventDefault();
            if (filteredResult) exportPivotResultAsExcelXml(filteredResult, rowHeaderLabel, showRowTotals, showColTotals, isFa, title || 'pivot');
            break;
          case 'r': e.preventDefault(); resetToDefaults(); break;
          case 'f': e.preventDefault(); rowSearchRef.current?.focus(); break;
          case 's': break;
          case 'o':
            e.preventDefault();
            const presetNames = Object.keys(presets);
            if (presetNames.length > 0) loadPreset(presetNames[presetNames.length - 1]);
            break;
          default: break;
        }
        if (e.key === 'Shift' && e.key.toLowerCase() === 'f') {
          e.preventDefault(); colSearchRef.current?.focus();
        }
        if (e.key === 'Shift' && e.key.toLowerCase() === 'c') {
          e.preventDefault();
          if (filteredResult) exportPivotResultAsCsv(filteredResult, rowHeaderLabel, showRowTotals, showColTotals, isFa, title || 'pivot');
        }
        if (e.key === 'Shift' && e.key.toLowerCase() === 'j') {
          e.preventDefault();
          if (filteredResult) exportPivotResultAsJson(filteredResult, rowHeaderLabel, showRowTotals, showColTotals, isFa, title || 'pivot');
        }
      }
      if (e.key === 'Escape') {
        if (selStart) clearSelection();
        else if (showDetailGrid) setShowDetailGrid(false);
        else if (showPresetSave) setShowPresetSave(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    onClose, showDetailGrid, showPresetSave,
    filteredResult, rowHeaderLabel, showRowTotals, showColTotals, isFa, title,
    handleCopyToClipboard, resetToDefaults, loadPreset, presets,
    selStart, clearSelection,
  ]);

  // ------------------------------------------------------------
  // Effects
  // ------------------------------------------------------------
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  useEffect(() => { if (history.length === 0) pushHistory(); }, []);

  // ------------------------------------------------------------
  // Drag & Drop Handlers
  // ------------------------------------------------------------
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  const handleRowDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (active.id !== over?.id) {
      const oldIndex = rowFields.indexOf(active.id as string);
      const newIndex = rowFields.indexOf(over?.id as string);
      if (oldIndex !== -1 && newIndex !== -1) {
        pushHistory();
        setRowFields(arrayMove(rowFields, oldIndex, newIndex));
      }
    }
  };
  const handleColDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (active.id !== over?.id) {
      const oldIndex = colFields.indexOf(active.id as string);
      const newIndex = colFields.indexOf(over?.id as string);
      if (oldIndex !== -1 && newIndex !== -1) {
        pushHistory();
        setColFields(arrayMove(colFields, oldIndex, newIndex));
      }
    }
  };

  // ------------------------------------------------------------
  // Render
  // ------------------------------------------------------------
  const hasConfig = rowFields.length > 0 && colFields.length > 0 && valueField;
  const totalCells = filteredResult ? filteredResult.rows.length * filteredResult.colValues.length : 0;
  const valueFieldLabel = valueField ? fLabel(valueField) : (isFa ? 'انتخاب نشده' : 'Not selected');
  const rowFieldsLabel = rowFields.length > 0 ? rowFields.map(fLabel).join('، ') : (isFa ? 'انتخاب نشده' : 'Not selected');
  const colFieldsLabel = colFields.length > 0 ? colFields.map(fLabel).join('، ') : (isFa ? 'انتخاب نشده' : 'Not selected');
  const aggLabel = useMemo(() => {
    const labels: Record<string, string> = isFa
      ? { sum: 'جمع', count: 'تعداد', avg: 'میانگین', min: 'کمینه', max: 'بیشینه', variance: 'واریانس', stdDev: 'انحراف معیار', median: 'میانه', distinct: 'تعداد یکتا' }
      : { sum: 'Sum', count: 'Count', avg: 'Average', min: 'Minimum', max: 'Maximum', variance: 'Variance', stdDev: 'Standard deviation', median: 'Median', distinct: 'Distinct count' };
    return labels[aggFn] || aggFn;
  }, [aggFn, isFa]);
  const selectedNumericColumn = useMemo(
    () => numericCols.some((column) => String(column.field) === valueField),
    [numericCols, valueField]
  );
  const pivotConfigIssues = useMemo(() => {
    const issues: string[] = [];
    if (rowFields.length === 0) issues.push(isFa ? 'حداقل یک فیلد برای ردیف انتخاب کنید.' : 'Select at least one row field.');
    if (colFields.length === 0) issues.push(isFa ? 'حداقل یک فیلد برای ستون انتخاب کنید.' : 'Select at least one column field.');
    if (!valueField) issues.push(isFa ? 'فیلد مقدار عددی انتخاب نشده است.' : 'No numeric value field is selected.');
    if (valueField && !selectedNumericColumn && aggFn !== 'count' && aggFn !== 'distinct') {
      issues.push(isFa ? 'برای این تابع تجمیع، فیلد مقدار باید عددی باشد.' : 'This aggregation requires a numeric value field.');
    }
    return issues;
  }, [rowFields.length, colFields.length, valueField, selectedNumericColumn, aggFn, isFa]);
  const pivotWarnings = useMemo(
    () => [
      ...validatePivotAnalyticsReadiness(filteredResult?.metrics, aggFn, data.length),
      ...(showPivotAsyncWarnings ? pivotAsyncWarnings : []),
      ...(showPivotServerSideWarnings ? pivotServerSideWarnings : []),
    ],
    [filteredResult?.metrics, aggFn, data.length, pivotAsyncWarnings, pivotServerSideWarnings, showPivotAsyncWarnings, showPivotServerSideWarnings]
  );

  return (
  <>
    {/* MAIN PIVOT MODAL - z-index بسیار بالا */}
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      role="dialog" aria-modal="true"
      aria-label={isFa ? 'Pivot سفارشی' : 'Custom Pivot'}
      className="fixed inset-0 z-[999999] flex items-center justify-center bg-black/55 print:bg-white print:p-0"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        initial={{ scale: 0.98, y: 12 }}
        animate={{ scale: 1, x: 0, y: 0 }}
        exit={{ scale: 0.98, y: 12 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
        className={`ag-grid-table-pivot-workspace ag-grid-table-pivot-redesign flex h-full w-full flex-col overflow-hidden rounded-none shadow-2xl ${readingMode ? 'print:shadow-none' : ''}`}
        style={{
          backgroundColor: 'var(--card-bg)',
          color: 'var(--foreground)',
          borderColor: 'var(--card-border)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div
          className="pivot-chrome-compact ag-grid-table-pivot-header flex items-center justify-between gap-4 border-b px-6 py-4 shrink-0 print:hidden"
          style={{
            borderBottomColor: 'var(--card-border)',
            background: 'linear-gradient(135deg, var(--card-bg), var(--hover-bg))',
          }}
        >
          <div className="flex items-center gap-4">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center shadow-lg" style={{ background: 'var(--accent-gradient, var(--accent))', boxShadow: '0 12px 28px -16px var(--accent-glow)' }}>
              <Table2 className="w-5 h-5" style={{ color: 'var(--accent-foreground, #ffffff)' }} />
            </div>
            <div>
              <h2 className="pivot-title text-lg font-bold flex items-center gap-2" style={{ color: 'var(--foreground)' }}>
                {isFa ? 'Pivot سفارشی' : 'Custom Pivot'}
                {!!title && (
                  <span className="text-sm font-normal" style={{ color: 'var(--text-secondary)' }}>— {title}</span>
                )}
              </h2>
              <div className="pivot-subtitle flex items-center gap-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
                {filteredResult != null && (
                  <>
                    <span>
                      📊 {isFa ? toPersianDigits(filteredResult.rows.length) : filteredResult.rows.length} ×{' '}
                      {isFa ? toPersianDigits(filteredResult.colValues.length) : filteredResult.colValues.length}{' '}
                      {isFa ? 'سلول' : 'cells'}
                    </span>
                    {pivotComputeStatus !== 'idle' && (
                      <span className="flex items-center gap-1">
                        <span className={`w-2 h-2 rounded-full ${
                          pivotComputeStatus === 'completed' ? 'bg-green-500'
                          : pivotComputeStatus === 'running' ? 'bg-yellow-500 animate-pulse'
                          : pivotComputeStatus === 'failed' ? 'bg-red-500'
                          : 'bg-slate-400'
                        }`} />
                        {pivotComputeStatus}
                      </span>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button onClick={() => setShowSettings(!showSettings)}
              className="ag-grid-table-pivot-action p-2 rounded-lg transition-colors"
              style={{
                color: showSettings ? 'var(--accent)' : 'var(--text-secondary)',
                backgroundColor: showSettings ? 'var(--accent-soft)' : 'transparent',
              }}
              title={isFa ? 'تنظیمات' : 'Settings'}>
              <Settings className="w-4 h-4" />
            </button>
            <button onClick={onClose}
              className="ag-grid-table-pivot-action p-2 rounded-lg transition-colors group"
              style={{ color: 'var(--text-secondary)' }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'rgba(239,68,68,0.1)'; e.currentTarget.style.color = 'var(--danger)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = 'var(--text-secondary)'; }}>
              <X className="w-5 h-5 transition-colors" />
            </button>
          </div>
        </div>

        {/* Preset Save Panel */}
        <AnimatePresence>
          {false && showPresetSave && !readingMode && (
            <motion.div
              initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
              className="absolute z-[1000000] mt-16 max-w-[720px] rounded-2xl border shadow-2xl"
              style={{ insetInlineEnd: '1rem', borderColor: 'var(--card-border)', backgroundColor: 'var(--card-bg)', color: 'var(--foreground)' }}
            >
              <div className="pivot-chrome-compact px-4 py-2 flex items-center gap-2 flex-wrap">
                <input type="text" placeholder={isFa ? 'نام تنظیمات...' : 'Preset name...'}
                  value={presetName} onChange={(e) => setPresetName(e.target.value)}
                  className="h-8 px-3 rounded-lg border text-sm focus:ring-2 focus:ring-[var(--accent)] outline-none"
                  style={{ borderColor: 'var(--card-border)', backgroundColor: 'var(--card-bg)', color: 'var(--foreground)' }} />
                <button onClick={savePreset}
                  className="h-8 px-3 rounded-lg text-white font-medium hover:opacity-90 transition-colors text-sm" style={{ backgroundColor: 'var(--accent)' }}>
                  {isFa ? '💾 ذخیره' : '💾 Save'}
                </button>
                <div className="flex gap-1 flex-wrap">
                  {Object.keys(presets).map((name) => (
                    <div key={name} className="flex items-center gap-0.5 rounded-lg overflow-hidden" style={{ backgroundColor: 'var(--card-border)' }}>
                      <button onClick={() => loadPreset(name)}
                        className="px-2 py-1 text-xs transition-colors"
                        style={{ color: 'var(--foreground)' }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--hover-bg)'}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}>
                        {name}
                      </button>
                      <button onClick={() => deletePreset(name)}
                        className="px-1 py-1 text-xs text-red-500 transition-colors"
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(239,68,68,0.2)'}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}>×</button>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* SETTINGS PANEL */}
        <AnimatePresence>
          {showSettings && !readingMode && (
            <motion.div
              initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden border-b"
              style={{ borderBottomColor: 'var(--card-border)', background: 'linear-gradient(135deg, var(--hover-bg), var(--card-bg))' }}
            >
              <div className="ag-grid-table-pivot-builder px-5 py-3 space-y-3">
                <div className="ag-grid-table-pivot-intro hidden rounded-2xl border p-5" style={{ borderColor: 'var(--card-border)', backgroundColor: 'var(--hover-bg)' }}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <LayoutDashboard className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                        <p className="text-base font-bold" style={{ color: 'var(--foreground)' }}>
                          {isFa ? 'مسیر ساخت Pivot' : 'Pivot build flow'}
                        </p>
                      </div>
                      <p className="mt-1 text-xs leading-6" style={{ color: 'var(--text-secondary)' }}>
                        {isFa
                          ? '۱) ردیف‌ها را برای گروه‌بندی انتخاب کنید، ۲) ستون‌ها را برای ساخت ماتریس انتخاب کنید، ۳) مقدار عددی و تابع تجمیع را مشخص کنید، سپس پیش‌نمایش پایین را بررسی کنید.'
                          : '1) Choose row groups, 2) choose matrix columns, 3) choose a numeric value and aggregation, then review the live preview below.'}
                      </p>
                    </div>
                    <div className="grid min-w-[260px] grid-cols-1 gap-1 text-xs sm:grid-cols-2" style={{ color: 'var(--text-secondary)' }}>
                      <span className="rounded-lg px-2 py-1" style={{ backgroundColor: 'var(--hover-bg)' }}>{isFa ? 'ردیف:' : 'Rows:'} <b style={{ color: 'var(--foreground)' }}>{rowFieldsLabel}</b></span>
                      <span className="rounded-lg px-2 py-1" style={{ backgroundColor: 'var(--hover-bg)' }}>{isFa ? 'ستون:' : 'Columns:'} <b style={{ color: 'var(--foreground)' }}>{colFieldsLabel}</b></span>
                      <span className="rounded-lg px-2 py-1" style={{ backgroundColor: 'var(--hover-bg)' }}>{isFa ? 'مقدار:' : 'Value:'} <b style={{ color: 'var(--foreground)' }}>{valueFieldLabel}</b></span>
                      <span className="rounded-lg px-2 py-1" style={{ backgroundColor: 'var(--hover-bg)' }}>{isFa ? 'تجمیع:' : 'Aggregation:'} <b style={{ color: 'var(--foreground)' }}>{aggLabel}</b></span>
                    </div>
                  </div>
                  {pivotConfigIssues.length > 0 && (
                    <div className="mt-3 rounded-xl border p-2.5 text-xs" style={{ borderColor: 'var(--warning)', backgroundColor: 'rgba(245,158,11,0.12)', color: 'var(--warning)' }}>
                      <div className="flex items-start gap-2">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <div className="space-y-1">
                          {pivotConfigIssues.map((issue) => <div key={issue}>• {issue}</div>)}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                <div className="ag-grid-table-pivot-steps grid grid-cols-1 gap-3 xl:grid-cols-5">
                  {/* Row Fields — chips + inline "add" trigger live together
                      inside a single bordered box, instead of two stacked
                      inputs. Background/border/shadow now use theme vars. */}
                  <div>
                    <label className="ag-grid-table-pivot-step-title" style={{ color: 'var(--foreground)' }}>
                      <span className="ag-grid-table-pivot-step-index">۱</span><Rows3 className="h-4 w-4" />
                      {isFa ? 'گروه‌بندی ردیف‌ها' : 'Row grouping'}
                    </label>
                    <p className="ag-grid-table-pivot-step-help" style={{ color: 'var(--text-secondary)' }}>
                      {isFa ? 'ستون‌هایی را انتخاب کنید که ردیف‌های خروجی بر اساس آن‌ها ساخته شوند.' : 'Choose fields that build the output rows.'}
                    </p>
                    <div
                      className="ag-grid-table-pivot-drop-zone rounded-2xl border p-3 transition-shadow"
                      style={{
                        borderColor: 'var(--card-border)',
                        backgroundColor: 'var(--card-bg)',
                        boxShadow: '0 6px 18px -12px rgba(0,0,0,0.28)',
                      }}
                    >
                      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleRowDragEnd}>
                        <SortableContext items={rowFields} strategy={verticalListSortingStrategy}>
                          <div className="flex flex-wrap items-center gap-1.5 min-h-[36px]">
                            {rowFields.length === 0 && (
                              <span className="text-xs px-1" style={{ color: 'var(--text-tertiary)' }}>
                                {isFa ? 'هیچ فیلدی انتخاب نشده' : 'No fields selected'}
                              </span>
                            )}
                            {rowFields.map((field) => {
                              const label = allColumnOptions.find((o) => o.value === field)?.label || field;
                              return (
                                <SortableItem key={field} id={field} label={label}
                                  onRemove={() => { pushHistory(); setRowFields(rowFields.filter((f) => f !== field)); }} />
                              );
                            })}
                            <MultiSelect
                              options={allColumnOptions}
                              selected={rowFields}
                              onChange={(v) => { pushHistory(); setRowFields(v); }}
                              placeholder={isFa ? 'افزودن فیلد' : 'Add field'}
                              isFa={isFa}
                              variant="inline-trigger"
                            />
                          </div>
                        </SortableContext>
                      </DndContext>
                    </div>
                  </div>

                  {/* Column Fields — same unified layout as Row Fields */}
                  <div>
                    <label className="ag-grid-table-pivot-step-title" style={{ color: 'var(--foreground)' }}>
                      <span className="ag-grid-table-pivot-step-index">۲</span><Columns3 className="h-4 w-4" />
                      {isFa ? 'ستون‌های ماتریس' : 'Matrix columns'}
                    </label>
                    <p className="ag-grid-table-pivot-step-help" style={{ color: 'var(--text-secondary)' }}>
                      {isFa ? 'این فیلدها سرستون‌های جدول Pivot را می‌سازند.' : 'These fields create the Pivot table column headers.'}
                    </p>
                    <div
                      className="ag-grid-table-pivot-drop-zone rounded-2xl border p-3 transition-shadow"
                      style={{
                        borderColor: 'var(--card-border)',
                        backgroundColor: 'var(--card-bg)',
                        boxShadow: '0 6px 18px -12px rgba(0,0,0,0.28)',
                      }}
                    >
                      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleColDragEnd}>
                        <SortableContext items={colFields} strategy={verticalListSortingStrategy}>
                          <div className="flex flex-wrap items-center gap-1.5 min-h-[36px]">
                            {colFields.length === 0 && (
                              <span className="text-xs px-1" style={{ color: 'var(--text-tertiary)' }}>
                                {isFa ? 'هیچ فیلدی انتخاب نشده' : 'No fields selected'}
                              </span>
                            )}
                            {colFields.map((field) => {
                              const label = allColumnOptions.find((o) => o.value === field)?.label || field;
                              return (
                                <SortableItem key={field} id={field} label={label}
                                  onRemove={() => { pushHistory(); setColFields(colFields.filter((f) => f !== field)); }} />
                              );
                            })}
                            <MultiSelect
                              options={allColumnOptions}
                              selected={colFields}
                              onChange={(v) => { pushHistory(); setColFields(v); }}
                              placeholder={isFa ? 'افزودن فیلد' : 'Add field'}
                              isFa={isFa}
                              variant="inline-trigger"
                            />
                          </div>
                        </SortableContext>
                      </DndContext>
                    </div>
                  </div>

                  <div>
                    <label className="ag-grid-table-pivot-step-title" style={{ color: 'var(--foreground)' }}>
                      <span className="ag-grid-table-pivot-step-index">۳</span><Sigma className="h-4 w-4" />
                      {isFa ? 'مقدار و تجمیع' : 'Value and aggregation'}
                    </label>
                    <p className="ag-grid-table-pivot-step-help" style={{ color: 'var(--text-secondary)' }}>
                      {isFa ? 'یک مقدار عددی و نوع محاسبه را برای خانه‌های جدول انتخاب کنید.' : 'Select the numeric value and calculation used inside the table.'}
                    </p>
                    <div className="flex gap-2">
                      <select
                        className="flex-1 h-9 px-3 rounded-lg border text-sm focus:ring-2 focus:ring-[var(--accent)] outline-none"
                        style={{ borderColor: 'var(--card-border)', backgroundColor: 'var(--card-bg)', color: 'var(--foreground)', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}
                        value={valueField}
                        onChange={(e) => { pushHistory(); setValueField(e.target.value); }}
                      >
                        {numericCols.map((c) => (
                          <option key={c.field as string} value={c.field as string}>{c.headerName}</option>
                        ))}
                        {numericCols.length === 0 && (
                          <option disabled>{isFa ? 'فیلد عددی یافت نشد' : 'No numeric fields'}</option>
                        )}
                      </select>
                      <select
                        className="h-9 px-3 rounded-lg border text-sm focus:ring-2 focus:ring-[var(--accent)] outline-none"
                        style={{ borderColor: 'var(--card-border)', backgroundColor: 'var(--card-bg)', color: 'var(--foreground)', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}
                        value={aggFn}
                        onChange={(e) => { pushHistory(); setAggFn(e.target.value as PivotConfig['aggFn']); }}
                      >
                        <option value="sum">∑ {isFa ? 'جمع' : 'Sum'}</option>
                        <option value="count"># {isFa ? 'تعداد' : 'Count'}</option>
                        <option value="avg">ø {isFa ? 'میانگین' : 'Average'}</option>
                        <option value="min">▼ {isFa ? 'کمینه' : 'Min'}</option>
                        <option value="max">▲ {isFa ? 'بیشینه' : 'Max'}</option>
                        <option value="variance">σ² {isFa ? 'واریانس' : 'Variance'}</option>
                        <option value="stdDev">σ {isFa ? 'انحراف معیار' : 'Std Dev'}</option>
                        <option value="median">½ {isFa ? 'میانه' : 'Median'}</option>
                        <option value="distinct">◇ {isFa ? 'تعداد یکتا' : 'Distinct'}</option>
                      </select>
                    </div>
                  </div>
                  <div className="ag-grid-table-pivot-display-options rounded-2xl border px-3 py-2" style={{ borderColor: 'var(--card-border)', backgroundColor: 'var(--card-bg)' }}>
                    <button
                      type="button"
                      onClick={() => setShowDisplayOptionsPanel((value) => !value)}
                      className="flex w-full items-center justify-between gap-2 text-xs font-bold"
                      style={{ color: 'var(--foreground)' }}
                      aria-expanded={showDisplayOptionsPanel}
                    >
                      <span>{isFa ? 'گزینه‌های نمایش' : 'Display options'}</span>
                      <ChevronDown className={`h-4 w-4 transition-transform ${showDisplayOptionsPanel ? 'rotate-180' : ''}`} />
                    </button>
                    <div className="mt-1 flex flex-wrap gap-1 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                      {showRowTotals && <span className="rounded-lg px-2 py-0.5" style={{ backgroundColor: 'var(--hover-bg)' }}>{isFa ? 'جمع ردیف‌ها' : 'Row totals'}</span>}
                      {showColTotals && <span className="rounded-lg px-2 py-0.5" style={{ backgroundColor: 'var(--hover-bg)' }}>{isFa ? 'جمع ستون‌ها' : 'Column totals'}</span>}
                      {heatmap && <span className="rounded-lg px-2 py-0.5" style={{ backgroundColor: 'var(--hover-bg)' }}>{isFa ? 'هیت‌مپ' : 'Heatmap'}</span>}
                    </div>
                    {showDisplayOptionsPanel && (
                      <div className="mt-2 space-y-1 rounded-xl border p-2" style={{ borderColor: 'var(--card-border)', backgroundColor: 'var(--card-bg)' }}>
                        {[
                          { key: 'rowTotals', label: isFa ? 'جمع ردیف‌ها' : 'Row totals', checked: showRowTotals, set: setShowRowTotals },
                          { key: 'colTotals', label: isFa ? 'جمع ستون‌ها' : 'Column totals', checked: showColTotals, set: setShowColTotals },
                          { key: 'heatmap', label: isFa ? 'هیت‌مپ' : 'Heatmap', checked: heatmap, set: setHeatmap },
                        ].map((option) => (
                          <label key={option.key} className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-sm" style={{ color: 'var(--foreground)', backgroundColor: option.checked ? 'var(--accent-soft)' : 'transparent' }}>
                            <span>{option.label}</span>
                            <input
                              type="checkbox"
                              checked={option.checked}
                              onChange={(event) => { pushHistory(); option.set(event.target.checked); }}
                              className="h-4 w-4 accent-[var(--accent)]"
                            />
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-4 mt-4">
                  <div className="flex flex-1 gap-2 min-w-[280px]">
                    <div className="relative flex-1">
                      <Search className={`absolute top-1/2 -translate-y-1/2 w-4 h-4 ${isFa ? 'right-2' : 'left-2'}`} style={{ color: 'var(--text-tertiary)' }} />
                      <input ref={rowSearchRef} type="text"
                        placeholder={isFa ? 'جستجو در ردیف‌ها...' : 'Search rows...'}
                        value={rowSearch}
                        onChange={(e) => startTransition(() => setRowSearch(e.target.value))}
                        className={`ag-grid-table-search-ring w-full h-9 rounded-lg border text-sm focus:ring-2 focus:ring-[var(--accent)] outline-none ${isFa ? 'pr-10 pl-3' : 'pl-10 pr-3'}`}
                        style={{ borderColor: 'var(--card-border)', backgroundColor: 'var(--card-bg)', color: 'var(--foreground)', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }} />
                    </div>
                    <div className="relative flex-1">
                      <Filter className={`absolute top-1/2 -translate-y-1/2 w-4 h-4 ${isFa ? 'right-2' : 'left-2'}`} style={{ color: 'var(--text-tertiary)' }} />
                      <input ref={colSearchRef} type="text"
                        placeholder={isFa ? 'جستجو در ستون‌ها...' : 'Search columns...'}
                        value={colSearch}
                        onChange={(e) => startTransition(() => setColSearch(e.target.value))}
                        className={`ag-grid-table-search-ring w-full h-9 rounded-lg border text-sm focus:ring-2 focus:ring-[var(--accent)] outline-none ${isFa ? 'pr-10 pl-3' : 'pl-10 pr-3'}`}
                        style={{ borderColor: 'var(--card-border)', backgroundColor: 'var(--card-bg)', color: 'var(--foreground)', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }} />
                    </div>
                  </div>
                </div>
                {pivotWarnings.length > 0 && (
                  <div className="mt-2 mx-2 mb-2 p-2.5 rounded-xl border"
                    style={{ backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent)', color: 'var(--accent)' }}>
                    <div className="flex items-start gap-2 text-xs">
                      <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                      <div>
                        <p className="font-medium">
                          {isFa ? `${toPersianDigits(totalCells)} سلول Pivot` : `${totalCells.toLocaleString()} pivot cells`}
                        </p>
                        {pivotWarnings.map((warning) => (
                          <div key={warning.code} className="mt-0.5">• {warning.message}</div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* MAIN CONTENT */}
        {!hasConfig ? (
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="text-center max-w-sm">
              <Table2 className="w-16 h-16 mx-auto mb-4" style={{ color: 'var(--text-tertiary)' }} />
              <h3 className="text-lg font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
                {isFa ? 'پیکربندی Pivot' : 'Pivot Configuration'}
              </h3>
              <p className="text-sm" style={{ color: 'var(--text-tertiary)' }}>
                {isFa
                  ? 'حداقل یک فیلد ردیف، یک فیلد ستون و یک فیلد مقدار انتخاب کنید.'
                  : 'Select at least one row field, one column field, and a value field.'}
              </p>
              <button onClick={() => setShowSettings(true)}
                className="mt-4 px-4 py-2 text-white font-medium rounded-lg hover:opacity-90 transition-colors text-sm" style={{ backgroundColor: 'var(--accent)' }}>
                {isFa ? '🔧 باز کردن تنظیمات' : '🔧 Open Settings'}
              </button>
            </div>
          </div>
        ) : paginatedResult == null ? (
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="text-center">
              <Loader2 className="w-12 h-12 text-[var(--accent)] animate-spin mx-auto mb-4" />
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                {isFa ? 'در حال محاسبه Pivot...' : 'Computing Pivot...'}
                {pivotComputeMeta?.strategy != null && (
                  <span className="block text-xs" style={{ color: 'var(--text-tertiary)' }}>
                    {isFa ? 'استراتژی:' : 'Strategy:'} {String(pivotComputeMeta.strategy)}
                  </span>
                )}
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Toolbar */}
            <div className="pivot-chrome-compact flex items-center justify-between px-3 py-2 border-b shrink-0 text-xs flex-wrap gap-2 print:hidden"
              style={{ borderBottomColor: 'var(--card-border)', color: 'var(--text-secondary)', backgroundColor: 'var(--hover-bg)' }}>
              <div className="flex items-center gap-4 flex-wrap">
                <span>📊 {isFa ? toPersianDigits(paginatedResult.rows.length) : paginatedResult.rows.length} {isFa ? 'ردیف' : 'rows'}</span>
                <span>📋 {isFa ? toPersianDigits(paginatedResult.colValues.length) : paginatedResult.colValues.length} {isFa ? 'ستون' : 'cols'}</span>
                <span>🔢 {isFa ? toPersianDigits(totalCells) : totalCells.toLocaleString()} {isFa ? 'سلول' : 'cells'}</span>
                {filteredResult?.metrics != null && <span className="pivot-extra-stat">🧠 {filteredResult.metrics.estimatedMemoryMb} MB</span>}
                {advancedStats != null && (
                  <span className="pivot-extra-stat" style={{ color: 'var(--accent)' }}>
                    📈 {isFa ? 'میانگین:' : 'Avg:'} {isFa ? toPersianDigits(Math.round(advancedStats.avg)) : Math.round(advancedStats.avg)}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button onClick={handleCopyToClipboard}
                  className="ag-grid-table-pivot-action flex items-center gap-1.5 px-2 py-1 rounded-lg transition-colors"
                  style={{
                    color: isCopied ? 'var(--success)' : 'var(--text-secondary)',
                    backgroundColor: isCopied ? 'rgba(16,185,129,0.2)' : 'transparent',
                  }}
                  onMouseEnter={(e) => { if (!isCopied) e.currentTarget.style.backgroundColor = 'var(--hover-bg)'; }}
                  onMouseLeave={(e) => { if (!isCopied) e.currentTarget.style.backgroundColor = 'transparent'; }}>
                  <Copy className="w-3.5 h-3.5" />
                  {isCopied ? (isFa ? 'کپی شد ✓' : 'Copied ✓') : isFa ? 'کپی' : 'Copy'}
                </button>
                <button onClick={() => filteredResult && exportPivotResultAsCsv(filteredResult, rowHeaderLabel, showRowTotals, showColTotals, isFa, title || 'pivot')}
                  className="ag-grid-table-pivot-action flex items-center gap-1.5 px-2 py-1 rounded-lg transition-colors"
                  style={{ color: 'var(--foreground)' }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--hover-bg)'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}>
                  <Download className="w-3.5 h-3.5 text-[var(--accent)]" />CSV
                </button>
                <button onClick={() => filteredResult && exportPivotResultAsExcelXml(filteredResult, rowHeaderLabel, showRowTotals, showColTotals, isFa, title || 'pivot')}
                  className="ag-grid-table-pivot-action flex items-center gap-1.5 px-2 py-1 rounded-lg transition-colors"
                  style={{ color: 'var(--foreground)' }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--hover-bg)'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}>
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[var(--accent)]" />Excel
                </button>
                <button onClick={handlePrint}
                  disabled={!filteredResult}
                  className="ag-grid-table-pivot-action flex items-center gap-1.5 px-2 py-1 rounded-lg transition-colors disabled:opacity-40"
                  style={{ color: 'var(--foreground)' }}
                  onMouseEnter={(e) => { if (!e.currentTarget.disabled) e.currentTarget.style.backgroundColor = 'var(--hover-bg)'; }}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}>
                  <Printer className="w-3.5 h-3.5 text-[var(--accent)]" />{isFa ? 'چاپ' : 'Print'}
                </button>
                <button onClick={resetToDefaults}
                  className="ag-grid-table-pivot-action flex items-center gap-1.5 px-2 py-1 rounded-lg transition-colors"
                  style={{ color: 'var(--foreground)' }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--hover-bg)'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}>
                  <RotateCcw className="w-3.5 h-3.5 text-[var(--accent)]" />{isFa ? 'بازنشانی' : 'Reset'}
                </button>
                <button onClick={() => filteredResult && exportPivotResultAsJson(filteredResult, rowHeaderLabel, showRowTotals, showColTotals, isFa, title || 'pivot')}
                  className="ag-grid-table-pivot-action flex items-center gap-1.5 px-2 py-1 rounded-lg transition-colors"
                  style={{ color: 'var(--foreground)' }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--hover-bg)'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}>
                  <FileJson className="w-3.5 h-3.5 text-[var(--accent)]" />JSON
                </button>
                <PivotPagination
                  total={filteredResult?.rows.length ?? 0} page={pivotPage} pageSize={pivotPageSize}
                  onPageChange={setPivotPage} onPageSizeChange={setPivotPageSize} isFa={isFa}
                />
              </div>
            </div>

            {/* Selection Status Bar */}
            {selectionMetrics != null && !readingMode && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b shrink-0 print:hidden"
                style={{ borderBottomColor: 'var(--card-border)', backgroundColor: 'var(--card-bg)' }}>
                <div className="flex flex-wrap items-center gap-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
                  <span className="font-semibold" style={{ color: 'var(--foreground)' }}>{isFa ? 'محدوده انتخاب‌شده' : 'Selected range'}</span>
                  <span className="rounded-lg px-2 py-1" style={{ backgroundColor: 'var(--hover-bg)' }}>{isFa ? 'سلول:' : 'Cells:'} {isFa ? toPersianDigits(selectionMetrics.totalCells) : selectionMetrics.totalCells}</span>
                  <span className="rounded-lg px-2 py-1" style={{ backgroundColor: 'var(--hover-bg)' }}>{isFa ? 'عددی:' : 'Numeric:'} {isFa ? toPersianDigits(selectionMetrics.numericCount) : selectionMetrics.numericCount}</span>
                  {selectionMetrics.sum != null && <span className="rounded-lg px-2 py-1" style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}>{isFa ? 'جمع:' : 'Sum:'} {formatPivotCellValue(selectionMetrics.sum, isFa)}</span>}
                  {selectionMetrics.avg != null && <span className="rounded-lg px-2 py-1" style={{ backgroundColor: 'var(--hover-bg)' }}>{isFa ? 'میانگین:' : 'Avg:'} {formatPivotCellValue(selectionMetrics.avg, isFa)}</span>}
                  {selectionMetrics.min != null && <span className="rounded-lg px-2 py-1" style={{ backgroundColor: 'var(--hover-bg)' }}>{isFa ? 'کمینه:' : 'Min:'} {formatPivotCellValue(selectionMetrics.min, isFa)}</span>}
                  {selectionMetrics.max != null && <span className="rounded-lg px-2 py-1" style={{ backgroundColor: 'var(--hover-bg)' }}>{isFa ? 'بیشینه:' : 'Max:'} {formatPivotCellValue(selectionMetrics.max, isFa)}</span>}
                </div>
                <button onClick={clearSelection}
                  className="ag-grid-table-pivot-action p-2 rounded-lg transition-colors shrink-0"
                  style={{ color: 'var(--foreground)' }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--hover-bg)'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                  title={isFa ? 'لغو انتخاب (Esc)' : 'Clear selection (Esc)'}>
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Enterprise Pivot Grid */}
            <div
              className={`flex-1 min-h-0 p-1.5 ${readingMode ? 'print:p-0' : ''}`}
              style={isSelecting ? { userSelect: 'none' } : undefined}
            >
              <div
                ref={pivotGridContainerRef}
                className="ag-theme-alpine-custom ag-grid-table-pivot-grid-shell h-full w-full overflow-hidden rounded-2xl border shadow-sm"
                style={{
                  minHeight: 'calc(100vh - 190px)' ,
                  height: '100%',
                  borderColor: 'var(--ag-grid-table-theme-border, var(--card-border))',
                  backgroundColor: 'var(--ag-grid-table-theme-surface, var(--card-bg))',
                  boxShadow: '0 24px 80px -48px var(--accent-glow)',
                }}
              >
                <AgGridReact
                  rowData={pivotGridRows}
                  columnDefs={pivotGridColumnDefs}
                  headerHeight={48}
                  rowHeight={46}
                  defaultColDef={pivotGridDefaultColDef}
                  enableRtl={isFa}
                  localeText={pivotLocaleText}
                  animateRows={false}
                  suppressCellFocus={false}
                  rowSelection="multiple"
                  enableRangeSelection
                  getRowClass={(params) => (params.data as any)?.__pivotIsColumnTotal ? 'ag-grid-table-pivot-column-total-row' : ''}
                  sideBar={false as any}
                  statusBar={{
                    statusPanels: [
                      { statusPanel: 'agTotalAndFilteredRowCountComponent', align: isFa ? 'right' : 'left' },
                      { statusPanel: 'agSelectedRowCountComponent' },
                      { statusPanel: 'agAggregationComponent' },
                    ],
                  }}
                  quickFilterText={deferredRowSearch}
                  onCellClicked={handlePivotGridCellClick}
                  onGridReady={(params) => {
                    scheduleAutoFitGridColumns(params.api, { container: pivotGridContainerRef.current, delayMs: 240, reason: 'pivot', measureContent: false, stretchToFill: true });
                  }}
                  onFirstDataRendered={(params) => scheduleAutoFitGridColumns(params.api, { container: pivotGridContainerRef.current, delayMs: 320, reason: 'pivot', measureContent: false, stretchToFill: true })}
                  onGridSizeChanged={(params) => scheduleAutoFitGridColumns(params.api, { container: pivotGridContainerRef.current, delayMs: 360, reason: 'resize', measureContent: false, stretchToFill: true })}
                />
              </div>
            </div>

              {/* Advanced Stats Footer */}
              {advancedStats != null && !readingMode && (
                <div className="mt-2 mx-2 mb-2 p-2.5 rounded-xl border"
                  style={{ backgroundColor: 'var(--hover-bg)', borderColor: 'var(--card-border)' }}>
                  <div className="flex flex-wrap gap-4 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    <span>📊 {isFa ? 'تعداد' : 'Count'}: {advancedStats.count}</span>
                    <span>∑ {isFa ? 'جمع' : 'Sum'}: {isFa ? toPersianDigits(Math.round(advancedStats.sum)) : Math.round(advancedStats.sum)}</span>
                    <span>ø {isFa ? 'میانگین' : 'Avg'}: {isFa ? toPersianDigits(Math.round(advancedStats.avg)) : Math.round(advancedStats.avg)}</span>
                    <span>½ {isFa ? 'میانه' : 'Median'}: {isFa ? toPersianDigits(Math.round(advancedStats.median)) : Math.round(advancedStats.median)}</span>
                    <span>▼ {isFa ? 'کمینه' : 'Min'}: {isFa ? toPersianDigits(Math.round(advancedStats.min)) : Math.round(advancedStats.min)}</span>
                    <span>▲ {isFa ? 'بیشینه' : 'Max'}: {isFa ? toPersianDigits(Math.round(advancedStats.max)) : Math.round(advancedStats.max)}</span>
                    <span>σ {isFa ? 'انحراف معیار' : 'StdDev'}: {isFa ? toPersianDigits(Math.round(advancedStats.stdDev)) : Math.round(advancedStats.stdDev)}</span>
                  </div>
                </div>
              )}
          </>
        )}

        {/* NOTIFICATIONS */}
        {notice != null && notice.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}
            className="absolute bottom-6 right-6 text-white text-sm px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 z-[9999999] print:hidden"
            style={{ backgroundColor: 'var(--card-bg)', color: 'var(--foreground)' }}>
            {notice.includes('✅') || notice.includes('🗑️') ? (
              <span className="text-green-400">{notice.includes('🗑️') ? '🗑️' : '✅'}</span>
            ) : notice.includes('↩️') || notice.includes('↪️') ? (
              <span className="text-blue-400">{notice.includes('↩️') ? '↩️' : '↪️'}</span>
            ) : (<span>💡</span>)}
            {notice}
          </motion.div>
        )}
        {isPending && !readingMode && (
          <div className="absolute bottom-6 left-6 text-white font-medium text-xs px-4 py-2 rounded-full shadow-lg flex items-center gap-2 z-[9999999] print:hidden" style={{ backgroundColor: 'var(--accent)' }}>
            <Loader2 className="w-4 h-4 animate-spin" />
            {isFa ? 'در حال محاسبه...' : 'Computing...'}
          </div>
        )}
      </motion.div>
    </motion.div>

    {/* DETAIL MODAL */}
    <DetailModal
      show={showDetailGrid}
      data={detailData}
      columns={detailColumnDefs}
      title={`${isFa ? 'جزئیات ردیف‌ها' : 'Detail Rows'} — ${detailCellInfo?.rowKey || ''} / ${detailCellInfo?.colKey || ''}`}
      isFa={isFa}
      onClose={() => { setShowDetailGrid(false); setDetailData([]); setDetailCellInfo(null); }}
    />

  </>
);
}