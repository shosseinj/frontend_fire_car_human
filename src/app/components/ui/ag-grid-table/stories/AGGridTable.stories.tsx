import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import AGGridTable from '../index';
import type { AGGridTableProps } from '../types';
import { demoColumns, demoRows, type DemoOrderRow } from './storyData';

const meta = {
  title: 'Enterprise/AGGridTable',
  component: AGGridTable<DemoOrderRow>,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Enterprise-ready AG Grid wrapper with saved views, diagnostics, telemetry, external actions, export controls and Persian/English UI support.',
      },
    },
  },
  argTypes: {
    lang: {
      control: 'inline-radio',
      options: ['fa', 'en'],
    },
    withPivot: { control: 'boolean' },
    withStats: { control: 'boolean' },
    withSearch: { control: 'boolean' },
    withSavedViews: { control: 'boolean' },
    showDiagnostics: { control: 'boolean' },
    telemetryEnabled: { control: 'boolean' },
    themeMode: { control: 'inline-radio', options: ['system', 'light', 'dark'] },
    visualDensity: { control: 'inline-radio', options: ['compact', 'comfortable', 'spacious'] },
    designVariant: { control: 'inline-radio', options: ['default', 'minimal', 'bordered', 'elevated'] },
    highContrast: { control: 'boolean' },
  },
} satisfies Meta<AGGridTableProps<DemoOrderRow>>;

export default meta;
type Story = StoryObj<AGGridTableProps<DemoOrderRow>>;

export const Default: Story = {
  args: {
    data: demoRows,
    columns: demoColumns,
    title: 'Orders Demo',
    description: 'A compact production-style table configuration for dashboards.',
    lang: 'fa',
    withStats: true,
    withSearch: true,
    withCsvExport: true,
    withExcelExport: true,
    withRefresh: true,
    withColumnFit: true,
    withSelection: true,
    withPagination: true,
    withSavedViews: true,
    showLayoutControls: true,
    showDiagnostics: true,
    tableId: 'storybook-orders-demo',
    storageKey: 'storybook-orders-demo-state',
    savedViewsStorageKey: 'storybook-orders-demo-views',
    dynamicFilterColumn: 'status',
    getRowId: (row) => row.id,
  },
};

export const EnglishRuntimeQuality: Story = {
  args: {
    ...Default.args,
    title: 'Runtime Quality Demo',
    lang: 'en',
    telemetryEnabled: true,
    showPerformanceWarnings: true,
    performanceBudget: {
      maxRows: 5,
      maxColumns: 6,
      maxCells: 30,
    },
    telemetryAdapter: {
      emit: async (event) => {
        console.info('[storybook telemetry]', event.name, event.payload);
      },
    },
  },
};

export const EmptyState: Story = {
  args: {
    ...Default.args,
    data: [],
    title: 'Empty Orders',
    emptyState: <div style={{ padding: 24, textAlign: 'center' }}>No rows match this demo state.</div>,
  },
};

export const ErrorState: Story = {
  args: {
    ...Default.args,
    data: [],
    title: 'Error State',
    error: 'Demo API failed. The host application can pass a typed Error here.',
  },
};

export const KeyboardAndA11yReview: Story = {
  args: {
    ...Default.args,
    title: 'Accessibility Review Table',
    description: 'Keyboard, focus, RTL, saved views and layout controls enabled for manual and automated accessibility review.',
    lang: 'en',
    withSearch: true,
    withSelection: true,
    withSavedViews: true,
    showLayoutControls: true,
    showDiagnostics: true,
    showPerformanceWarnings: true,
    allowSavedViewsImportExport: true,
    tableId: 'storybook-a11y-review',
    storageKey: 'storybook-a11y-review-state',
    savedViewsStorageKey: 'storybook-a11y-review-views',
    customActions: <button type="button" aria-label="Demo keyboard action" style={{ padding: '6px 10px', border: '1px solid currentColor', borderRadius: 8 }}>Keyboard action</button>,
    getRowId: (row) => row.id,
  },
  parameters: {
    a11y: {
      element: '#storybook-root',
    },
    docs: {
      description: {
        story: 'Use this story for keyboard traversal, visible focus, screen reader smoke checks, RTL checks and axe automation.',
      },
    },
  },
};


export const DesignSystemTheming: Story = {
  args: {
    ...Default.args,
    title: 'Design System Theme Demo',
    description: 'Brand tokens, density, explicit theme mode and high-contrast review enabled.',
    lang: 'en',
    themeMode: 'light',
    visualDensity: 'comfortable',
    designVariant: 'bordered',
    highContrast: true,
    showDesignWarnings: true,
    designTokens: {
      accentColor: '#0f766e',
      focusRingColor: 'rgba(15,118,110,0.35)',
      borderRadiusPx: 16,
      fontFamily: 'Inter, system-ui, sans-serif',
    },
    tableId: 'storybook-design-system-demo',
    storageKey: 'storybook-design-system-demo-state',
    savedViewsStorageKey: 'storybook-design-system-demo-views',
    getRowId: (row) => row.id,
  },
  parameters: {
    docs: {
      description: {
        story: 'Use this story to review design tokens, density presets, focus states, selection colors and RTL/LTR theme behavior.',
      },
    },
  },
};
