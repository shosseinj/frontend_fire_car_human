// src/components/ui/ag-grid-table/version.ts

export const AG_GRID_TABLE_VERSION = '1.0.0-rc.9';

export const AG_GRID_TABLE_STAGE = 'stable-release-candidate' as const;

export const AG_GRID_TABLE_COMPATIBILITY = {
  react: '>=18',
  agGridCommunity: '>=32',
  agGridReact: '>=32',
  agGridEnterprise: '>=32',
  agChartsEnterprise: '>=10',
  typescript: '>=5.2',
  playwright: '>=1.45',
  axeCorePlaywright: '>=4.10',
  node: '>=20',
  npm: '>=10',
  npmProvenance: true,
  resizeObserver: 'recommended',
  runtimeQualityGate: true,
  serverSideRowModel: true,
  largeDataQualityGate: true,
  designSystemQualityGate: true,
  themingTokens: true,
  rtlThemeHardening: true,
  backendIntegrationQualityGate: true,
  savedViewsBackendSync: true,
  preferencesBackendSync: true,
  telemetryBackendBatching: true,
  performanceBenchmarking: true,
  benchmarkQualityGate: true,
  benchmarkReportFormatting: true,
  stableReleaseCandidate: true,
  apiStabilityPolicy: true,
  migrationGuideFinalized: true,
  releaseCandidateQualityGate: true,
  finalReleaseReadiness: true,
  finalReleasePromotionManifest: true,
  pivotAnalyticsReady: true,
  pivotAccumulatorEngine: true,
  pivotDrillDownIndex: true,
  pivotJsonExport: true,
  pivotAsyncWorkerReady: true,
  pivotWorkerFallback: true,
  pivotCancellableCompute: true,
  pivotComputeStatus: true,
  pivotServerSideReady: true,
  pivotBackendQueryContract: true,
  pivotServerSideFetchAdapter: true,
  pivotServerSideResultValidation: true,
  themeAwareGridChrome: true,
  themeAwarePivotToolPanel: true,
  fullscreenCustomPivotByDefault: true,
  rtlLeftSidePivotActions: true,
  persianNativeSideBarLabels: true,
  customPivotEnterpriseFullscreen: true,
  customPivotAgGridMatrix: true,
  professionalPivotDrillDownGrid: true,
  customPivotShortcutUiRemoved: true,
  pivotHeatmapInitializationFixed: true,
  smartAutoFitColumnsAfterActions: true,
  autoSizeHeadersOnLoad: true,
  stableNonJumpyAutoFit: true,
  persianAutoSizeMenuLabels: true,
  customPivotStableEnterpriseUx: true,
  stableResponsiveNonJumpyLayout: true,
  conservativeAutoFitByDefault: true,
  persianColumnChooserMenuLabel: true,
  containerAwareResponsiveScale: true,
  responsiveExplicitHeights: true,
  responsiveColumnWidthScaling: true,
} as const;

export interface AGGridTablePackageInfo {
  name: string;
  version: string;
  stage: typeof AG_GRID_TABLE_STAGE;
  compatibility: typeof AG_GRID_TABLE_COMPATIBILITY;
  build: {
    format: Array<'esm' | 'cjs'>;
    declarations: boolean;
    sideEffects: string[];
  };
}

export function getAGGridTablePackageInfo(): AGGridTablePackageInfo {
  return {
    name: '@nikan/ag-grid-table',
    version: AG_GRID_TABLE_VERSION,
    stage: AG_GRID_TABLE_STAGE,
    compatibility: AG_GRID_TABLE_COMPATIBILITY,
    build: {
      format: ['esm', 'cjs'],
      declarations: true,
      sideEffects: [
        'ag-grid-community/styles/ag-grid.css',
        'ag-grid-community/styles/ag-theme-alpine.css',
        'AG Grid module registration',
        'AG Grid Enterprise license configuration',
      ],
    },
  };
}
