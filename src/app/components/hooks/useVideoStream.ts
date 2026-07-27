// src/app/components/hooks/useVideoStream.ts
import { useCallback, useEffect, useRef, useState } from "react";
import {
  dashboardDetectionsManager,
  simpleVideoWallManager,
  websocketManager,
  type BroadcastFrame,
} from "../../services/websocketManager";
import {
  getDetectionSnapshot,
  replaceRecentDetections,
  subscribeToDetections,
  updateDetectionAfterMutation,
  type Detection,
} from "./detectionStore";
import { normalizeDetectionPayloadList } from "./detectionPayload";

export type { Detection } from "./detectionStore";

export function updateDetectionInStore(
  logId: number,
  patch: Partial<Detection>,
): void {
  updateDetectionAfterMutation(logId, patch);
}

export function useDetectionSubscriber() {
  const [detections, setDetections] = useState<Detection[]>(() => [
    ...getDetectionSnapshot(),
  ]);
  const [isLoading, setIsLoading] = useState(() => detections.length === 0);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribeFromStore = subscribeToDetections((newDetections) => {
      setDetections([...newDetections]);
      setIsLoading(false);
    });

    // Match dashboard.html: the backend message is the authoritative snapshot.
    // Do not merge a month of REST history into it, otherwise stale cards remain.
    const unsubscribeFromRecentDetections =
      dashboardDetectionsManager.subscribeToRecentDetections((event) => {
        const normalized = normalizeDetectionPayloadList(event.detections);
        replaceRecentDetections(normalized, {
          mutationRefreshLogId: event.updated_log_id ?? null,
        });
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

    return () => {
      unsubscribeFromStore();
      unsubscribeFromRecentDetections();
      unsubscribeFromStatus();
    };
  }, []);

  const refresh = useCallback(async () => {
    setIsLoading(getDetectionSnapshot().length === 0);
    dashboardDetectionsManager.reconnect();
  }, []);

  const error = detections.length === 0 ? connectionError ?? "" : "";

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
