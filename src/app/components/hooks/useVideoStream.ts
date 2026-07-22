// src/app/components/hooks/useVideoStream.ts
import { useCallback, useEffect, useRef, useState } from "react";
import {
  websocketManager,
  type BroadcastFrame,
} from "../../services/websocketManager";
import {
  getDetectionSnapshot,
  subscribeToDetections,
  updateDetectionAfterMutation,
  type Detection,
} from "./detectionStore";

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

  useEffect(
    () =>
      subscribeToDetections((newDetections) => {
        setDetections([...newDetections]);
      }),
    [],
  );

  return { detections };
}

interface UseVideoStreamReturn {
  isConnected: boolean;
  isLoading: boolean;
  error: string | null;
  fps: number;
  frame: BroadcastFrame | null;
  reconnect: () => void;
}

export function useVideoStream(cameraId: string): UseVideoStreamReturn {
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fps, setFps] = useState(0);
  const [frame, setFrame] = useState<BroadcastFrame | null>(null);

  const frameCountRef = useRef(0);
  const lastFpsUpdateRef = useRef(0);
  const hasFrameRef = useRef(false);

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

    const unsubscribeFromFrames = websocketManager.subscribe(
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

    const unsubscribeFromStatus = websocketManager.subscribeToStatus(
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
  }, [cameraId]);

  const reconnect = useCallback(() => {
    frameCountRef.current = 0;
    lastFpsUpdateRef.current = Date.now();
    hasFrameRef.current = false;
    setIsConnected(false);
    setIsLoading(true);
    setError(null);
    setFps(0);
    websocketManager.reconnect();
  }, []);

  return { isConnected, isLoading, error, fps, frame, reconnect };
}
