"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import ComboBox from "../ui/ComboBox";
import { useVideoStream } from "../hooks/useVideoStream";
import type { CameraResponse } from "../../types/camera";
import { getCameraSectionId } from "../../types/camera";
import type { Point, RoomResponse } from "../../types/location";
import { parsePolygonJson, serializePolygon } from "../../utils/locationApi";
import styles from "./RoomPolygonModal.module.css";

const STORAGE_PREFIX = "room-polygon-draft:";
const pointDistance = (left: Point, right: Point) => Math.hypot(left.x - right.x, left.y - right.y);

export type RoomPolygonSavePayload = {
  room_id: number;
  camera_id: number;
  source_uri: string;
  frame_width: number;
  frame_height: number;
  polygon_points: number[][];
  updated_at: string;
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
  const [cameraId, setCameraId] = useState(0);
  const [points, setPoints] = useState<Point[]>([]);
  const [selectedPoint, setSelectedPoint] = useState<number | null>(null);
  const [frameSize, setFrameSize] = useState({ width: 1280, height: 720 });

  const availableCameras = useMemo(() => {
    if (!room) return [];
    const sameSection = cameras.filter((camera) => getCameraSectionId(camera) === room.section_id);
    return sameSection.length ? sameSection : cameras;
  }, [cameras, room]);
  const selectedCamera = availableCameras.find((camera) => camera.id === cameraId) ?? null;
  const { frame, isConnected, isLoading, error, reconnect } = useVideoStream(selectedCamera?.source_id ?? "");

  useEffect(() => {
    if (!room) return;
    const stored = typeof window !== "undefined" ? window.localStorage.getItem(`${STORAGE_PREFIX}${room.id}`) : null;
    setPoints(parsePolygonJson(stored ?? room.polygon_json));
    setSelectedPoint(null);
    const preferred = availableCameras[0]?.id ?? 0;
    setCameraId(preferred);
  }, [availableCameras, room]);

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
      imageRef.current = image;
      if (image.naturalWidth && image.naturalHeight) {
        setFrameSize({ width: image.naturalWidth, height: image.naturalHeight });
      }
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
    return {
      x: Math.max(0, Math.min(canvas.width, (event.clientX - rect.left) * (canvas.width / rect.width))),
      y: Math.max(0, Math.min(canvas.height, (event.clientY - rect.top) * (canvas.height / rect.height))),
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
    if (!room || !selectedCamera || points.length < 3) return;
    const payload: RoomPolygonSavePayload = {
      room_id: room.id,
      camera_id: selectedCamera.id,
      source_uri: selectedCamera.source_id,
      frame_width: frameSize.width,
      frame_height: frameSize.height,
      polygon_points: points.map((point) => [Math.round(point.x * 100) / 100, Math.round(point.y * 100) / 100]),
      updated_at: new Date().toISOString(),
    };
    await onSave(payload);
    window.localStorage.setItem(`${STORAGE_PREFIX}${room.id}`, serializePolygon(points));
  };

  if (!room) return null;
  const cameraOptions = availableCameras.map((camera) => ({ value: camera.id, label: camera.name }));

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
              <div className={styles.label}>
                دوربین نمایش‌دهنده ناحیه
                <ComboBox options={cameraOptions} value={cameraId} onChange={setCameraId} width="100%" />
              </div>
              <p className={styles.info}>{selectedCamera ? `${frameSize.width} × ${frameSize.height} — ${isConnected ? "متصل" : "در انتظار اتصال"}` : "دوربین متناظر با بخش این اماکن پیدا نشد."}</p>
              {error && <button type="button" className={styles.button} onClick={reconnect}>اتصال مجدد</button>}
            </div>

            <div className={styles.card}>
              <div className={styles.status}>تعداد نقاط: {points.length.toLocaleString("fa-IR")} {points.length >= 3 ? "— آماده ذخیره" : "— حداقل سه نقطه لازم است"}</div>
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
              <p className={styles.info}>درخواست آزمایشی به مسیر <code>/api/mock/rooms/{room.id}/polygon</code> ارسال می‌شود و پاسخ آن روی جدول اعمال می‌شود.</p>
              <ol className={styles.points}>
                {points.map((point, index) => <li key={`${index}-${point.x}-${point.y}`}>[{point.x.toFixed(1)}, {point.y.toFixed(1)}]</li>)}
              </ol>
            </div>
          </aside>
        </div>

        <footer className={styles.footer}>
          <button type="button" className={styles.secondary} onClick={onClose} disabled={saving}>انصراف</button>
          <button type="button" className={styles.primary} onClick={() => void submit()} disabled={saving || !selectedCamera || points.length < 3}>
            {saving ? "در حال ارسال..." : "ارسال و ذخیره چندضلعی"}
          </button>
        </footer>
      </section>
    </div>
  );
}
