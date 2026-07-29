"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { useVideoStream } from "../hooks/useVideoStream";
import type { CameraResponse } from "../../types/camera";
import type { Point, RoomResponse } from "../../types/location";
import { parsePolygonJson } from "../../utils/locationApi";
import styles from "./RoomPolygonModal.module.css";

const pointDistance = (left: Point, right: Point) => Math.hypot(left.x - right.x, left.y - right.y);

const snapToFrameEdge = (value: number, maximum: number): number => {
  const threshold = Math.max(4, maximum * 0.0125);
  if (value <= threshold) return 0;
  if (value >= maximum - threshold) return maximum;
  return value;
};

export type RoomPolygonSavePayload = {
  room_id: number;
  polygon_points: number[][] | null;
};

type Props = {
  room: RoomResponse | null;
  cameras: CameraResponse[];
  saving: boolean;
  onClose: () => void;
  onSave: (payload: RoomPolygonSavePayload) => Promise<void>;
};

export default function RoomPolygonModal({ room, cameras, saving, onClose, onSave }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const dragIndexRef = useRef<number | null>(null);
  const [points, setPoints] = useState<Point[]>([]);
  const [selectedPoint, setSelectedPoint] = useState<number | null>(null);
  const [frameSize, setFrameSize] = useState({ width: 1280, height: 720 });

  const selectedCamera = useMemo(
    () => (room?.camera_id ? cameras.find((camera) => camera.id === room.camera_id) ?? null : null),
    [cameras, room?.camera_id],
  );
  const { frame, isConnected, isLoading, error, reconnect } = useVideoStream(selectedCamera?.source_id ?? "");

  useEffect(() => {
    if (!room) return;
    setPoints(parsePolygonJson(room.polygon_json));
    setSelectedPoint(null);
  }, [room]);

  useEffect(() => {
    imageRef.current = null;
    if (!selectedCamera) return;
    setFrameSize({
      width: Math.max(16, selectedCamera.frame_width || 1280),
      height: Math.max(16, selectedCamera.frame_height || 720),
    });
  }, [selectedCamera]);

  useEffect(() => {
    if (!frame || frame.sourceId !== selectedCamera?.source_id) return;
    const objectUrl = URL.createObjectURL(frame.blob);
    const image = new Image();
    image.onload = () => {
      // Keep polygon coordinates tied to the camera frame dimensions. The
      // streamed preview may be downscaled and must not shrink saved points.
      imageRef.current = image;
      URL.revokeObjectURL(objectUrl);
    };
    image.onerror = () => URL.revokeObjectURL(objectUrl);
    image.src = objectUrl;
    return () => URL.revokeObjectURL(objectUrl);
  }, [frame, selectedCamera?.source_id]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    if (canvas.width !== frameSize.width) canvas.width = frameSize.width;
    if (canvas.height !== frameSize.height) canvas.height = frameSize.height;

    if (imageRef.current) context.drawImage(imageRef.current, 0, 0, canvas.width, canvas.height);
    else {
      context.fillStyle = "#0f172a";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = "#94a3b8";
      context.font = "18px Vazir";
      context.textAlign = "center";
      context.fillText(
        !selectedCamera ? "دوربینی برای این اماکن انتخاب نشده است" : isLoading ? "در حال دریافت تصویر دوربین..." : error ?? "در انتظار فریم دوربین...",
        canvas.width / 2,
        canvas.height / 2,
      );
    }

    if (points.length > 1) {
      context.beginPath();
      context.moveTo(points[0].x, points[0].y);
      points.slice(1).forEach((point) => context.lineTo(point.x, point.y));
      if (points.length >= 3) context.closePath();
      context.fillStyle = "rgba(74,108,247,.22)";
      if (points.length >= 3) context.fill();
      context.strokeStyle = "#4A6CF7";
      context.lineWidth = Math.max(2, canvas.width / 500);
      context.stroke();
    }

    points.forEach((point, index) => {
      const selected = selectedPoint === index;
      context.beginPath();
      context.arc(point.x, point.y, selected ? 9 : 7, 0, Math.PI * 2);
      context.fillStyle = selected ? "#F59E0B" : "#ffffff";
      context.fill();
      context.strokeStyle = "#4A6CF7";
      context.lineWidth = 3;
      context.stroke();
      context.fillStyle = "#0f172a";
      context.font = "bold 11px sans-serif";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(String(index + 1), point.x, point.y + .5);
    });
  }, [error, frameSize, isLoading, points, selectedCamera, selectedPoint]);

  useEffect(() => {
    let animation = 0;
    const render = () => { draw(); animation = window.requestAnimationFrame(render); };
    animation = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(animation);
  }, [draw]);

  const eventPoint = (event: PointerEvent<HTMLCanvasElement>): Point => {
    const canvas = event.currentTarget;
    const rect = canvas.getBoundingClientRect();
    const rawX = Math.max(0, Math.min(canvas.width, (event.clientX - rect.left) * (canvas.width / rect.width)));
    const rawY = Math.max(0, Math.min(canvas.height, (event.clientY - rect.top) * (canvas.height / rect.height)));
    return {
      x: snapToFrameEdge(rawX, canvas.width),
      y: snapToFrameEdge(rawY, canvas.height),
    };
  };

  const handlePointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    const nextPoint = eventPoint(event);
    const hitRadius = Math.max(18, frameSize.width / 55);
    const hitIndex = points.findIndex((point) => pointDistance(point, nextPoint) <= hitRadius);
    event.currentTarget.setPointerCapture(event.pointerId);
    if (hitIndex >= 0) {
      setSelectedPoint(hitIndex);
      dragIndexRef.current = hitIndex;
      return;
    }
    setPoints((current) => [...current, nextPoint]);
    setSelectedPoint(points.length);
    dragIndexRef.current = points.length;
  };

  const handlePointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    const index = dragIndexRef.current;
    if (index === null) return;
    const nextPoint = eventPoint(event);
    setPoints((current) => current.map((point, pointIndex) => pointIndex === index ? nextPoint : point));
  };

  const stopDragging = () => { dragIndexRef.current = null; };

  const submit = async () => {
    if (!room || !selectedCamera || (points.length > 0 && points.length < 3)) return;
    await onSave({
      room_id: room.id,
      polygon_points: points.length === 0
        ? null
        : points.map((point) => [Math.round(point.x * 100) / 100, Math.round(point.y * 100) / 100]),
    });
  };

  if (!room) return null;
  return (
    <div className={styles.overlay} role="presentation" onMouseDown={onClose}>
      <section className={styles.modal} role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()} dir="rtl">
        <header className={styles.header}>
          <div>
            <h2 className={styles.title}>نمایش و ویرایش چندضلعی «{room.name}»</h2>
            <p className={styles.subtitle}>نقاط با مختصات اصلی فریم ذخیره می‌شوند؛ نقطه را بکشید یا روی تصویر نقطه جدید بسازید.</p>
          </div>
          <button type="button" className={styles.close} onClick={onClose} aria-label="بستن">×</button>
        </header>

        <div className={styles.body}>
          <div className={styles.viewer}>
            <canvas
              ref={canvasRef}
              className={styles.canvas}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={stopDragging}
              onPointerCancel={stopDragging}
            />
          </div>

          <aside className={styles.side}>
            <div className={styles.card}>
              <div className={styles.label}>دوربین اختصاص‌یافته به مکان</div>
              <p className={styles.info}>
                {selectedCamera
                  ? `${selectedCamera.name} — ${frameSize.width} × ${frameSize.height} — ${isConnected ? "متصل" : "در انتظار اتصال"}`
                  : "دوربین اختصاص‌یافته به این مکان در منابع فعال پیدا نشد."}
              </p>
              {error && <button type="button" className={styles.button} onClick={reconnect}>اتصال مجدد</button>}
            </div>

            <div className={styles.card}>
              <div className={styles.status}>تعداد نقاط: {points.length.toLocaleString("fa-IR")} {points.length === 0 ? "— آماده پاک‌کردن ناحیه" : points.length >= 3 ? "— آماده ذخیره" : "— حداقل سه نقطه لازم است"}</div>
              <div className={styles.toolbar}>
                <button type="button" className={styles.button} disabled={!points.length} onClick={() => setPoints((current) => current.slice(0, -1))}>حذف آخرین</button>
                <button type="button" className={styles.danger} disabled={selectedPoint === null} onClick={() => {
                  if (selectedPoint === null) return;
                  setPoints((current) => current.filter((_, index) => index !== selectedPoint));
                  setSelectedPoint(null);
                }}>حذف انتخاب‌شده</button>
                <button type="button" className={styles.button} onClick={() => setPoints(parsePolygonJson(room.polygon_json))}>بازنشانی</button>
                <button type="button" className={styles.danger} disabled={!points.length} onClick={() => { setPoints([]); setSelectedPoint(null); }}>پاک‌کردن همه</button>
              </div>
            </div>

            <div className={styles.card}>
              <p className={styles.info}>مختصات با PATCH واقعی روی همین مکان ذخیره می‌شوند و پردازش ناحیه پس از پاسخ سرور به‌روزرسانی می‌شود.</p>
              <ol className={styles.points}>
                {points.map((point, index) => <li key={`${index}-${point.x}-${point.y}`}>[{point.x.toFixed(1)}, {point.y.toFixed(1)}]</li>)}
              </ol>
            </div>
          </aside>
        </div>

        <footer className={styles.footer}>
          <button type="button" className={styles.secondary} onClick={onClose} disabled={saving}>انصراف</button>
          <button type="button" className={styles.primary} onClick={() => void submit()} disabled={saving || !selectedCamera || (points.length > 0 && points.length < 3)}>
            {saving ? "در حال ارسال..." : "ارسال و ذخیره چندضلعی"}
          </button>
        </footer>
      </section>
    </div>
  );
}
