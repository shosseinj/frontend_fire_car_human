// src/components/ui/ag-grid-table/pivotAsync.ts
import type { PivotConfig, PivotResult } from './types';
import {
  computeOptimizedPivotResult,
  type PivotAnalyticsOptions,
  type PivotAggregationFn,
  type PivotCellAccumulator,
  type PivotResultMetrics,
} from './pivotAnalytics';

export const PIVOT_ASYNC_VERSION = '23.0.0';

export type PivotComputeMode = 'auto' | 'sync' | 'cooperative' | 'worker';
export type PivotComputeStrategy = 'sync' | 'cooperative' | 'worker' | 'worker-unavailable-fallback';
export type PivotComputeStatus = 'idle' | 'queued' | 'running' | 'completed' | 'cancelled' | 'failed';

export interface PivotAsyncOptions extends PivotAnalyticsOptions {
  /** Compute synchronously, yield to the browser first, or prefer Web Worker execution. */
  mode?: PivotComputeMode;
  /** Row-count threshold where auto mode leaves synchronous rendering. */
  asyncThresholdRows?: number;
  /** Pivot-cell threshold where auto mode leaves synchronous rendering. */
  asyncThresholdCells?: number;
  /** Max time to wait for a worker response before falling back to cooperative compute. */
  workerTimeoutMs?: number;
  /** Optional app-supplied worker factory. If omitted, an inline worker is attempted when possible. */
  workerFactory?: () => Worker | null | undefined;
  /** Delay used by cooperative mode before heavy compute begins, letting React paint a loading state. */
  yieldMs?: number;
  /** Cancel signal from the host component. */
  signal?: AbortSignal;
  /** Compute status callback for observability/UX. */
  onStatusChange?: (status: PivotComputeStatus, meta?: PivotAsyncStatusMeta) => void;
}

export interface PivotAsyncStatusMeta {
  strategy?: PivotComputeStrategy;
  rows?: number;
  estimatedCells?: number;
  durationMs?: number;
  usedWorker?: boolean;
  cancelled?: boolean;
  warning?: string;
}

export interface PivotAsyncResult {
  result: PivotResult | null;
  strategy: PivotComputeStrategy;
  durationMs: number;
  usedWorker: boolean;
  cancelled: boolean;
  warnings: PivotAsyncWarning[];
}

export interface PivotAsyncWarning {
  code:
    | 'pivot-worker-unavailable'
    | 'pivot-worker-failed'
    | 'pivot-worker-timeout'
    | 'pivot-compute-cancelled'
    | 'pivot-async-recommended'
    | 'pivot-worker-recommended'
    | 'pivot-server-side-recommended';
  severity: 'info' | 'warning' | 'error';
  message: string;
  meta?: Record<string, unknown>;
}

export interface PivotAsyncReadinessInput {
  rows: number;
  rowGroups?: number;
  columnGroups?: number;
  estimatedCells?: number;
  mode?: PivotComputeMode;
  workerSupported?: boolean;
  aggregation?: PivotAggregationFn;
}

const DEFAULT_ASYNC_THRESHOLD_ROWS = 5000;
const DEFAULT_ASYNC_THRESHOLD_CELLS = 25000;
const DEFAULT_WORKER_TIMEOUT_MS = 15000;

function nowMs(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now();
}

function estimatePotentialPivotCells<T>(data: T[], config: PivotConfig, sampleSize = 2500): number {
  if (!config.rowFields.length || !config.colFields.length) return 0;
  const rowKeys = new Set<string>();
  const colKeys = new Set<string>();
  const limit = Math.min(data.length, sampleSize);
  for (let index = 0; index < limit; index += 1) {
    const item = data[index] as Record<string, unknown>;
    rowKeys.add(config.rowFields.map((field) => String(item?.[field] ?? '')).join('\u001f'));
    colKeys.add(config.colFields.map((field) => String(item?.[field] ?? '')).join('\u001f'));
  }
  if (limit === 0) return 0;
  const scale = data.length / limit;
  const projectedRows = Math.max(rowKeys.size, Math.round(rowKeys.size * Math.min(scale, 4)));
  const projectedCols = Math.max(colKeys.size, Math.round(colKeys.size * Math.min(scale, 4)));
  return projectedRows * projectedCols;
}

