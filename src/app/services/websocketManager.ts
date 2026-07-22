// src/app/services/websocketManager.ts
import { URLs } from "../config/urls";

export interface BroadcastFrameHeader {
  source_id: string;
  frame_index: number;
  tasks: string[];
}

export interface BroadcastFrame {
  sourceId: string;
  frameIndex: number;
  tasks: string[];
  blob: Blob;
  receivedAt: number;
}

export type BroadcastConnectionState =
  | "idle"
  | "connecting"
  | "connected"
  | "disconnected";

export interface BroadcastConnectionSnapshot {
  state: BroadcastConnectionState;
  error: string | null;
  closeCode: number | null;
  closeReason: string | null;
}

export type CameraChangeAction = "created" | "updated" | "deleted";

export interface BroadcastCameraSummary {
  camera_id: string;
  name: string;
  enabled: boolean;
  tasks: string[];
  frame_width: number;
  frame_height: number;
  updated_at_utc: string;
}

export interface CameraChangedEvent {
  type: "camera_changed";
  action: CameraChangeAction;
  camera_id: string;
  revision: number;
  camera: BroadcastCameraSummary | null;
}

type FrameListener = (frame: BroadcastFrame) => void;
type StatusListener = (snapshot: BroadcastConnectionSnapshot) => void;
type CameraChangeListener = (event: CameraChangedEvent) => void;

const RECONNECT_DELAYS_MS = [1_000, 2_000, 4_000, 8_000, 15_000];
const IDLE_DISCONNECT_DELAY_MS = 750;
const NON_RETRYABLE_CLOSE_CODES = new Set([1000, 1003, 1008, 1013]);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

const parseFrameHeader = (value: unknown): BroadcastFrameHeader => {
  if (!isRecord(value)) {
    throw new Error("Invalid broadcast frame header");
  }

  const { source_id: sourceId, frame_index: frameIndex, tasks } = value;
  if (
    typeof sourceId !== "string" ||
    sourceId.length === 0 ||
    typeof frameIndex !== "number" ||
    !Number.isFinite(frameIndex) ||
    !isStringArray(tasks)
  ) {
    throw new Error("Incomplete broadcast frame header");
  }

  return {
    source_id: sourceId,
    frame_index: frameIndex,
    tasks,
  };
};

export const decodeBroadcastFrame = (buffer: ArrayBuffer): BroadcastFrame => {
  if (buffer.byteLength < 5) {
    throw new Error("Broadcast packet is too short");
  }

  const view = new DataView(buffer);
  const headerLength = view.getUint32(0, false);
  const jpegOffset = 4 + headerLength;

  if (headerLength === 0 || jpegOffset > buffer.byteLength) {
    throw new Error("Broadcast packet header length is invalid");
  }

  if (jpegOffset === buffer.byteLength) {
    throw new Error("Broadcast packet contains an empty JPEG payload");
  }

  const headerBytes = new Uint8Array(buffer, 4, headerLength);
  const headerText = new TextDecoder("utf-8", { fatal: true }).decode(headerBytes);
  const header = parseFrameHeader(JSON.parse(headerText) as unknown);
  const jpegBytes = buffer.slice(jpegOffset);

  return {
    sourceId: header.source_id,
    frameIndex: header.frame_index,
    tasks: header.tasks,
    blob: new Blob([jpegBytes], { type: "image/jpeg" }),
    receivedAt: Date.now(),
  };
};

const parseCameraSummary = (value: unknown): BroadcastCameraSummary | null => {
  if (value === null) return null;
  if (!isRecord(value)) return null;

  if (
    typeof value.camera_id !== "string" ||
    typeof value.name !== "string" ||
    typeof value.enabled !== "boolean" ||
    !isStringArray(value.tasks) ||
    typeof value.frame_width !== "number" ||
    typeof value.frame_height !== "number" ||
    typeof value.updated_at_utc !== "string"
  ) {
    return null;
  }

  return {
    camera_id: value.camera_id,
    name: value.name,
    enabled: value.enabled,
    tasks: value.tasks,
    frame_width: value.frame_width,
    frame_height: value.frame_height,
    updated_at_utc: value.updated_at_utc,
  };
};

