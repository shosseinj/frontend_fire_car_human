import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['index.tsx', 'public-api.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  sourcemap: true,
  clean: true,
  splitting: true,
  treeshake: true,
  external: [
    'react',
    'react-dom',
    'ag-grid-react',
    'ag-grid-community',
    'ag-grid-enterprise',
    'ag-charts-enterprise',
    'lucide-react',
  ],
});