export function isPivotWorkerSupported(): boolean {
  return typeof Worker !== 'undefined' && typeof Blob !== 'undefined' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function';
}

export function createPivotAbortController(): AbortController | null {
  return typeof AbortController !== 'undefined' ? new AbortController() : null;
}

export function shouldUseAsyncPivot<T>(data: T[], config: PivotConfig, options: PivotAsyncOptions = {}): boolean {
  const thresholdRows = options.asyncThresholdRows ?? DEFAULT_ASYNC_THRESHOLD_ROWS;
  const thresholdCells = options.asyncThresholdCells ?? DEFAULT_ASYNC_THRESHOLD_CELLS;
  return data.length >= thresholdRows || estimatePotentialPivotCells(data, config) >= thresholdCells;
}

export function resolvePivotComputeStrategy<T>(data: T[], config: PivotConfig, options: PivotAsyncOptions = {}): PivotComputeStrategy {
  const mode = options.mode ?? 'auto';
  if (mode === 'sync') return 'sync';
  if (mode === 'cooperative') return 'cooperative';
  if (mode === 'worker') return isPivotWorkerSupported() || options.workerFactory ? 'worker' : 'worker-unavailable-fallback';
  if (!shouldUseAsyncPivot(data, config, options)) return 'sync';
  if ((options.workerFactory || isPivotWorkerSupported()) && data.length >= (options.asyncThresholdRows ?? DEFAULT_ASYNC_THRESHOLD_ROWS) * 2) return 'worker';
  return 'cooperative';
}

function waitForBrowserYield(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) return Promise.reject(new DOMException('Pivot computation cancelled', 'AbortError'));
  return new Promise((resolve, reject) => {
    const timeout = globalThis.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, Math.max(0, ms));
    const onAbort = () => {
      globalThis.clearTimeout(timeout);
      signal?.removeEventListener('abort', onAbort);
      reject(new DOMException('Pivot computation cancelled', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort);
  });
}

function normalizeWorkerResult(result: PivotResult | null): PivotResult | null {
  if (!result?.cellAccumulators) return result;
  const normalized = result.cellAccumulators.map((row) => row.map((acc: PivotCellAccumulator & { distinctValues?: Set<string> | string[] }) => {
    const next = { ...acc } as PivotCellAccumulator;
    if (Array.isArray(acc.distinctValues)) next.distinctValues = new Set(acc.distinctValues);
    return next;
  }));
  return { ...result, cellAccumulators: normalized };
}

interface WorkerResponse {
  id: string;
  result?: PivotResult | null;
  error?: string;
}