const parseCameraChangedEvent = (value: unknown): CameraChangedEvent | null => {
  if (!isRecord(value) || value.type !== "camera_changed") return null;

  if (
    (value.action !== "created" &&
      value.action !== "updated" &&
      value.action !== "deleted") ||
    typeof value.camera_id !== "string" ||
    typeof value.revision !== "number" ||
    !Number.isFinite(value.revision)
  ) {
    return null;
  }

  return {
    type: "camera_changed",
    action: value.action,
    camera_id: value.camera_id,
    revision: value.revision,
    camera: parseCameraSummary(value.camera),
  };
};

class WebSocketManager {
  private socket: WebSocket | null = null;
  private readonly frameListeners = new Map<string, Set<FrameListener>>();
  private readonly statusListeners = new Set<StatusListener>();
  private readonly cameraChangeListeners = new Set<CameraChangeListener>();
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private idleDisconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempt = 0;
  private connectionConsumers = 0;
  private automaticReconnectBlocked = false;
  private snapshot: BroadcastConnectionSnapshot = {
    state: "idle",
    error: null,
    closeCode: null,
    closeReason: null,
  };

  constructor(private readonly url: string) {}

  subscribe(sourceId: string, listener: FrameListener): () => void {
    const normalizedSourceId = sourceId.trim();
    if (!normalizedSourceId) {
      throw new Error("A source_id is required for a video subscription");
    }

    let listeners = this.frameListeners.get(normalizedSourceId);
    if (!listeners) {
      listeners = new Set<FrameListener>();
      this.frameListeners.set(normalizedSourceId, listeners);
    }
    listeners.add(listener);
    this.retainConnection();

    let active = true;
    return () => {
      if (!active) return;
      active = false;
      const sourceListeners = this.frameListeners.get(normalizedSourceId);
      sourceListeners?.delete(listener);
      if (sourceListeners?.size === 0) {
        this.frameListeners.delete(normalizedSourceId);
      }
      this.releaseConnection();
    };
  }

