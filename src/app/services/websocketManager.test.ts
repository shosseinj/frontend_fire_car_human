import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  WebSocketManager,
  parseBroadcastDetection,
  parseRecentDetectionsEvent,
} from "./websocketManager";

class FakeWebSocket {
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static readonly CLOSING = 2;
  static readonly CLOSED = 3;
  static instances: FakeWebSocket[] = [];

  readonly url: string;
  binaryType: BinaryType = "blob";
  readyState = FakeWebSocket.CONNECTING;
  onopen: ((event: Event) => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  onclose: ((event: CloseEvent) => void) | null = null;

  constructor(url: string | URL) {
    this.url = String(url);
    FakeWebSocket.instances.push(this);
  }

  open() {
    this.readyState = FakeWebSocket.OPEN;
    this.onopen?.(new Event("open"));
  }

  emitJson(payload: unknown) {
    this.onmessage?.(
      new MessageEvent("message", { data: JSON.stringify(payload) }),
    );
  }

  close(code = 1000, reason = "") {
    this.readyState = FakeWebSocket.CLOSED;
    this.onclose?.({ code, reason, wasClean: code === 1000 } as CloseEvent);
  }
}

describe("recent detection WebSocket parsing", () => {
  it("preserves all image fields supplied by the socket", () => {
    expect(
      parseBroadcastDetection({
        id: "12",
        body_image_64: "legacy-body",
        body_image_base64: "composed-body",
        face_image_base64: "face",
        image_kind: "body",
      }),
    ).toMatchObject({
      id: 12,
      body_image_64: "legacy-body",
      body_image_base64: "composed-body",
      face_image_base64: "face",
      image_kind: "body",
    });
  });

  it("accepts numeric-string updated_log_id values", () => {
    expect(
      parseRecentDetectionsEvent({
        type: "recent_detections",
        detections: [{ id: 12 }],
        count: "1",
        reason: "log_updated",
        updated_log_id: "12",
        limit: "50",
      }),
    ).toMatchObject({
      count: 1,
      reason: "log_updated",
      updated_log_id: 12,
      limit: 50,
    });
  });

  it("defaults a missing recent-detection limit to 50", () => {
    expect(
      parseRecentDetectionsEvent({
        type: "recent_detections",
        detections: [{ id: 12 }],
        count: 1,
      }),
    ).toMatchObject({ limit: 50 });
  });
});

describe("WebSocketManager recent detection lifecycle", () => {
  const originalWebSocket = globalThis.WebSocket;

  beforeEach(() => {
    FakeWebSocket.instances = [];
    vi.useFakeTimers();
    globalThis.WebSocket = FakeWebSocket as unknown as typeof WebSocket;
  });

  afterEach(() => {
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
    globalThis.WebSocket = originalWebSocket;
  });

  it("shares one connection across subscribers and disconnects only when idle", () => {
    const manager = new WebSocketManager("ws://example.test/recent");
    const unsubscribeFirst = manager.subscribeToRecentDetections(() => undefined);
    const unsubscribeSecond = manager.subscribeToRecentDetections(() => undefined);

    expect(FakeWebSocket.instances).toHaveLength(1);
    const socket = FakeWebSocket.instances[0];
    socket.open();

    unsubscribeFirst();
    vi.advanceTimersByTime(750);
    expect(socket.readyState).toBe(FakeWebSocket.OPEN);

    unsubscribeSecond();
    vi.advanceTimersByTime(749);
    expect(socket.readyState).toBe(FakeWebSocket.OPEN);
    vi.advanceTimersByTime(1);
    expect(socket.readyState).toBe(FakeWebSocket.CLOSED);
  });

  it("replays only the current socket session payload", () => {
    const manager = new WebSocketManager("ws://example.test/recent");
    const firstEvents: number[] = [];
    const secondEvents: number[] = [];
    const afterReconnectEvents: number[] = [];

    const unsubscribeFirst = manager.subscribeToRecentDetections((event) => {
      firstEvents.push(event.detections[0]?.id ?? -1);
    });
    const firstSocket = FakeWebSocket.instances[0];
    firstSocket.open();
    firstSocket.emitJson({
      type: "recent_detections",
      detections: [{ id: 1 }],
      count: 1,
    });

    const unsubscribeSecond = manager.subscribeToRecentDetections((event) => {
      secondEvents.push(event.detections[0]?.id ?? -1);
    });
    expect(secondEvents).toEqual([1]);

    manager.reconnect();
    expect(FakeWebSocket.instances).toHaveLength(2);
    const unsubscribeAfterReconnect = manager.subscribeToRecentDetections((event) => {
      afterReconnectEvents.push(event.detections[0]?.id ?? -1);
    });
    expect(afterReconnectEvents).toEqual([]);

    const secondSocket = FakeWebSocket.instances[1];
    secondSocket.open();
    secondSocket.emitJson({
      type: "recent_detections",
      detections: [{ id: 2 }],
      count: 1,
    });

    expect(firstEvents).toEqual([1, 2]);
    expect(secondEvents).toEqual([1, 2]);
    expect(afterReconnectEvents).toEqual([2]);

    unsubscribeAfterReconnect();
    unsubscribeSecond();
    unsubscribeFirst();
  });
});
