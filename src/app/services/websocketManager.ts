// src/app/services/websocketManager.ts
import { URLs } from "../config/urls";
import { authFetch } from "../providers/AuthProvider";


export type WebSocketApplication = "broadcast" | "video_wall" | "results";

type WebSocketTicketResponse = {
  ticket: string;
  expires_in: number;
};

class WebSocketTicketError extends Error {
  constructor(message: string, readonly retryable: boolean) {
    super(message);
    this.name = "WebSocketTicketError";
  }
}

const requestWebSocketTicket = async (application: WebSocketApplication): Promise<string> => {
  const response = await authFetch(URLs.fastapi.auth.websocketTicket, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      application,
      scope_type: "global",
      scope_id: 0,
    }),
  });

  if (!response.ok) {
    let message = "دریافت مجوز اتصال زنده انجام نشد";
    try {
      const payload = await response.json() as { detail?: unknown };
      if (typeof payload.detail === "string" && payload.detail.trim()) {
        message = payload.detail;
      }
    } catch {
      // Keep the stable fallback for non-JSON gateway/network responses.
    }
    throw new WebSocketTicketError(message, response.status !== 400 && response.status !== 403);
  }

  const payload = await response.json() as Partial<WebSocketTicketResponse>;
  if (typeof payload.ticket !== "string" || !payload.ticket.trim()) {
    throw new WebSocketTicketError("پاسخ مجوز اتصال زنده معتبر نیست", false);
  }
  return payload.ticket;
};

const appendWebSocketTicket = (url: string, ticket: string): string => {
  const separator = url.includes("?") ? "&" : "?";
  return `${url}${separator}ticket=${encodeURIComponent(ticket)}`;
};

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
  source_uri: string;
  name: string;
  enabled: boolean;
  tasks: string[];
  frame_width: number;
  frame_height: number;
  updated_at_jalali: string | null;
}

export interface CameraChangedEvent {
  type: "camera_changed";
  action: CameraChangeAction;
  source_uri: string;
  revision: number;
  camera: BroadcastCameraSummary | null;
}

export type BroadcastDetectionClassification = "known" | "unsure" | "unknown";

export interface BroadcastDetectionSummary {
  id: number;
  person: string;
  personnel_id?: number | null;
  area: string;
  full_name?: string | null;
  confidence: number;
  detection_time: string;
  face_image_base64?: string | null;
  body_image_64?: string | null;
  body_image_base64?: string | null;
  image_kind?: string | null;
  access_granted?: boolean | null;
  counts_for_attendance?: boolean | null;
  classification: BroadcastDetectionClassification;
  room_id?: number | null;
  room_name?: string | null;
  camera_id?: string | number | null;
  camera_name?: string | null;
  section_name?: string | null;
  building_name?: string | null;
  log_type?: string | null;
  ref_img_id?: number | null;
  updated_at?: string | null;
  updated_at_utc?: string | null;
}

export interface RecentDetectionsEvent {
  type: "recent_detections";
  detections: BroadcastDetectionSummary[];
  count: number;
  limit: number;
  reason?: string | null;
  updated_log_id?: number | null;
}

type FrameListener = (frame: BroadcastFrame) => void;
type StatusListener = (snapshot: BroadcastConnectionSnapshot) => void;
type CameraChangeListener = (event: CameraChangedEvent) => void;
type RecentDetectionsListener = (event: RecentDetectionsEvent) => void;

