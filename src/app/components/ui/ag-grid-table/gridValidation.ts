import type { AGGridColumn } from './types';

export type AGGridValidationSeverity = 'info' | 'warning' | 'error';

export interface AGGridValidationWarning {
  code: string;
  severity: AGGridValidationSeverity;
  message: string;
  suggestion?: string;
  field?: string;
}

export interface AGGridValidationInput<T = unknown> {
  columns: AGGridColumn<T>[];
  data: T[];
  dynamicFilterColumn?: string;
  getRowIdProvided?: boolean;
  maxDynamicFilterOptions?: number;
  maxRenderedRowsWarningThreshold?: number;
  pageSize?: number;
  pageSizeOptions?: number[];
  storageKey?: string;
  title?: string;
  withExcelExport?: boolean;
  withGrouping?: boolean;
  withPivot?: boolean;
  withSavedViews?: boolean;
  withSelection?: boolean;
}

const DEFAULT_LARGE_DATASET_THRESHOLD = 5_000;

function toFieldName(field: AGGridColumn['field']) {
  return String(field ?? '').trim();
}

function sampleHasStableId<T>(rows: T[]) {
  return rows.slice(0, 25).some((row) => {
    if (!row || typeof row !== 'object') return false;
    const id = (row as Record<string, unknown>).id;
    return id !== undefined && id !== null && String(id).trim() !== '';
  });
}

function pushUnique(warnings: AGGridValidationWarning[], warning: AGGridValidationWarning) {
  const key = `${warning.code}:${warning.field ?? ''}:${warning.message}`;
  if (!warnings.some((item) => `${item.code}:${item.field ?? ''}:${item.message}` === key)) {
    warnings.push(warning);
  }
}

