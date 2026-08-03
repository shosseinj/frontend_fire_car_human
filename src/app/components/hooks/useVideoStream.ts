// src/app/components/hooks/useVideoStream.ts
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  dashboardDetectionsManager,
  simpleVideoWallManager,
  websocketManager,
  type BroadcastFrame,
} from "../../services/websocketManager";
import {
  addNewDetection,
  beginDetectionMutation,
  clearDetectionSnapshot,
  completeDetectionMutation,
  getDetectionSnapshot,
  rollbackDetectionMutation,
  subscribeToDetections,
  updateDetectionAfterMutation,
  type Detection,
  type DetectionMutationToken,
} from "./detectionStore";
import { applyRecentDetectionsEvent } from "./recentDetectionsSync";

export type { Detection, DetectionMutationToken } from "./detectionStore";

export function updateDetectionInStore(
  logId: number,
  patch: Partial<Detection>,
): void {
  updateDetectionAfterMutation(logId, patch);
}

export const beginDetectionStoreMutation = (
  logId: number,
  optimisticPatch: Partial<Detection>,
  fallback?: Detection,
): DetectionMutationToken | null => {
  let token = beginDetectionMutation(logId, optimisticPatch);
  if (!token && fallback) {
    // A React remount or socket status transition can briefly leave the shared
    // store behind the card already rendered by the current subscriber. Seed
    // that exact live card and retry so drag/drop is still immediate.
    addNewDetection({ ...fallback, id: logId });
    token = beginDetectionMutation(logId, optimisticPatch);
  }
  return token;
};

export const completeDetectionStoreMutation = (
  token: DetectionMutationToken | null,
  authoritativePatch: Partial<Detection>,
): boolean => completeDetectionMutation(token, authoritativePatch);

export const rollbackDetectionStoreMutation = (
  token: DetectionMutationToken | null,
): boolean => rollbackDetectionMutation(token);

export function useDetectionSubscriber() {
  // Reuse the store only while the same dashboard WebSocket session is still
  // connected. This makes React remounts and quick page returns instant without
  // restoring stale data from an older socket session.
  const [detections, setDetections] = useState<Detection[]>(() =>
    dashboardDetectionsManager.isConnected() ? [...getDetectionSnapshot()] : [],
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  useLayoutEffect(() => {
    const unsubscribeFromStore = subscribeToDetections((newDetections) => {
      setDetections([...newDetections]);
      setIsLoading(false);
    });

    // Match dashboard.html: the backend message is the authoritative snapshot.
    // Do not merge a month of REST history into it, otherwise stale cards remain.
    const unsubscribeFromRecentDetections =
      dashboardDetectionsManager.subscribeToRecentDetections((event) => {
        applyRecentDetectionsEvent(event);
        setConnectionError(null);
        setIsLoading(false);
      });

    const unsubscribeFromStatus = dashboardDetectionsManager.subscribeToStatus(
      (snapshot) => {
        const connected = snapshot.state === "connected";
        setIsConnected(connected);

        // A new/reconnecting socket has not delivered its authoritative snapshot
        // yet. Clear the previous session immediately instead of flashing stale
        // cards while the new connection is opening.
        if (!connected) {
          clearDetectionSnapshot();
          setDetections([]);
          setIsLoading(snapshot.state === "connecting" || snapshot.state === "idle");
        }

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

  const refresh = useCallback(() => {
    setIsLoading(getDetectionSnapshot().length === 0);
    setConnectionError(null);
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
