import { useState, useEffect, useCallback, useRef } from "react";

export function useAbortFetch<T>(
  fetcher: (signal: AbortSignal) => Promise<T>,
  deps: React.DependencyList,
  delay = 300
) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const abortRef = useRef<AbortController | null>(null);

  const run = useCallback(async () => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    setError("");
    try {
      const result = await fetcher(ctrl.signal);
      if (!ctrl.signal.aborted) setData(result);
    } catch (e: any) {
      if (e?.name !== "AbortError" && !ctrl.signal.aborted) {
        setError(e?.message || "خطا");
      }
    } finally {
      if (!ctrl.signal.aborted) setLoading(false);
    }
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const t = setTimeout(run, delay);
    return () => { clearTimeout(t); abortRef.current?.abort(); };
  }, [run, delay]);

  return { data, loading, error, refetch: run };
}