export function validateAGGridConfig<T = unknown>(input: AGGridValidationInput<T>): AGGridValidationWarning[] {
  const warnings: AGGridValidationWarning[] = [];
  const columns = input.columns ?? [];
  const data = input.data ?? [];
  const maxRenderedRowsWarningThreshold = input.maxRenderedRowsWarningThreshold ?? DEFAULT_LARGE_DATASET_THRESHOLD;

  if (!Array.isArray(columns) || columns.length === 0) {
    pushUnique(warnings, {
      code: 'NO_COLUMNS',
      severity: 'error',
      message: 'No columns were provided to AGGridTable.',
      suggestion: 'Pass at least one column definition with field and headerName.',
    });
    return warnings;
  }

  const fieldCounts = new Map<string, number>();
  const headerCounts = new Map<string, number>();
  const fieldSet = new Set<string>();

  for (const column of columns) {
    const field = toFieldName(column.field);
    if (!field) {
      pushUnique(warnings, {
        code: 'EMPTY_FIELD',
        severity: 'error',
        message: 'A column has an empty field value.',
        suggestion: 'Every column should have a stable field name.',
      });
      continue;
    }

    fieldSet.add(field);
    fieldCounts.set(field, (fieldCounts.get(field) ?? 0) + 1);

    const header = String(column.headerName ?? '').trim();
    if (!header) {
      pushUnique(warnings, {
        code: 'EMPTY_HEADER',
        severity: 'warning',
        field,
        message: `Column "${field}" does not have a headerName.`,
        suggestion: 'Set a readable headerName so saved views, exports and accessibility labels stay understandable.',
      });
    } else {
      headerCounts.set(header.toLowerCase(), (headerCounts.get(header.toLowerCase()) ?? 0) + 1);
    }

    if ((column.fieldType === 'date' || column.fieldType === 'jalaliDate' || column.filter === 'jalaliDate') && column.filterParams?.comparator) {
      pushUnique(warnings, {
        code: 'CUSTOM_DATE_COMPARATOR',
        severity: 'info',
        field,
        message: `Column "${field}" uses date filtering with a custom comparator.`,
        suggestion: 'Verify the comparator accepts the same calendar/value format used by the data source.',
      });
    }

    if (column.cellRenderer && typeof column.cellRenderer !== 'string' && column.valueFormatter) {
      pushUnique(warnings, {
        code: 'RENDERER_WITH_FORMATTER',
        severity: 'info',
        field,
        message: `Column "${field}" has both cellRenderer and valueFormatter.`,
        suggestion: 'AGGridTable suppresses the default valueFormatter when a custom renderer is present; format inside the renderer if needed.',
      });
    }
  }

  for (const [field, count] of fieldCounts.entries()) {
    if (count > 1) {
      pushUnique(warnings, {
        code: 'DUPLICATE_FIELD',
        severity: 'error',
        field,
        message: `Column field "${field}" is defined ${count} times.`,
        suggestion: 'Use unique field names; duplicate fields break column state, saved views and filters.',
      });
    }
  }

  for (const [header, count] of headerCounts.entries()) {
    if (count > 1) {
      pushUnique(warnings, {
        code: 'DUPLICATE_HEADER',
        severity: 'info',
        message: `Header "${header}" is used by ${count} columns.`,
        suggestion: 'Duplicate headers are allowed, but unique labels make exports and saved views easier to understand.',
      });
    }
  }

  if (input.dynamicFilterColumn && !fieldSet.has(input.dynamicFilterColumn)) {
    pushUnique(warnings, {
      code: 'UNKNOWN_DYNAMIC_FILTER_COLUMN',
      severity: 'warning',
      field: input.dynamicFilterColumn,
      message: `dynamicFilterColumn "${input.dynamicFilterColumn}" does not match any configured column field.`,
      suggestion: 'Set dynamicFilterColumn to one of the column field values or remove the prop.',
    });
  }

  if (input.maxDynamicFilterOptions !== undefined && input.maxDynamicFilterOptions < 0) {
    pushUnique(warnings, {
      code: 'INVALID_DYNAMIC_FILTER_LIMIT',
      severity: 'warning',
      message: 'maxDynamicFilterOptions is negative.',
      suggestion: 'Use 0 for unlimited options or a positive number for a visible limit.',
    });
  }

  if (input.pageSizeOptions?.length && input.pageSize && !input.pageSizeOptions.includes(input.pageSize)) {
    pushUnique(warnings, {
      code: 'PAGE_SIZE_NOT_IN_SELECTOR',
      severity: 'info',
      message: `pageSize ${input.pageSize} is not included in pageSizeOptions.`,
      suggestion: 'Add the current pageSize to pageSizeOptions so the pagination selector reflects the active size.',
    });
  }

  if (data.length > maxRenderedRowsWarningThreshold) {
    pushUnique(warnings, {
      code: 'LARGE_CLIENT_SIDE_DATASET',
      severity: 'warning',
      message: `AGGridTable received ${data.length.toLocaleString('en-US')} rows in client-side mode.`,
      suggestion: 'For large datasets, prefer server-side pagination/filtering or AG Grid Server-Side Row Model.',
    });
  }

  if (data.length > 1_000 && !input.getRowIdProvided && !sampleHasStableId(data)) {
    pushUnique(warnings, {
      code: 'MISSING_STABLE_ROW_ID',
      severity: 'warning',
      message: 'Large data is rendered without a stable getRowId prop or id field.',
      suggestion: 'Provide getRowId to keep selection, updates, animations and saved state stable across refreshes.',
    });
  }

  if (input.withSavedViews && !input.storageKey && !input.title) {
    pushUnique(warnings, {
      code: 'IMPLICIT_STORAGE_KEY',
      severity: 'warning',
      message: 'Saved views are enabled without an explicit storageKey or title.',
      suggestion: 'Set storageKey to a stable application-level key so different tables do not share browser storage accidentally.',
    });
  }

  if ((input.withExcelExport || input.withPivot || input.withGrouping) && !process.env.NEXT_PUBLIC_AG_GRID_LICENSE_KEY) {
    pushUnique(warnings, {
      code: 'ENTERPRISE_LICENSE_ENV_MISSING',
      severity: 'info',
      message: 'Enterprise features are enabled but NEXT_PUBLIC_AG_GRID_LICENSE_KEY is not available at build time.',
      suggestion: 'Set the environment variable in production builds to avoid AG Grid Enterprise license warnings.',
    });
  }

  return warnings;
}

export function getHighestValidationSeverity(warnings: AGGridValidationWarning[]): AGGridValidationSeverity | null {
  if (warnings.some((warning) => warning.severity === 'error')) return 'error';
  if (warnings.some((warning) => warning.severity === 'warning')) return 'warning';
  if (warnings.some((warning) => warning.severity === 'info')) return 'info';
  return null;
}

export function formatValidationWarnings(warnings: AGGridValidationWarning[]) {
  return warnings.map((warning) => {
    const fieldSuffix = warning.field ? ` [${warning.field}]` : '';
    return `${warning.severity.toUpperCase()} ${warning.code}${fieldSuffix}: ${warning.message}${warning.suggestion ? ` Suggestion: ${warning.suggestion}` : ''}`;
  });
}
