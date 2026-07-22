export function sanitizeExportFileName(value: string | undefined, fallback = 'export') {
  const base = (value || fallback).trim() || fallback;
  return base
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, ' ')
    .slice(0, 120);
}

export function createDatedExportFileName(value: string | undefined, extension: 'csv' | 'xlsx' | 'json') {
  const date = new Date().toISOString().split('T')[0];
  return `${sanitizeExportFileName(value)}-${date}.${extension}`;
}