function buildInlineWorkerSource(): string {
  return `
const SEP='\\u001f'; const CELL='\\u001d'; const EMPTY='∅';
const tok=(v)=>{const t=String(v??'').trim(); return t.length?t:EMPTY;};
const key=(row,fields)=>fields.map((f)=>tok(row?.[f])).join(SEP);
const cellKey=(r,c)=>r+CELL+c;
const acc=(agg)=>({count:0,numericCount:0,sum:0,min:null,max:null,sumSquares:0,values:agg==='median'?[]:undefined,distinctValues:agg==='distinct'?[]:undefined});
const add=(a,v,agg)=>{a.count+=1;if(agg==='distinct'&&!a.distinctValues.includes(tok(v)))a.distinctValues.push(tok(v));const n=typeof v==='number'?v:Number(v);if(!Number.isFinite(n))return;a.numericCount+=1;a.sum+=n;a.sumSquares+=n*n;a.min=a.min===null?n:Math.min(a.min,n);a.max=a.max===null?n:Math.max(a.max,n);if(agg==='median')a.values.push(n);};
const merge=(t,s,agg)=>{t.count+=s.count;t.numericCount+=s.numericCount;t.sum+=s.sum;t.sumSquares+=s.sumSquares;if(s.min!==null)t.min=t.min===null?s.min:Math.min(t.min,s.min);if(s.max!==null)t.max=t.max===null?s.max:Math.max(t.max,s.max);if(agg==='median'&&s.values?.length)t.values.push(...s.values);if(agg==='distinct'&&s.distinctValues?.length){for(const v of s.distinctValues)if(!t.distinctValues.includes(v))t.distinctValues.push(v);}};
const round=(v,d=2)=>{if(!Number.isFinite(v))return 0;const f=10**d;return Math.round(v*f)/f;};
const fin=(a,agg,d=2)=>{switch(agg){case'count':return a.count;case'avg':return a.numericCount?round(a.sum/a.numericCount,d):0;case'min':return a.min??0;case'max':return a.max??0;case'variance':{if(a.numericCount<2)return 0;const m=a.sum/a.numericCount;return round(a.sumSquares/a.numericCount-m*m,d);}case'stdDev':{if(a.numericCount<2)return 0;const m=a.sum/a.numericCount;return round(Math.sqrt(Math.max(0,a.sumSquares/a.numericCount-m*m)),d);}case'median':{const v=[...(a.values??[])].sort((x,y)=>x-y);if(!v.length)return 0;const m=Math.floor(v.length/2);return v.length%2? v[m] : round((v[m-1]+v[m])/2,d);}case'distinct':return a.distinctValues?.length??0;default:return round(a.sum,d);}};
const mem=(rg,cg,src,agg,drill)=>round((rg*cg*96+(drill?src*8:0)+(agg==='median'?src*8:0)+(agg==='distinct'?src*24:0))/1024/1024,2);
function compute(data,config,rowTotals,colTotals,options){if(!config.rowFields.length||!config.colFields.length||!config.valueField)return null;const drill=options.keepDrillDownIndex!==false;const dp=options.decimalPlaces??2;const rows=[];const cols=[];const rim=new Map();const cim=new Map();const rkp={};const ckp={};const pending=[];for(let i=0;i<data.length;i++){const item=data[i];const rk=key(item,config.rowFields);const ck=key(item,config.colFields);if(!rim.has(rk)){rim.set(rk,rows.length);rows.push(rk);rkp[rk]=rk.split(SEP);}if(!cim.has(ck)){cim.set(ck,cols.length);cols.push(ck);ckp[ck]=ck.split(SEP);}pending.push({rk,ck,v:item?.[config.valueField],i});}const matrix=Array.from({length:rows.length},()=>Array.from({length:cols.length},()=>acc(config.aggFn)));const drillIndex=drill?{}:undefined;for(const p of pending){const ri=rim.get(p.rk);const ci=cim.get(p.ck);add(matrix[ri][ci],p.v,config.aggFn);if(drillIndex){const k=cellKey(p.rk,p.ck);(drillIndex[k]??=[]).push(p.i);}}let non=0,num=0;const outRows=rows.map((rk,ri)=>{const cells=cols.map((_,ci)=>{const a=matrix[ri][ci];if(a.count>0)non++;num+=a.numericCount;return fin(a,config.aggFn,dp);});const total=acc(config.aggFn);for(let ci=0;ci<cols.length;ci++)merge(total,matrix[ri][ci],config.aggFn);return{row:rkp[rk].join(' → '),cells,total:rowTotals?fin(total,config.aggFn,dp):0,rawKey:rk,rawParts:rkp[rk]};});const colTs=colTotals?cols.map((_,ci)=>{const total=acc(config.aggFn);for(let ri=0;ri<rows.length;ri++)merge(total,matrix[ri][ci],config.aggFn);return fin(total,config.aggFn,dp);}):[];const grand=acc(config.aggFn);for(let ri=0;ri<rows.length;ri++)for(let ci=0;ci<cols.length;ci++)merge(grand,matrix[ri][ci],config.aggFn);return{colValues:cols.map((c)=>ckp[c].join(' → ')),rawColValues:cols,rows:outRows,colTotals:colTs,grandTotal:(rowTotals||colTotals)?fin(grand,config.aggFn,dp):0,aggFn:config.aggFn,cellAccumulators:matrix,drillDownIndex:drillIndex,rowKeyParts:rkp,colKeyParts:ckp,rowFields:config.rowFields,colFields:config.colFields,metrics:{sourceRows:data.length,rowGroups:rows.length,columnGroups:cols.length,cells:rows.length*cols.length,nonEmptyCells:non,numericValues:num,estimatedMemoryMb:mem(rows.length,cols.length,data.length,config.aggFn,drill),aggregation:config.aggFn}};}
self.onmessage=(event)=>{const {id,data,config,showRowTotals,showColTotals,options}=event.data;try{self.postMessage({id,result:compute(data,config,showRowTotals,showColTotals,options??{})});}catch(error){self.postMessage({id,error:error?.message??String(error)});}};
`;
}

