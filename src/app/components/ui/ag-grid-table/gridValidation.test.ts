import { describe, expect, it } from 'vitest';
import { validateAGGridConfig } from './gridValidation';

interface Row {
  id: number;
  name: string;
  status: string;
}

describe('validateAGGridConfig', () => {
  it('reports duplicate fields and invalid dynamic filter columns', () => {
    const warnings = validateAGGridConfig<Row>({
      data: [{ id: 1, name: 'Ali', status: 'active' }],
      columns: [
        { field: 'name', headerName: 'Name' },
        { field: 'name', headerName: 'Duplicate name' },
      ],
      dynamicFilterColumn: 'missingField',
    });

    expect(warnings.map((warning) => warning.code)).toContain('DUPLICATE_FIELD');
    expect(warnings.map((warning) => warning.code)).toContain('UNKNOWN_DYNAMIC_FILTER_COLUMN');
  });

  it('warns when large data has no stable row id', () => {
    const data = Array.from({ length: 1001 }, (_, index) => ({ name: `Row ${index}`, status: 'active' }));
    const warnings = validateAGGridConfig({
      data,
      columns: [
        { field: 'name', headerName: 'Name' },
        { field: 'status', headerName: 'Status' },
      ],
      getRowIdProvided: false,
    });

    expect(warnings.map((warning) => warning.code)).toContain('MISSING_STABLE_ROW_ID');
  });
});
