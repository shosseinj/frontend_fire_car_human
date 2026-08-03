"use client";

import {
  memo,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { AlertTriangle, Expand, Minimize2, RefreshCw } from "lucide-react";
import {
  acquireLiveBranch,
  heartbeatLiveBranch,
  releaseLiveBranch,
  type LiveBranchProfile,
} from "../../services/liveBranchApi";
import styles from "./NormalVideoPlayer.module.css";

interface NormalVideoPlayerProps {
  sourceUri: string;
  title: string;
  compact?: boolean;
  isSpotlight?: boolean;
  onClick?: () => void;
}

interface LiveSession {
  sourceUri: string;
  profile: LiveBranchProfile;
  sessionId: string;
  peer: RTCPeerConnection;
  released: boolean;
}

interface VideoMetrics {
  fps: number;
  width: number;
  height: number;
}

const HEARTBEAT_INTERVAL_MS = 5_000;
const WHEP_RETRY_COUNT = 20;
const WHEP_RETRY_DELAY_MS = 250;
const PEER_RECONNECT_DELAY_MS = 900;

const wait = (milliseconds: number) =>
  new Promise<void>((resolve) => window.setTimeout(resolve, milliseconds));

const waitForIceGathering = async (peer: RTCPeerConnection): Promise<void> => {
  if (peer.iceGatheringState === "complete") return;

  await new Promise<void>((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      peer.removeEventListener("icegatheringstatechange", handleChange);
      resolve();
    };
    const handleChange = () => {
      if (peer.iceGatheringState === "complete") finish();
    };
    const timeoutId = window.setTimeout(finish, 1_800);
    peer.addEventListener("icegatheringstatechange", handleChange);
  });
};

const closePeer = (peer: RTCPeerConnection) => {
  try {
    peer.getReceivers().forEach((receiver) => receiver.track?.stop());
    peer.close();
  } catch {
    // Closing an already-closed peer is harmless.
  }
};

