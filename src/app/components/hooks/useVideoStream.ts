// src/app/components/hooks/useVideoStream.ts
import { useCallback, useEffect, useRef, useState } from "react";
import {
  dashboardDetectionsManager,
  simpleVideoWallManager,
  websocketManager,
  type BroadcastFrame,
} from "../../services/websocketManager";
import {
  beginDetectionMutation,
  completeDetectionMutation,
  getDetectionSnapshot,
  mergeRecentDetections,
  replaceRecentDetections,
  rollbackDetectionMutation,
  subscribeToDetections,
  updateDetectionAfterMutation,
  type Detection,
  type DetectionMutationToken,
} from "./detectionStore";
import { normalizeDetectionPayloadList } from "./detectionPayload";
import { buildUrl, URLs } from "../../config/urls";
import { authFetch } from "../../providers/AuthProvider";

export type { Detection, DetectionMutationToken } from "./detectionStore";

const LIVE_DETECTION_POLL_INTERVAL_MS = 2500;

export function updateDetectionInStore(
  logId: number,
  patch: Partial<Detection>,
): void {
  updateDetectionAfterMutation(logId, patch);
}

export const beginDetectionStoreMutation = (
  logId: number,
  optimisticPatch: Partial<Detection>,
): DetectionMutationToken | null =>
  beginDetectionMutation(logId, optimisticPatch);

export const completeDetectionStoreMutation = (
  token: DetectionMutationToken | null,
  authoritativePatch: Partial<Detection>,
): boolean => completeDetectionMutation(token, authoritativePatch);

export const rollbackDetectionStoreMutation = (
  token: DetectionMutationToken | null,
): boolean => rollbackDetectionMutation(token);

