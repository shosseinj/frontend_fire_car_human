// src/components/ui/ag-grid-table/telemetryAdapter.example.ts
import type { AGGridTelemetryAdapter, AGGridTelemetryEvent } from './gridTelemetry';

interface CreateTelemetryAdapterOptions {
  endpoint: string;
  getAuthToken?: () => string | undefined;
  batchSize?: number;
  flushIntervalMs?: number;
}

/**
 * Example adapter for shipping AGGridTable telemetry to your backend.
 * Keep this file as a reference and move the implementation to your app layer if needed.
 */
export function createAGGridTelemetryHttpAdapter({
  endpoint,
  getAuthToken,
  batchSize = 20,
  flushIntervalMs = 5000,
}: CreateTelemetryAdapterOptions): AGGridTelemetryAdapter {
  let queue: AGGridTelemetryEvent[] = [];
  let timer: number | null = null;

  const flush = async () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }

    const batch = queue;
    queue = [];
    if (batch.length === 0) return;

    const token = getAuthToken?.();
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ events: batch }),
      keepalive: true,
    });

    if (!response.ok) {
      queue = [...batch, ...queue].slice(-100);
      throw new Error(`Telemetry request failed with ${response.status}`);
    }
  };

  const scheduleFlush = () => {
    if (timer || typeof window === 'undefined') return;
    timer = window.setTimeout(() => void flush(), flushIntervalMs);
  };

  return {
    emit(event) {
      queue.push(event);
      if (queue.length >= batchSize) return flush();
      scheduleFlush();
    },
    flush,
  };
}