function NormalVideoPlayer({
  sourceUri,
  title,
  compact = false,
  isSpotlight = false,
  onClick,
}: NormalVideoPlayerProps) {
  const reactId = useId();
  const clientId = useRef(`frontend-main-${reactId.replace(/[^a-zA-Z0-9_-]/g, "")}`);
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const currentSessionRef = useRef<LiveSession | null>(null);
  const operationRef = useRef(0);
  const reconnectTimerRef = useRef<number | null>(null);
  const heartbeatBusyRef = useRef(false);
  const connectRef = useRef<(profile: LiveBranchProfile) => Promise<void>>(async () => undefined);
  const mountedRef = useRef(false);

  const [isLoading, setIsLoading] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [profile, setProfile] = useState<LiveBranchProfile>("wall");
  const [status, setStatus] = useState("در حال دریافت ویدیوی عادی…");
  const [error, setError] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<VideoMetrics>({ fps: 0, width: 0, height: 0 });

  const releaseSession = useCallback(async (session: LiveSession | null) => {
    if (!session || session.released) return;
    session.released = true;
    closePeer(session.peer);
    await releaseLiveBranch(
      session.sourceUri,
      session.profile,
      session.sessionId,
    );
  }, []);

  const connect = useCallback(async (nextProfile: LiveBranchProfile) => {
    const normalizedSourceUri = sourceUri.trim();
    if (!normalizedSourceUri) return;

    const operationId = ++operationRef.current;
    const hasPlayableFallback = currentSessionRef.current !== null;
    setIsLoading(!hasPlayableFallback);
    setError(null);
    setStatus(
      nextProfile === "fullscreen"
        ? "در حال دریافت کیفیت اصلی برای تمام‌صفحه…"
        : "در حال دریافت ویدیوی عادی…",
    );

    let nextSession: LiveSession | null = null;
    try {
      const acquired = await acquireLiveBranch(
        normalizedSourceUri,
        nextProfile,
        clientId.current,
      );

      if (!mountedRef.current || operationId !== operationRef.current) {
        await releaseLiveBranch(
          normalizedSourceUri,
          nextProfile,
          acquired.session_id,
        );
        return;
      }

      const peer = new RTCPeerConnection();
      nextSession = {
        sourceUri: normalizedSourceUri,
        profile: nextProfile,
        sessionId: acquired.session_id,
        peer,
        released: false,
      };

      peer.addTransceiver("video", { direction: "recvonly" });
      peer.addEventListener("track", (event) => {
        if (
          !mountedRef.current
          || operationId !== operationRef.current
          || nextSession?.released
        ) {
          return;
        }
        const stream = event.streams[0];
        if (stream && videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      });

      peer.addEventListener("connectionstatechange", () => {
        if (
          !mountedRef.current
          || !nextSession
          || nextSession.released
          || currentSessionRef.current !== nextSession
        ) {
          return;
        }
        if (["failed", "disconnected", "closed"].includes(peer.connectionState)) {
          setError(`اتصال ویدیوی عادی قطع شد (${peer.connectionState})`);
          setStatus("در حال اتصال مجدد…");
          if (reconnectTimerRef.current !== null) {
            window.clearTimeout(reconnectTimerRef.current);
          }
          reconnectTimerRef.current = window.setTimeout(() => {
            reconnectTimerRef.current = null;
            void connectRef.current(nextSession?.profile ?? "wall");
          }, PEER_RECONNECT_DELAY_MS);
        }
      });

      await peer.setLocalDescription(await peer.createOffer());
      await waitForIceGathering(peer);

      if (!peer.localDescription?.sdp) {
        throw new Error("پیشنهاد WebRTC ساخته نشد");
      }

      let whepResponse: Response | null = null;
      for (let attempt = 0; attempt < WHEP_RETRY_COUNT; attempt += 1) {
        if (!mountedRef.current || operationId !== operationRef.current) break;
        whepResponse = await fetch(acquired.whep_url, {
          method: "POST",
          headers: { "Content-Type": "application/sdp" },
          body: peer.localDescription.sdp,
        });
        if (whepResponse.status !== 404 || attempt === WHEP_RETRY_COUNT - 1) break;
        await wait(WHEP_RETRY_DELAY_MS);
      }

      if (!mountedRef.current || operationId !== operationRef.current) {
        await releaseSession(nextSession);
        return;
      }
      if (!whepResponse?.ok) {
        throw new Error(`مذاکره پخش زنده با کد ${whepResponse?.status ?? "نامشخص"} شکست خورد`);
      }

      await peer.setRemoteDescription({
        type: "answer",
        sdp: await whepResponse.text(),
      });

      const video = videoRef.current;
      if (video) {
        await video.play().catch((playError: unknown) => {
          const message = playError instanceof Error ? playError.message : "خطای مرورگر";
          throw new Error(`پخش خودکار ویدیو انجام نشد: ${message}`);
        });
      }

      if (!mountedRef.current || operationId !== operationRef.current) {
        await releaseSession(nextSession);
        return;
      }

      const previousSession = currentSessionRef.current;
      currentSessionRef.current = nextSession;
      setProfile(nextProfile);
      setIsLoading(false);
      setError(null);
      setStatus(nextProfile === "fullscreen" ? "پخش تمام‌صفحه با کیفیت اصلی" : "پخش ویدیوی عادی");
      if (acquired.width || acquired.height) {
        setMetrics((current) => ({
          ...current,
          width: acquired.width ?? current.width,
          height: acquired.height ?? current.height,
        }));
      }
      if (previousSession && previousSession !== nextSession) {
        void releaseSession(previousSession);
      }
    } catch (connectError) {
      if (nextSession) await releaseSession(nextSession);
      if (!mountedRef.current || operationId !== operationRef.current) return;
      const message = connectError instanceof Error
        ? connectError.message
        : "اتصال به ویدیوی عادی انجام نشد";
      setIsLoading(false);
      const fallbackSession = currentSessionRef.current;
      if (fallbackSession) {
        setProfile(fallbackSession.profile);
        setError(null);
        setStatus(`${message}؛ پخش فعلی ادامه دارد`);
      } else {
        setError(message);
        setStatus("پخش ویدیو در دسترس نیست");
      }
    }
  }, [releaseSession, sourceUri]);

  useEffect(() => {
    connectRef.current = connect;
  }, [connect]);

  useEffect(() => {
    mountedRef.current = true;
    operationRef.current += 1;
    const previous = currentSessionRef.current;
    currentSessionRef.current = null;
    if (previous) void releaseSession(previous);
    if (videoRef.current) videoRef.current.srcObject = null;
    setMetrics({ fps: 0, width: 0, height: 0 });
    void connect("wall");

    return () => {
      mountedRef.current = false;
      operationRef.current += 1;
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      const session = currentSessionRef.current;
      currentSessionRef.current = null;
      if (session) void releaseSession(session);
      if (videoRef.current) videoRef.current.srcObject = null;
    };
  }, [connect, releaseSession, sourceUri]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      const active = document.fullscreenElement === containerRef.current;
      setIsFullscreen(active);
      const desiredProfile: LiveBranchProfile = active ? "fullscreen" : "wall";
      if (currentSessionRef.current?.profile !== desiredProfile) {
        void connectRef.current(desiredProfile);
      }
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  useEffect(() => {
    const heartbeatId = window.setInterval(() => {
      const session = currentSessionRef.current;
      if (!session || session.released || heartbeatBusyRef.current) return;
      heartbeatBusyRef.current = true;
      void heartbeatLiveBranch(
        session.sourceUri,
        session.profile,
        session.sessionId,
      ).then((response) => {
        if (response.ok || currentSessionRef.current !== session) return;
        if (response.status === 409) {
          void connectRef.current(session.profile);
          return;
        }
        setError(`خطای نگهداری اتصال ویدیو (${response.status})`);
      }).catch(() => {
        if (currentSessionRef.current === session) {
          setError("ارتباط نگهدارنده ویدیو با سرور قطع شد");
        }
      }).finally(() => {
        heartbeatBusyRef.current = false;
      });
    }, HEARTBEAT_INTERVAL_MS);

    return () => window.clearInterval(heartbeatId);
  }, []);

  useEffect(() => {
    let lastFrames = 0;
    let lastTimestamp = performance.now();
    const metricsId = window.setInterval(() => {
      const video = videoRef.current;
      if (!video) return;
      const now = performance.now();
      const elapsed = Math.max(1, now - lastTimestamp) / 1000;
      const quality = typeof video.getVideoPlaybackQuality === "function"
        ? video.getVideoPlaybackQuality()
        : null;
      const totalFrames = quality?.totalVideoFrames ?? lastFrames;
      const fps = totalFrames >= lastFrames
        ? Math.round((totalFrames - lastFrames) / elapsed)
        : 0;
      lastFrames = totalFrames;
      lastTimestamp = now;
      setMetrics({
        fps,
        width: video.videoWidth || 0,
        height: video.videoHeight || 0,
      });
    }, 1_000);

    return () => window.clearInterval(metricsId);
  }, [sourceUri]);

  const toggleFullscreen = useCallback(async () => {
    const container = containerRef.current;
    if (!container) return;
    try {
      if (document.fullscreenElement === container) {
        await document.exitFullscreen();
      } else {
        await container.requestFullscreen();
      }
    } catch (fullscreenError) {
      setError(
        fullscreenError instanceof Error
          ? `ورود به تمام‌صفحه انجام نشد: ${fullscreenError.message}`
          : "ورود به تمام‌صفحه انجام نشد",
      );
    }
  }, []);

  const handleDoubleClick = useCallback((event: React.MouseEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    void toggleFullscreen();
  }, [toggleFullscreen]);

  const handleRetry = useCallback((event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    void connectRef.current(isFullscreen ? "fullscreen" : "wall");
  }, [isFullscreen]);

  const resolution = metrics.width > 0 && metrics.height > 0
    ? `${metrics.width}×${metrics.height}`
    : "--";

  return (
    <div
      ref={containerRef}
      className={[
        styles.player,
        compact ? styles.compact : "",
        isSpotlight ? styles.playerSpotlight : "",
        onClick ? styles.clickable : "",
      ].filter(Boolean).join(" ")}
      onClick={onClick}
      onDoubleClick={handleDoubleClick}
      dir="rtl"
      title="برای نمایش کاملاً تمام‌صفحه دوبار کلیک کنید"
    >
      <header className={styles.header}>
        <span className={styles.title}>{isSpotlight ? "⭐ " : "📹 "}{title}</span>
        <span className={styles.badges}>
          <span className={styles.rawBadge}>بدون پردازش</span>
          <span className={styles.profileBadge}>{profile === "fullscreen" ? "کیفیت اصلی" : "نمای دیوار"}</span>
        </span>
      </header>

      <div className={styles.media}>
        <video
          ref={videoRef}
          className={styles.video}
          autoPlay
          muted
          playsInline
          disablePictureInPicture
        />

        {isLoading && !error && (
          <div className={styles.loading} role="status">
            <span className={styles.spinner} aria-hidden="true" />
            <span className={styles.statusText}>{status}</span>
          </div>
        )}

        {error && (
          <div className={styles.error} role="alert">
            <AlertTriangle size={compact ? 20 : 28} aria-hidden="true" />
            <span className={styles.statusText}>{error}</span>
            <button type="button" className={styles.retryButton} onClick={handleRetry}>
              <RefreshCw size={14} aria-hidden="true" /> اتصال مجدد
            </button>
          </div>
        )}

        <span className={styles.metrics} aria-label={`وضوح ${resolution} و نرخ ${metrics.fps} فریم`}>
          {metrics.fps > 0 ? `${metrics.fps} FPS` : "-- FPS"} · {resolution}
        </span>

        <button
          type="button"
          className={styles.fullscreenButton}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            void toggleFullscreen();
          }}
          aria-label={isFullscreen ? "خروج از تمام‌صفحه" : "نمایش تمام‌صفحه"}
          title={isFullscreen ? "خروج از تمام‌صفحه" : "نمایش تمام‌صفحه"}
        >
          {isFullscreen ? <Minimize2 size={18} /> : <Expand size={18} />}
        </button>

        <span className={styles.fullscreenHint}>دوبار کلیک: تمام‌صفحه واقعی با کیفیت اصلی</span>
      </div>
    </div>
  );
}

export default memo(NormalVideoPlayer);