export function useDetectionSubscriber() {
  const [detections, setDetections] = useState<Detection[]>(() => [
    ...getDetectionSnapshot(),
  ]);
  const [isLoading, setIsLoading] = useState(() => detections.length === 0);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [restError, setRestError] = useState<string | null>(null);
  const receivedRealtimeEventRef = useRef(false);
  const pollInFlightRef = useRef(false);

  const fetchRecentDetectionRows = useCallback(async (
    signal?: AbortSignal,
    includeThumbnails = true,
  ): Promise<Detection[]> => {
    const response = await authFetch(
      buildUrl(`${URLs.fastapi.logs}/filter`, {
        period: "all",
        include_thumbnails: includeThumbnails,
        skip: 0,
        limit: 100,
      }),
      { signal, cache: "no-store" },
    );
    if (!response.ok) {
      throw new Error(`دریافت لاگ‌ها با خطای ${response.status} مواجه شد.`);
    }
    return normalizeDetectionPayloadList(await response.json());
  }, []);

  const loadRecentDetections = useCallback(async (signal?: AbortSignal) => {
    try {
      const normalized = await fetchRecentDetectionRows(signal, true);
      // REST is bootstrap-only. Once any realtime event has arrived, an older HTTP
      // response must not add stale cards or overwrite the WebSocket state.
      if (!receivedRealtimeEventRef.current) replaceRecentDetections(normalized);
      setRestError(null);
      setIsLoading(false);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setRestError(error instanceof Error ? error.message : "خطا در دریافت لاگ‌ها");
      setIsLoading(false);
    }
  }, [fetchRecentDetectionRows]);

  const pollForNewDetections = useCallback(async (signal?: AbortSignal) => {
    if (pollInFlightRef.current) return;
    if (typeof document !== "undefined" && document.visibilityState !== "visible") return;

    pollInFlightRef.current = true;
    try {
      const normalized = await fetchRecentDetectionRows(signal, false);
      const currentIds = new Set(getDetectionSnapshot().map((item) => item.id));
      const newDetections = normalized.filter((item) => !currentIds.has(item.id));
      if (newDetections.length > 0) {
        // The current backend socket sends an initial snapshot and mutation
        // refreshes, but not every newly-created log. Merge only unseen rows so
        // the dashboard updates live without overwriting richer WebSocket media.
        mergeRecentDetections(newDetections);
        // Reopen only after discovering unseen rows. The backend sends its
        // enriched body/reference composition and authoritative classification
        // as the first recent_detections snapshot on each socket connection.
        dashboardDetectionsManager.reconnect();
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      // Poll failures are intentionally silent while existing data is visible;
      // the WebSocket and manual refresh remain active fallbacks.
    } finally {
      pollInFlightRef.current = false;
    }
  }, [fetchRecentDetectionRows]);

  useEffect(() => {
    const unsubscribeFromStore = subscribeToDetections((newDetections) => {
      setDetections([...newDetections]);
      setIsLoading(false);
    });

    // Match dashboard.html: the backend message is the authoritative snapshot.
    // Do not merge a month of REST history into it, otherwise stale cards remain.
    const unsubscribeFromRecentDetections =
      dashboardDetectionsManager.subscribeToRecentDetections((event) => {
        receivedRealtimeEventRef.current = true;
        const normalized = normalizeDetectionPayloadList(event.detections);
        const isMutationRefresh =
          event.reason === "log_updated" &&
          typeof event.updated_log_id === "number";

        if (isMutationRefresh) {
          mergeRecentDetections(normalized, {
            mutationRefreshLogId: event.updated_log_id,
          });
        } else {
          replaceRecentDetections(normalized);
        }
        setConnectionError(null);
        setIsLoading(false);
      });

    const unsubscribeFromStatus = dashboardDetectionsManager.subscribeToStatus(
      (snapshot) => {
        setIsConnected(snapshot.state === "connected");
        setConnectionError(
          snapshot.state === "disconnected" ? snapshot.error : null,
        );
      },
    );

    const controller = new AbortController();
    void loadRecentDetections(controller.signal);

    const pollTimer = window.setInterval(() => {
      void pollForNewDetections(controller.signal);
    }, LIVE_DETECTION_POLL_INTERVAL_MS);
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void pollForNewDetections(controller.signal);
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      controller.abort();
      window.clearInterval(pollTimer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      unsubscribeFromStore();
      unsubscribeFromRecentDetections();
      unsubscribeFromStatus();
    };
  }, [loadRecentDetections, pollForNewDetections]);

  const refresh = useCallback(async () => {
    setIsLoading(getDetectionSnapshot().length === 0);
    await loadRecentDetections();
    dashboardDetectionsManager.reconnect();
  }, [loadRecentDetections]);

  const error = detections.length === 0 ? restError ?? connectionError ?? "" : "";

  return { detections, isLoading, isConnected, error, refresh };
}

interface UseVideoStreamReturn {
  isConnected: boolean;
  isLoading: boolean;
  error: string | null;
  fps: number;
  frame: BroadcastFrame | null;
  reconnect: () => void;
}

export type VideoStreamMode = "ai" | "simple";

export function useVideoStream(
  cameraId: string,
  streamMode: VideoStreamMode = "ai",
): UseVideoStreamReturn {
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fps, setFps] = useState(0);
  const [frame, setFrame] = useState<BroadcastFrame | null>(null);

  const frameCountRef = useRef(0);
  const lastFpsUpdateRef = useRef(0);
  const hasFrameRef = useRef(false);

  const selectedManager = streamMode === "simple" ? simpleVideoWallManager : websocketManager;

  useEffect(() => {
    let active = true;
    const normalizedCameraId = cameraId.trim();
    frameCountRef.current = 0;
    lastFpsUpdateRef.current = Date.now();
    hasFrameRef.current = false;
    setIsConnected(false);
    setIsLoading(true);
    setError(null);
    setFps(0);
    setFrame(null);

    if (!normalizedCameraId) {
      setIsLoading(false);
      return () => {
        active = false;
      };
    }

    const unsubscribeFromFrames = selectedManager.subscribe(
      normalizedCameraId,
      (nextFrame) => {
        if (!active) return;

        hasFrameRef.current = true;
        frameCountRef.current += 1;
        const now = Date.now();
        const elapsedSeconds = (now - lastFpsUpdateRef.current) / 1000;
        if (elapsedSeconds >= 1) {
          setFps(Math.round(frameCountRef.current / elapsedSeconds));
          frameCountRef.current = 0;
          lastFpsUpdateRef.current = now;
        }

        setFrame(nextFrame);
        setIsConnected(true);
        setIsLoading(false);
        setError(null);
      },
    );

    const unsubscribeFromStatus = selectedManager.subscribeToStatus(
      (snapshot) => {
        if (!active) return;

        if (snapshot.state === "connected") {
          setIsConnected(true);
          setIsLoading(!hasFrameRef.current);
          setError(null);
          return;
        }

        if (snapshot.state === "connecting" || snapshot.state === "idle") {
          setIsConnected(false);
          setIsLoading(true);
          if (snapshot.state === "connecting") setError(null);
          return;
        }

        setIsConnected(false);
        setIsLoading(false);
        setError(snapshot.error || "اتصال ویدیو قطع شد");
      },
    );

    return () => {
      active = false;
      unsubscribeFromStatus();
      unsubscribeFromFrames();
    };
  }, [cameraId, selectedManager]);

  const reconnect = useCallback(() => {
    frameCountRef.current = 0;
    lastFpsUpdateRef.current = Date.now();
    hasFrameRef.current = false;
    setIsConnected(false);
    setIsLoading(true);
    setError(null);
    setFps(0);
    selectedManager.reconnect();
  }, [selectedManager]);

  return { isConnected, isLoading, error, fps, frame, reconnect };
}