const RECONNECT_DELAYS_MS = [1_000, 2_000, 4_000, 8_000, 15_000];
const DEFAULT_RECENT_DETECTIONS_LIMIT = 50;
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
    (tasks !== undefined && !isStringArray(tasks))
  ) {
    throw new Error("Incomplete broadcast frame header");
  }

  return {
    source_id: sourceId,
    frame_index: frameIndex,
    tasks: tasks ?? [],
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


const asNullableString = (value: unknown): string | null | undefined => {
  if (value === null) return null;
  return typeof value === "string" ? value : undefined;
};

const asNullableNumber = (value: unknown): number | null | undefined => {
  if (value === null) return null;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
};

const asNullableBoolean = (value: unknown): boolean | null | undefined => {
  if (value === null) return null;
  return typeof value === "boolean" ? value : undefined;
};

const isDetectionClassification = (
  value: unknown,
): value is BroadcastDetectionClassification =>
  value === "known" || value === "unsure" || value === "unknown";

export const parseBroadcastDetection = (
  value: unknown,
): BroadcastDetectionSummary | null => {
  if (!isRecord(value)) return null;

  const id = asNullableNumber(value.id ?? value.log_id);
  if (
    id === null ||
    id === undefined ||
    !Number.isInteger(id) ||
    id <= 0
  ) {
    return null;
  }

  // `dashboard.html` treats the message as a tolerant recent-detection snapshot:
  // only the id is mandatory. Missing optional fields must not drop the card.
  const confidence = asNullableNumber(value.confidence) ?? 0;
  const detectionTime =
    asNullableString(value.detection_time) ??
    asNullableString(value.detection_time_local) ??
    asNullableString(value.detection_time_utc) ??
    asNullableString(value.detection_time_jalali) ??
    "";
  const classification = isDetectionClassification(value.classification)
    ? value.classification
    : "unknown";
  const person = asNullableString(value.person);
  const fullName = asNullableString(value.full_name);
  const area = asNullableString(value.area);
  const detection: BroadcastDetectionSummary = {
    id,
    // Preserve the backend identity key. `full_name` is display-only and must not
    // replace the national code / "unknown" marker used for reconciliation.
    person: person?.trim() || "Unknown",
    area: area?.trim() || "",
    confidence,
    detection_time: detectionTime,
    classification,
  };

  const stringFields = [
    "full_name",
    "face_image_base64",
    "body_image_64",
    "body_image_base64",
    "image_kind",
    "room_name",
    "camera_name",
    "section_name",
    "building_name",
    "log_type",
    "updated_at",
    "updated_at_utc",
  ] as const;
  stringFields.forEach((field) => {
    const parsed = asNullableString(value[field]);
    if (parsed !== undefined) {
      (detection as unknown as Record<string, unknown>)[field] = parsed;
    }
  });

  const numberFields = ["personnel_id", "room_id", "ref_img_id"] as const;
  numberFields.forEach((field) => {
    const parsed = asNullableNumber(value[field]);
    if (parsed !== undefined) {
      (detection as unknown as Record<string, unknown>)[field] = parsed;
    }
  });

  const accessGranted = asNullableBoolean(value.access_granted);
  if (accessGranted !== undefined) detection.access_granted = accessGranted;
  const countsForAttendance = asNullableBoolean(value.counts_for_attendance);
  if (countsForAttendance !== undefined) {
    detection.counts_for_attendance = countsForAttendance;
  }

  const cameraId = value.camera_id;
  if (
    cameraId === null ||
    typeof cameraId === "string" ||
    (typeof cameraId === "number" && Number.isFinite(cameraId))
  ) {
    detection.camera_id = cameraId;
  }

  return detection;
};

export const parseRecentDetectionsEvent = (
  value: unknown,
): RecentDetectionsEvent | null => {
  if (!isRecord(value) || value.type !== "recent_detections" || !Array.isArray(value.detections)) {
    return null;
  }

  const detections = value.detections.flatMap((item) => {
    const parsed = parseBroadcastDetection(item);
    return parsed ? [parsed] : [];
  });
  const rawCount = asNullableNumber(value.count);
  const rawLimit = asNullableNumber(value.limit);
  const updatedLogId = asNullableNumber(value.updated_log_id);

  return {
    type: "recent_detections",
    detections,
    count:
      rawCount !== null && rawCount !== undefined && rawCount >= 0
        ? Math.floor(rawCount)
        : detections.length,
    limit:
      rawLimit !== null &&
      rawLimit !== undefined &&
      Number.isFinite(rawLimit) &&
      rawLimit > 0
        ? Math.floor(rawLimit)
        : DEFAULT_RECENT_DETECTIONS_LIMIT,
    reason: asNullableString(value.reason),
    updated_log_id:
      updatedLogId !== null &&
      updatedLogId !== undefined &&
      Number.isInteger(updatedLogId) &&
      updatedLogId > 0
        ? updatedLogId
        : null,
  };
};

const parseCameraSummary = (value: unknown): BroadcastCameraSummary | null => {
  if (value === null) return null;
  if (!isRecord(value)) return null;

  if (
    typeof value.source_uri !== "string" ||
    typeof value.name !== "string" ||
    typeof value.enabled !== "boolean" ||
    !isStringArray(value.tasks) ||
    typeof value.frame_width !== "number" ||
    typeof value.frame_height !== "number" ||
    !(value.updated_at_jalali === null || typeof value.updated_at_jalali === "string")
  ) {
    return null;
  }

  return {
    source_uri: value.source_uri,
    name: value.name,
    enabled: value.enabled,
    tasks: value.tasks,
    frame_width: value.frame_width,
    frame_height: value.frame_height,
    updated_at_jalali: value.updated_at_jalali,
  };
};

const parseCameraChangedEvent = (value: unknown): CameraChangedEvent | null => {
  if (!isRecord(value) || value.type !== "camera_changed") return null;

  if (
    (value.action !== "created" &&
      value.action !== "updated" &&
      value.action !== "deleted") ||
    typeof value.source_uri !== "string" ||
    typeof value.revision !== "number" ||
    !Number.isFinite(value.revision)
  ) {
    return null;
  }

  return {
    type: "camera_changed",
    action: value.action,
    source_uri: value.source_uri,
    revision: value.revision,
    camera: parseCameraSummary(value.camera),
  };
};

export class WebSocketManager {
  private socket: WebSocket | null = null;
  private readonly frameListeners = new Map<string, Set<FrameListener>>();
  private readonly statusListeners = new Set<StatusListener>();
  private readonly cameraChangeListeners = new Set<CameraChangeListener>();
  private readonly recentDetectionsListeners = new Set<RecentDetectionsListener>();
  private latestRecentDetectionsEvent: RecentDetectionsEvent | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private idleDisconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempt = 0;
  private connectionConsumers = 0;
  private automaticReconnectBlocked = false;
  private openingSocket = false;
  private snapshot: BroadcastConnectionSnapshot = {
    state: "idle",
    error: null,
    closeCode: null,
    closeReason: null,
  };

  constructor(
    private readonly url: string,
    private readonly connectionLabel = "پخش زنده دوربین و لاگ‌ها",
    private readonly application?: WebSocketApplication,
  ) {}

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

  subscribeToRecentDetections(listener: RecentDetectionsListener): () => void {
    this.recentDetectionsListeners.add(listener);
    this.retainConnection();

    // Remounts may happen while the same socket is still open (React strict mode
    // and layout transitions). Replay only this socket session's latest payload.
    if (this.latestRecentDetectionsEvent) {
      listener({
        ...this.latestRecentDetectionsEvent,
        detections: [...this.latestRecentDetectionsEvent.detections],
      });
    }

    let active = true;
    return () => {
      if (!active) return;
      active = false;
      this.recentDetectionsListeners.delete(listener);
      this.releaseConnection();
    };
  }

  reconnect(): void {
    if (this.connectionConsumers === 0) return;

    this.latestRecentDetectionsEvent = null;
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
    if (this.openingSocket) return;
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

    // A new socket session must never replay payloads from the previous one.
    this.latestRecentDetectionsEvent = null;
    this.openingSocket = true;
    void this.createSocket();
  }

  private async createSocket(): Promise<void> {
    let socketUrl = this.url;
    try {
      if (this.application) {
        const ticket = await requestWebSocketTicket(this.application);
        if (this.connectionConsumers === 0) {
          this.openingSocket = false;
          return;
        }
        socketUrl = appendWebSocketTicket(this.url, ticket);
      }

      const socket = new WebSocket(socketUrl);
      this.openingSocket = false;
      this.attachSocket(socket);
    } catch (error) {
      this.openingSocket = false;
      const retryable = !(error instanceof WebSocketTicketError) || error.retryable;
      this.handleConnectionFailure(
        error instanceof Error ? error.message : "Unable to create WebSocket",
        retryable,
      );
    }
  }

  private attachSocket(socket: WebSocket): void {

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
      this.updateSnapshot({ error: `خطا در اتصال ${this.connectionLabel}` });
    };

    socket.onclose = (event) => {
      if (this.socket !== socket) return;
      this.socket = null;
      this.latestRecentDetectionsEvent = null;

      const retryable = !NON_RETRYABLE_CLOSE_CODES.has(event.code);
      this.automaticReconnectBlocked = !retryable;

      const error =
        event.code === 1013
          ? `${this.connectionLabel} در سمت سرور غیرفعال است`
          : event.reason ||
            (event.code === 1000
              ? "اتصال زنده توسط سرور بسته شد"
              : `اتصال ${this.connectionLabel} قطع شد`);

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
    // The metadata-only dashboard socket can receive one frame_metadata JSON
    // message per camera frame. Skip those hot-path messages before JSON.parse;
    // the dashboard only needs recent_detections and camera_changed events.
    if (rawMessage.includes('"type":"frame_metadata"') ||
        rawMessage.includes('"type": "frame_metadata"')) {
      return;
    }

    try {
      const payload = JSON.parse(rawMessage) as unknown;
      if (isRecord(payload) && payload.type === "keepalive") return;

      const recentDetections = parseRecentDetectionsEvent(payload);
      if (recentDetections) {
        this.latestRecentDetectionsEvent = recentDetections;
        this.recentDetectionsListeners.forEach((listener) => {
          try {
            listener(recentDetections);
          } catch (error) {
            console.error("Recent detections subscriber failed", error);
          }
        });
        return;
      }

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

  private handleConnectionFailure(message: string, retryable = true): void {
    this.socket = null;
    this.automaticReconnectBlocked = !retryable;
    this.updateSnapshot({
      state: "disconnected",
      error: message,
      closeCode: null,
      closeReason: null,
    });
    if (retryable) this.scheduleReconnect();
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
    this.latestRecentDetectionsEvent = null;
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
  "پخش زنده دوربین و لاگ‌ها",
  "broadcast",
);

export const dashboardDetectionsManager = new WebSocketManager(
  URLs.websocket.recentDetections,
  "لاگ‌های زنده داشبورد",
  "broadcast",
);

export const simpleVideoWallManager = new WebSocketManager(
  URLs.websocket.videoWall,
  "دیوار ویدیویی ساده",
  "video_wall",
);