export function createInlinePivotWorkerFactory(): (() => Worker | null) | null {
  if (!isPivotWorkerSupported()) return null;
  return () => {
    const blob = new Blob([buildInlineWorkerSource()], { type: 'text/javascript' });
    const url = URL.createObjectURL(blob);
    const worker = new Worker(url);
    const terminate = worker.terminate.bind(worker);
    worker.terminate = () => {
      terminate();
      URL.revokeObjectURL(url);
    };
    return worker;
  };
}

function computeWithWorker<T>(
  data: T[],
  config: PivotConfig,
  showRowTotals: boolean,
  showColTotals: boolean,
  options: PivotAsyncOptions,
): Promise<PivotResult | null> {
  const factory = options.workerFactory ?? createInlinePivotWorkerFactory();
  const worker = factory?.();
  if (!worker) return Promise.reject(new Error('Pivot worker is not available'));
  const id = `pivot-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const timeoutMs = options.workerTimeoutMs ?? DEFAULT_WORKER_TIMEOUT_MS;
  return new Promise((resolve, reject) => {
    let settled = false;
    const cleanup = () => {
      settled = true;
      globalThis.clearTimeout(timeout);
      options.signal?.removeEventListener('abort', onAbort);
      worker.removeEventListener('message', onMessage);
      worker.removeEventListener('error', onError);
      worker.terminate();
    };
    const onAbort = () => {
      if (settled) return;
      cleanup();
      reject(new DOMException('Pivot computation cancelled', 'AbortError'));
    };
    const onMessage = (event: MessageEvent<WorkerResponse>) => {
      if (event.data?.id !== id || settled) return;
      cleanup();
      if (event.data.error) reject(new Error(event.data.error));
      else resolve(normalizeWorkerResult(event.data.result ?? null));
    };
    const onError = (event: ErrorEvent) => {
      if (settled) return;
      cleanup();
      reject(new Error(event.message || 'Pivot worker failed'));
    };
    const timeout = globalThis.setTimeout(() => {
      if (settled) return;
      cleanup();
      reject(new Error('Pivot worker timed out'));
    }, timeoutMs);
    options.signal?.addEventListener('abort', onAbort);
    worker.addEventListener('message', onMessage);
    worker.addEventListener('error', onError);
    worker.postMessage({ id, data, config, showRowTotals, showColTotals, options: { keepDrillDownIndex: options.keepDrillDownIndex, decimalPlaces: options.decimalPlaces } });
  });
}

export async function computePivotResultAsync<T>(
  data: T[],
  config: PivotConfig,
  showRowTotals: boolean,
  showColTotals: boolean,
  options: PivotAsyncOptions = {},
): Promise<PivotAsyncResult> {
  const startedAt = nowMs();
  const warnings: PivotAsyncWarning[] = [];
  const requestedStrategy = resolvePivotComputeStrategy(data, config, options);
  let strategy = requestedStrategy;
  options.onStatusChange?.('queued', { strategy, rows: data.length, estimatedCells: estimatePotentialPivotCells(data, config) });
  if (options.signal?.aborted) {
    warnings.push({ code: 'pivot-compute-cancelled', severity: 'info', message: 'Pivot computation was cancelled before it started.' });
    return { result: null, strategy, durationMs: 0, usedWorker: false, cancelled: true, warnings };
  }

  try {
    options.onStatusChange?.('running', { strategy, rows: data.length });
    if (strategy === 'worker') {
      try {
        const result = await computeWithWorker(data, config, showRowTotals, showColTotals, options);
        const durationMs = Math.round(nowMs() - startedAt);
        options.onStatusChange?.('completed', { strategy, rows: data.length, durationMs, usedWorker: true });
        return { result, strategy, durationMs, usedWorker: true, cancelled: false, warnings };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        const code = message.toLowerCase().includes('timed out') ? 'pivot-worker-timeout' : 'pivot-worker-failed';
        warnings.push({ code, severity: 'warning', message: `Pivot worker failed; falling back to cooperative compute. ${message}` });
        strategy = requestedStrategy === 'worker-unavailable-fallback' ? 'worker-unavailable-fallback' : 'cooperative';
      }
    }

    if (strategy === 'worker-unavailable-fallback') {
      warnings.push({ code: 'pivot-worker-unavailable', severity: 'warning', message: 'Pivot worker is unavailable; cooperative main-thread compute was used.' });
    }

    if (strategy !== 'sync') {
      await waitForBrowserYield(options.yieldMs ?? 16, options.signal);
    }
    const result = computeOptimizedPivotResult(data, config, showRowTotals, showColTotals, options);
    const durationMs = Math.round(nowMs() - startedAt);
    options.onStatusChange?.('completed', { strategy, rows: data.length, durationMs, usedWorker: false });
    return { result, strategy, durationMs, usedWorker: false, cancelled: false, warnings };
  } catch (error) {
    const cancelled = error instanceof DOMException && error.name === 'AbortError';
    const durationMs = Math.round(nowMs() - startedAt);
    options.onStatusChange?.(cancelled ? 'cancelled' : 'failed', { strategy, rows: data.length, durationMs, cancelled, warning: error instanceof Error ? error.message : String(error) });
    if (cancelled) warnings.push({ code: 'pivot-compute-cancelled', severity: 'info', message: 'Pivot computation was cancelled.' });
    else warnings.push({ code: 'pivot-worker-failed', severity: 'error', message: error instanceof Error ? error.message : String(error) });
    return { result: null, strategy, durationMs, usedWorker: false, cancelled, warnings };
  }
}

export function validatePivotAsyncReadiness(input: PivotAsyncReadinessInput): PivotAsyncWarning[] {
  const warnings: PivotAsyncWarning[] = [];
  const cells = input.estimatedCells ?? ((input.rowGroups ?? 0) * (input.columnGroups ?? 0));
  if (input.rows > 5000 || cells > 25000) {
    warnings.push({ code: 'pivot-async-recommended', severity: 'info', message: 'Async Pivot compute is recommended for this dataset.', meta: { rows: input.rows, cells } });
  }
  if ((input.rows > 15000 || cells > 75000) && input.mode !== 'worker') {
    warnings.push({ code: 'pivot-worker-recommended', severity: 'warning', message: 'Web Worker Pivot compute is recommended to avoid blocking the UI.', meta: { rows: input.rows, cells } });
  }
  if (input.rows > 100000 || cells > 250000) {
    warnings.push({ code: 'pivot-server-side-recommended', severity: 'warning', message: 'Server-side Pivot is recommended for very large analytics workloads.', meta: { rows: input.rows, cells } });
  }
  if (input.mode === 'worker' && input.workerSupported === false) {
    warnings.push({ code: 'pivot-worker-unavailable', severity: 'warning', message: 'Worker mode was requested, but this runtime does not support Web Workers.' });
  }
  return warnings;
}

export function summarizePivotMetrics(metrics?: PivotResultMetrics | null): string {
  if (!metrics) return 'Pivot metrics unavailable';
  return `${metrics.sourceRows.toLocaleString()} source rows · ${metrics.rowGroups.toLocaleString()} row groups · ${metrics.columnGroups.toLocaleString()} column groups · ${metrics.cells.toLocaleString()} cells · ${metrics.estimatedMemoryMb} MB estimated`;
}