  subscribeToStatus(listener: StatusListener): () => void {
    this.statusListeners.add(listener);
    listener({ ...this.snapshot });
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  subscribeToCameraChanges(listener: CameraChangeListener): () => void {
    this.cameraChangeListeners.add(listener);
    this.retainConnection();

    let active = true;
    return () => {
      if (!active) return;
      active = false;
      this.cameraChangeListeners.delete(listener);
      this.releaseConnection();
    };
  }

  reconnect(): void {
    if (this.connectionConsumers === 0) return;

    this.automaticReconnectBlocked = false;
    this.reconnectAttempt = 0;
    this.clearReconnectTimer();
    this.clearIdleDisconnectTimer();
    this.closeCurrentSocket(4000, "Manual reconnect");
    this.openSocket(true);
  }

  isConnected(): boolean {
    return this.socket?.readyState === WebSocket.OPEN;
  }

  private retainConnection(): void {
    this.connectionConsumers += 1;
    this.clearIdleDisconnectTimer();
    this.openSocket(false);
  }

  private releaseConnection(): void {
    this.connectionConsumers = Math.max(0, this.connectionConsumers - 1);
    if (this.connectionConsumers > 0 || this.idleDisconnectTimer) return;

    this.idleDisconnectTimer = setTimeout(() => {
      this.idleDisconnectTimer = null;
      if (this.connectionConsumers > 0) return;

      this.clearReconnectTimer();
      this.reconnectAttempt = 0;
      this.automaticReconnectBlocked = false;
      this.closeCurrentSocket(1000, "No active video subscribers");
      this.updateSnapshot({
        state: "idle",
        error: null,
        closeCode: null,
        closeReason: null,
      });
    }, IDLE_DISCONNECT_DELAY_MS);
  }

  private openSocket(force: boolean): void {
    if (this.connectionConsumers === 0) return;
    if (!force && this.automaticReconnectBlocked) return;
    if (typeof WebSocket === "undefined") return;
    if (
      this.socket?.readyState === WebSocket.OPEN ||
      this.socket?.readyState === WebSocket.CONNECTING
    ) {
      return;
    }

    this.updateSnapshot({
      state: "connecting",
      error: null,
      closeCode: null,
      closeReason: null,
    });

    let socket: WebSocket;
    try {
      socket = new WebSocket(this.url);
    } catch (error) {
      this.handleConnectionFailure(
        error instanceof Error ? error.message : "Unable to create WebSocket",
      );
      return;
    }

    socket.binaryType = "arraybuffer";
    this.socket = socket;

    socket.onopen = () => {
      if (this.socket !== socket) return;
      this.reconnectAttempt = 0;
      this.automaticReconnectBlocked = false;
      this.updateSnapshot({
        state: "connected",
        error: null,
        closeCode: null,
        closeReason: null,
      });
    };

    socket.onmessage = (event) => {
      if (this.socket !== socket) return;
      void this.handleMessage(event.data, socket);
    };

    socket.onerror = () => {
      if (this.socket !== socket) return;
      this.updateSnapshot({ error: "خطا در اتصال وب‌سوکت ویدیو" });
    };

    socket.onclose = (event) => {
      if (this.socket !== socket) return;
      this.socket = null;

      const retryable = !NON_RETRYABLE_CLOSE_CODES.has(event.code);
      this.automaticReconnectBlocked = !retryable;

      const error =
        event.code === 1013
          ? "پخش ویدیو در سمت سرور غیرفعال است"
          : event.reason ||
            (event.code === 1000
              ? "اتصال ویدیو توسط سرور بسته شد"
              : "اتصال ویدیو قطع شد");

      this.updateSnapshot({
        state: "disconnected",
        error,
        closeCode: event.code,
        closeReason: event.reason || null,
      });

      if (retryable) {
        this.scheduleReconnect();
      }
    };
  }

  private async handleMessage(
    data: string | ArrayBuffer | Blob,
    socket: WebSocket,
  ): Promise<void> {
    if (typeof data === "string") {
      this.handleControlMessage(data);
      return;
    }

    try {
      const buffer = data instanceof Blob ? await data.arrayBuffer() : data;
      if (this.socket !== socket) return;
      const frame = decodeBroadcastFrame(buffer);
      this.frameListeners.get(frame.sourceId)?.forEach((listener) => {
        try {
          listener(frame);
        } catch (error) {
          console.error("Video frame subscriber failed", error);
        }
      });
    } catch (error) {
      console.warn(
        "Ignored malformed broadcast WebSocket message",
        error instanceof Error ? error.message : error,
      );
    }
  }

  private handleControlMessage(rawMessage: string): void {
    try {
      const payload = JSON.parse(rawMessage) as unknown;
      if (isRecord(payload) && payload.type === "keepalive") return;

      const cameraChange = parseCameraChangedEvent(payload);
      if (!cameraChange) return;

      this.cameraChangeListeners.forEach((listener) => {
        try {
          listener(cameraChange);
        } catch (error) {
          console.error("Camera change subscriber failed", error);
        }
      });
    } catch (error) {
      console.warn(
        "Ignored invalid broadcast control message",
        error instanceof Error ? error.message : error,
      );
    }
  }

  private handleConnectionFailure(message: string): void {
    this.socket = null;
    this.updateSnapshot({
      state: "disconnected",
      error: message,
      closeCode: null,
      closeReason: null,
    });
    this.scheduleReconnect();
  }

  private scheduleReconnect(): void {
    if (
      this.connectionConsumers === 0 ||
      this.automaticReconnectBlocked ||
      this.reconnectTimer
    ) {
      return;
    }

    const delay =
      RECONNECT_DELAYS_MS[
        Math.min(this.reconnectAttempt, RECONNECT_DELAYS_MS.length - 1)
      ];
    this.reconnectAttempt += 1;

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.openSocket(false);
    }, delay);
  }

  private closeCurrentSocket(code: number, reason: string): void {
    const socket = this.socket;
    this.socket = null;
    if (!socket) return;

    socket.onopen = null;
    socket.onmessage = null;
    socket.onerror = null;
    socket.onclose = null;

    if (
      socket.readyState === WebSocket.OPEN ||
      socket.readyState === WebSocket.CONNECTING
    ) {
      socket.close(code, reason);
    }
  }

  private clearReconnectTimer(): void {
    if (!this.reconnectTimer) return;
    clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
  }

  private clearIdleDisconnectTimer(): void {
    if (!this.idleDisconnectTimer) return;
    clearTimeout(this.idleDisconnectTimer);
    this.idleDisconnectTimer = null;
  }

  private updateSnapshot(
    patch: Partial<BroadcastConnectionSnapshot>,
  ): void {
    this.snapshot = { ...this.snapshot, ...patch };
    const nextSnapshot = { ...this.snapshot };
    this.statusListeners.forEach((listener) => {
      try {
        listener(nextSnapshot);
      } catch (error) {
        console.error("WebSocket status subscriber failed", error);
      }
    });
  }
}

export const websocketManager = new WebSocketManager(
  URLs.websocket.broadcast,
);
