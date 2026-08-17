"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import Layout from "../components/layout/Layout";
import ComboBox from "../components/ui/ComboBox";
import type {
  RoomCameraOption,
  RoomFormData,
} from "../components/modals/CreateAreaRoomModal";
import { useVideoStream } from "../components/hooks/useVideoStream";
import { URLs, buildUrl } from "../config/urls";
import { authFetch, useAuth } from "../providers/AuthProvider";
import { useTheme } from "../providers/ThemeProvider";
import { readApiResponseError } from "../utils/apiError";
import { alertSuccess, confirmApp, toastError } from "../utils/alerts";
import { parsePaginatedResponse, parsePolygonJson, parsePolygonPoints, serializePolygon } from "../utils/locationApi";
import { canDeleteRooms, canManageRooms, canReadSections } from "../utils/permissions";
import {
  type Point,
  type RoomCreateRequest,
  type RoomPutRequest,
  type RoomResponse,
  type SectionResponse,
  parseRoomResponse,
  parseSectionResponse,
} from "../types/location";
import type { CameraResponse } from "../types/camera";
import type { SourceVideoRecord } from "../types/videoSource";
import { fetchCameraRecords } from "../services/cameraApi";
import { fetchSourceVideoRecords } from "../services/sourceVideoApi";

const CreateAreaRoomModal = dynamic(
  () => import("../components/modals/CreateAreaRoomModal"),
  { ssr: false },
);

const COLORS = ["#ef4444", "#8b5cf6", "#10b981", "#f59e0b", "#06b6d4", "#ec4899"];

const snapToFrameEdge = (value: number, maximum: number): number => {
  const threshold = Math.max(4, maximum * 0.0125);
  if (value <= threshold) return 0;
  if (value >= maximum - threshold) return maximum;
  return value;
};

/**
 * Compatibility shape for projects whose shared SourceVideoRecord type has not
 * yet added the optional location/playability fields returned by newer APIs.
 */
type AreaSourceRecord = SourceVideoRecord & {
  section_id?: number | null;
  room_id?: number | null;
  playable?: boolean;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const asPositiveInteger = (value: unknown): number | null => {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

const readMetadataLocationId = (
  source: AreaSourceRecord,
  key: "section_id" | "room_id",
): number | null => {
  const metadata = isRecord(source.metadata) ? source.metadata : {};
  const location = isRecord(metadata.location) ? metadata.location : {};
  const camelKey = key === "section_id" ? "sectionId" : "roomId";

  return asPositiveInteger(metadata[key])
    ?? asPositiveInteger(metadata[camelKey])
    ?? asPositiveInteger(location[key])
    ?? asPositiveInteger(location[camelKey]);
};

const isSourcePlayable = (source: AreaSourceRecord): boolean =>
  source.playable ?? Boolean(source.source_id?.trim());

const getSourceSectionId = (
  source: AreaSourceRecord | null | undefined,
  rooms: RoomResponse[],
): number | null => {
  if (!source) return null;

  const sectionId = asPositiveInteger(source.section_id)
    ?? readMetadataLocationId(source, "section_id");
  if (sectionId) return sectionId;

  const roomId = asPositiveInteger(source.room_id)
    ?? readMetadataLocationId(source, "room_id");
  return roomId
    ? rooms.find((room) => room.id === roomId)?.section_id ?? null
    : null;
};

const getSourceTypeLabel = (source: AreaSourceRecord | null | undefined): string =>
  source?.source_type === "static_video" ? "ویدیوی استاتیک" : "دوربین";

const normalizeSourceKey = (value: string | null | undefined): string =>
  (value ?? "").trim().replace(/\/+$/, "").toLocaleLowerCase("en-US");

const findCameraForSource = (
  source: AreaSourceRecord | null | undefined,
  cameras: CameraResponse[],
): CameraResponse | null => {
  if (!source || source.source_type === "static_video") return null;
  const metadata = isRecord(source.metadata) ? source.metadata : {};
  const cameraApiId = asPositiveInteger(metadata.camera_api_id)
    ?? asPositiveInteger(metadata.camera_id);
  if (cameraApiId) {
    const byCameraApiId = cameras.find((camera) => camera.id === cameraApiId);
    if (byCameraApiId) return byCameraApiId;
  }
  const sourceKeys = new Set([
    normalizeSourceKey(source.source_id),
    normalizeSourceKey(source.source_uri),
    normalizeSourceKey(source.display_source_uri),
  ].filter(Boolean));
  const bySource = cameras.find((camera) =>
    sourceKeys.has(normalizeSourceKey(camera.source_id))
    || sourceKeys.has(normalizeSourceKey(camera.source_uri))
    || sourceKeys.has(normalizeSourceKey(camera.url)),
  );
  if (bySource) return bySource;
  const byIdAndName = cameras.find((camera) => camera.id === source.id && camera.name === source.name);
  return byIdAndName ?? cameras.find((camera) => camera.name === source.name) ?? null;
};

export default function AreaManagementPage() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const canWrite = canManageRooms(user);
  const canDelete = canDeleteRooms(user);
  const canLoadSections = canReadSections(user);

  const [sources, setSources] = useState<AreaSourceRecord[]>([]);
  const [cameras, setCameras] = useState<CameraResponse[]>([]);
  const [sections, setSections] = useState<SectionResponse[]>([]);
  const [rooms, setRooms] = useState<RoomResponse[]>([]);
  const [selectedSourceId, setSelectedSourceId] = useState("");
  const [dataLoading, setDataLoading] = useState(true);
  const [cameraLoadError, setCameraLoadError] = useState<string | null>(null);
  const [currentPoints, setCurrentPoints] = useState<Point[]>([]);
  const [currentAreaName, setCurrentAreaName] = useState("");
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [editingRoom, setEditingRoom] = useState<RoomResponse | null>(null);
  const [pendingPoints, setPendingPoints] = useState<Point[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [showTips, setShowTips] = useState(false);
  const [frameDimensions, setFrameDimensions] = useState({ width: 1280, height: 720 });
  const [displaySize, setDisplaySize] = useState({ width: 0, height: 0 });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoPanelRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const animationRef = useRef<number | null>(null);
  const scheduleDrawRef = useRef<() => void>(() => undefined);
  const messageTimerRef = useRef<number | null>(null);

  const { frame, isConnected, isLoading, error, fps, reconnect } = useVideoStream(selectedSourceId);

  const fetchData = useCallback(async () => {
    setDataLoading(true);
    try {
      setCameraLoadError(null);
      const [sourceResult, cameraResult, sectionResult, roomResult] = await Promise.allSettled([
        fetchSourceVideoRecords({ cache: "no-store" }),
        fetchCameraRecords({ cache: "no-store" }),
        canLoadSections
          ? authFetch(buildUrl(`${URLs.fastapi.sections}/`, { skip: 0, limit: 1000 }))
          : Promise.resolve<Response | null>(null),
        authFetch(buildUrl(`${URLs.fastapi.rooms}/`, { skip: 0, limit: 1000 })),
      ]);
      if (sourceResult.status === "rejected") throw sourceResult.reason;
      if (sectionResult.status === "rejected") throw sectionResult.reason;
      if (roomResult.status === "rejected") throw roomResult.reason;
      const sourceRows = sourceResult.value;
      const cameraRows = cameraResult.status === "fulfilled" ? cameraResult.value : [];
      if (cameraResult.status === "rejected") {
        setCameraLoadError(cameraResult.reason instanceof Error ? cameraResult.reason.message : "دریافت فهرست دوربین‌ها ناموفق بود");
      }
      const sectionResponse = sectionResult.value;
      const roomResponse = roomResult.value;
      if (sectionResponse && !sectionResponse.ok) throw await readApiResponseError(sectionResponse, "خطا در دریافت بخش‌ها");
      if (!roomResponse.ok) throw await readApiResponseError(roomResponse, "خطا در دریافت اماکن");

      const [sectionPayload, roomPayload] = await Promise.all([
        sectionResponse ? sectionResponse.json() : Promise.resolve(null),
        roomResponse.json(),
      ]);
      const sectionRows = sectionPayload ? parsePaginatedResponse(sectionPayload, parseSectionResponse).items : [];
      const roomRows = parsePaginatedResponse(roomPayload, parseRoomResponse).items;
      setSources(sourceRows);
      setCameras(cameraRows);
      setSections(sectionRows);
      setRooms(roomRows);
      setSelectedSourceId((current) => {
        if (
          current
          && sourceRows.some((source) => source.source_id === current && source.enabled && isSourcePlayable(source))
        ) {
          return current;
        }
        return sourceRows.find((source) => source.enabled && isSourcePlayable(source))?.source_id ?? "";
      });
    } catch (fetchError) {
      toastError(fetchError instanceof Error ? fetchError.message : "خطا در بارگذاری اطلاعات", "خطا");
      setSources([]);
      setCameras([]);
      setSections([]);
      setRooms([]);
      setSelectedSourceId("");
    } finally {
      setDataLoading(false);
    }
  }, [canLoadSections]);

  const fetchRooms = useCallback(async () => {
    const response = await authFetch(
      buildUrl(`${URLs.fastapi.rooms}/`, { skip: 0, limit: 1000 }),
      { cache: "no-store" },
    );
    if (!response.ok) {
      throw await readApiResponseError(response, "خطا در دریافت اماکن");
    }
    const payload: unknown = await response.json();
    setRooms(parsePaginatedResponse(payload, parseRoomResponse).items);
  }, []);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const selectedSource = useMemo(
    () => sources.find((source) => source.source_id === selectedSourceId) ?? null,
    [sources, selectedSourceId],
  );
  const selectedCamera = useMemo(
    () => findCameraForSource(selectedSource, cameras),
    [cameras, selectedSource],
  );
  const selectedSectionId = selectedCamera?.section_id
    ?? getSourceSectionId(selectedSource, rooms);
  const selectedSection = useMemo(
    () => sections.find((section) => section.id === selectedSectionId) ?? null,
    [sections, selectedSectionId],
  );
  const selectedCameraId = selectedCamera?.id ?? null;
  const roomCameraOptions = useMemo<RoomCameraOption[]>(() => {
    const assignedCameraIds = new Set(
      sources.flatMap((source) => {
        const camera = findCameraForSource(source, cameras);
        return camera ? [camera.id] : [];
      }),
    );
    return cameras
      .filter((camera) => assignedCameraIds.has(camera.id))
      .map((camera) => ({
        id: camera.id,
        name: camera.name,
        section_id: camera.section_id,
        source_type: camera.source_type,
      }));
  }, [cameras, sources]);

  useEffect(() => {
    const nextDimensions = selectedSource
      ? {
          width: Math.max(16, selectedSource.frame_width || 16),
          height: Math.max(16, selectedSource.frame_height || 9),
        }
      : { width: 1280, height: 720 };
    setFrameDimensions((current) =>
      current.width === nextDimensions.width && current.height === nextDimensions.height
        ? current
        : nextDimensions,
    );
  }, [selectedSource]);

  useEffect(() => {
    const panel = videoPanelRef.current;
    if (!panel || typeof ResizeObserver === "undefined") return;

    const updateSize = () => {
      const availableWidth = Math.max(0, panel.clientWidth);
      if (!availableWidth) return;
      const aspect = Math.max(0.01, frameDimensions.width / frameDimensions.height);
      const viewportHeight = window.innerHeight || 800;
      const maxHeight = Math.max(260, Math.min(viewportHeight * 0.72, viewportHeight - 220));
      let width = availableWidth;
      let height = width / aspect;
      if (height > maxHeight) {
        height = maxHeight;
        width = height * aspect;
      }
      const next = { width: Math.floor(width), height: Math.floor(height) };
      setDisplaySize((current) =>
        current.width === next.width && current.height === next.height ? current : next,
      );
    };

    const observer = new ResizeObserver(updateSize);
    observer.observe(panel);
    window.addEventListener("resize", updateSize);
    updateSize();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateSize);
    };
  }, [frameDimensions]);
  const visibleRooms = useMemo(
    () => (selectedCameraId ? rooms.filter((room) => room.camera_id === selectedCameraId) : []),
    [rooms, selectedCameraId],
  );

  useEffect(() => {
    imageRef.current = null;
  }, [selectedSourceId]);

  useEffect(() => {
    if (!frame || frame.sourceId !== selectedSourceId) return;
    let active = true;
    const url = URL.createObjectURL(frame.blob);
    const image = new Image();
    image.onload = () => {
      if (active) {
        // The WebSocket preview can be downscaled (for example 320×320) even
        // when the source processing frame is 640×640. Polygon coordinates
        // must stay in the source frame coordinate space, not preview pixels.
        imageRef.current = image;
      }
      scheduleDrawRef.current();
      URL.revokeObjectURL(url);
    };
    image.onerror = () => URL.revokeObjectURL(url);
    image.src = url;
    return () => {
      active = false;
      URL.revokeObjectURL(url);
    };
  }, [frame, selectedSourceId]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    const coordinateWidth = Math.max(16, Math.trunc(frameDimensions.width));
    const coordinateHeight = Math.max(16, Math.trunc(frameDimensions.height));
    if (canvas.width !== coordinateWidth || canvas.height !== coordinateHeight) {
      canvas.width = coordinateWidth;
      canvas.height = coordinateHeight;
    }

    const image = imageRef.current;
    if (image?.naturalWidth && image?.naturalHeight) {
      // Stretch the transport preview over the real source coordinate space.
      // Click conversion then returns 0..frame_width / 0..frame_height.
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
    } else {
      const placeholderWidth = coordinateWidth;
      const placeholderHeight = coordinateHeight;
      if (canvas.width !== placeholderWidth || canvas.height !== placeholderHeight) {
        canvas.width = placeholderWidth;
        canvas.height = placeholderHeight;
      }
      context.fillStyle = "#111827";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = "#94a3b8";
      context.font = "16px Vazir";
      context.textAlign = "center";
      context.fillText(
        !selectedSourceId
          ? "یک منبع ویدیویی انتخاب کنید"
          : isLoading
            ? "در حال اتصال به پخش مشترک..."
            : error ?? "در انتظار دریافت فریم...",
        canvas.width / 2,
        canvas.height / 2,
      );
    }

    visibleRooms.forEach((room, index) => {
      const points = parsePolygonJson(room.polygon_json);
      if (points.length < 3) return;
      const color = COLORS[index % COLORS.length];
      context.beginPath();
      context.moveTo(points[0].x, points[0].y);
      points.slice(1).forEach((point) => context.lineTo(point.x, point.y));
      context.closePath();
      context.fillStyle = `${color}33`;
      context.fill();
      context.strokeStyle = color;
      context.lineWidth = 3;
      context.stroke();
      context.fillStyle = color;
      context.font = "bold 15px Vazir";
      context.fillText(room.name, points[0].x, Math.max(18, points[0].y - 8));
    });

    if (currentPoints.length > 0) {
      context.beginPath();
      context.moveTo(currentPoints[0].x, currentPoints[0].y);
      currentPoints.slice(1).forEach((point) => context.lineTo(point.x, point.y));
      context.strokeStyle = "#fbbf24";
      context.lineWidth = 3;
      context.stroke();
      currentPoints.forEach((point, index) => {
        context.beginPath();
        context.arc(point.x, point.y, 6, 0, Math.PI * 2);
        context.fillStyle = "#fbbf24";
        context.fill();
        context.fillStyle = "#111827";
        context.font = "bold 11px sans-serif";
        context.fillText(String(index + 1), point.x, point.y + 4);
      });
    }

  }, [currentPoints, error, frameDimensions, isLoading, selectedSourceId, visibleRooms]);

  const scheduleDraw = useCallback(() => {
    if (animationRef.current !== null) return;
    animationRef.current = window.requestAnimationFrame(() => {
      animationRef.current = null;
      draw();
    });
  }, [draw]);

  scheduleDrawRef.current = scheduleDraw;

  useEffect(() => {
    scheduleDraw();
  }, [displaySize, scheduleDraw]);

  useEffect(() => () => {
    if (animationRef.current !== null) {
      window.cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
  }, []);

  const showMessage = useCallback((type: "success" | "error", text: string) => {
    setMessage({ type, text });
    if (messageTimerRef.current !== null) window.clearTimeout(messageTimerRef.current);
    messageTimerRef.current = window.setTimeout(() => {
      setMessage(null);
      messageTimerRef.current = null;
    }, 3500);
  }, []);

  useEffect(() => () => {
    if (messageTimerRef.current !== null) window.clearTimeout(messageTimerRef.current);
  }, []);

  const handleCanvasClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !selectedSourceId) return;
    if (!imageRef.current) {
      showMessage("error", "برای ترسیم ناحیه ابتدا منتظر دریافت تصویر منبع بمانید.");
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const rawX = Math.max(0, Math.min(canvas.width, (event.clientX - rect.left) * (canvas.width / rect.width)));
    const rawY = Math.max(0, Math.min(canvas.height, (event.clientY - rect.top) * (canvas.height / rect.height)));
    const point = {
      x: snapToFrameEdge(rawX, canvas.width),
      y: snapToFrameEdge(rawY, canvas.height),
    };
    setCurrentPoints((current) => [...current, point]);
  };

  const openCreateModal = useCallback(() => {
    if (!selectedSourceId) {
      showMessage("error", "ابتدا یک دوربین یا ویدیوی استاتیک انتخاب کنید.");
      return;
    }
    if (!selectedCameraId) {
      showMessage("error", "بک‌اند ثبت اماکن را فقط برای دوربین پشتیبانی می‌کند؛ ویدیوی استاتیک صرفاً قابل نمایش است.");
      return;
    }
    if (currentPoints.length < 3) {
      showMessage("error", "برای ثبت ناحیه حداقل سه نقطه لازم است.");
      return;
    }
    setEditingRoom(null);
    setModalMode("create");
    setPendingPoints([...currentPoints]);
    setModalOpen(true);
  }, [currentPoints, selectedCameraId, selectedSourceId, showMessage]);

  const submitRoom = async (formData: RoomFormData) => {
    if (!canWrite) throw new Error("شما مجوز مدیریت اماکن را ندارید.");
    if (modalMode === "create" && !formData.camera_id) {
      throw new Error("دوربین اماکن مشخص نیست.");
    }
    setSubmitting(true);
    try {
      const polygonJson = pendingPoints.length >= 3
        ? serializePolygon(pendingPoints)
        : formData.polygon_json;
      if (modalMode === "create") {
        const payload: RoomCreateRequest = {
          room_name: formData.name,
          camera_id: formData.camera_id!,
          description: formData.description,
          polygon_points: parsePolygonPoints(polygonJson),
        };
        const response = await authFetch(`${URLs.fastapi.rooms}/`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!response.ok) throw await readApiResponseError(response, "خطا در ایجاد اماکن");
        await alertSuccess("اماکن با موفقیت ایجاد شد", "ثبت موفق");
      } else if (editingRoom) {
        const payload: RoomPutRequest = {
          room_name: formData.name,
          description: formData.description,
          ...(pendingPoints.length >= 3
            ? { polygon_points: parsePolygonPoints(serializePolygon(pendingPoints)) }
            : {}),
        };
        const response = await authFetch(URLs.fastapi.roomById(editingRoom.id), {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!response.ok) throw await readApiResponseError(response, "خطا در ویرایش اماکن");
        await alertSuccess("اماکن با موفقیت ویرایش شد", "ویرایش موفق");
      }

      setModalOpen(false);
      setEditingRoom(null);
      setPendingPoints([]);
      setCurrentPoints([]);
      setCurrentAreaName("");
      await fetchRooms();
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (room: RoomResponse, redraw = false) => {
    const points = parsePolygonJson(room.polygon_json);
    setEditingRoom(room);
    setModalMode("edit");
    setPendingPoints(redraw ? points : []);
    if (redraw) {
      setCurrentPoints(points);
      setCurrentAreaName(room.name);
      showMessage("success", "مختصات فعلی برای بازطراحی بارگذاری شد. پس از تغییر، دکمه ذخیره را بزنید.");
      return;
    }
    setModalOpen(true);
  };

  const saveRedesign = useCallback(() => {
    if (!editingRoom) {
      openCreateModal();
      return;
    }
    if (currentPoints.length < 3) {
      showMessage("error", "برای ذخیره بازطراحی حداقل سه نقطه لازم است.");
      return;
    }
    setPendingPoints([...currentPoints]);
    setModalMode("edit");
    setModalOpen(true);
  }, [currentPoints, editingRoom, openCreateModal, showMessage]);

  const deleteRoom = async (room: RoomResponse) => {
    if (!canDelete) {
      toastError("شما مجوز حذف اماکن را ندارید.", "دسترسی محدود");
      return;
    }
    const confirmed = await confirmApp(`آیا از حذف اماکن «${room.name}» اطمینان دارید؟`, "تأیید حذف");
    if (!confirmed) return;
    const response = await authFetch(URLs.fastapi.roomById(room.id), { method: "DELETE" });
    if (!response.ok) {
      toastError((await readApiResponseError(response, "خطا در حذف اماکن")).message, "خطا");
      return;
    }
    if (editingRoom?.id === room.id) {
      setEditingRoom(null);
      setCurrentPoints([]);
    }
    await fetchRooms();
    await alertSuccess("اماکن حذف شد", "حذف موفق");
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Enter" && !modalOpen && canWrite) {
        event.preventDefault();
        saveRedesign();
      } else if ((event.key === "d" || event.key === "D") && !modalOpen) {
        setCurrentPoints((current) => current.slice(0, -1));
      } else if ((event.key === "c" || event.key === "C") && !modalOpen) {
        setCurrentPoints([]);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [canWrite, modalOpen, saveRedesign]);

  const buildSourceOption = useCallback(
    (source: AreaSourceRecord) => {
      const sectionId = getSourceSectionId(source, rooms);
      const sectionName = sections.find((section) => section.id === sectionId)?.name;
      return {
        value: isSourcePlayable(source) ? source.source_id : `unavailable:${source.id}`,
        label: `${source.name}${sectionName ? ` • ${sectionName}` : " • بدون بخش"}${source.enabled ? "" : " • غیرفعال"}${isSourcePlayable(source) ? "" : " • پخش در دسترس نیست"}`,
        disabled: !source.enabled || !isSourcePlayable(source),
      };
    },
    [rooms, sections],
  );

  const cameraSourceOptions = useMemo(
    () => sources
      .filter((source) => source.source_type !== "static_video")
      .map(buildSourceOption),
    [buildSourceOption, sources],
  );

  const staticVideoSourceOptions = useMemo(
    () => sources
      .filter((source) => source.source_type === "static_video")
      .map(buildSourceOption),
    [buildSourceOption, sources],
  );

  const selectSource = useCallback((sourceId: string) => {
    setSelectedSourceId(sourceId);
    setCurrentPoints([]);
    setEditingRoom(null);
    imageRef.current = null;
  }, []);

  const saveBlockReason = useMemo(() => {
    if (authLoading) return "در حال بررسی سطح دسترسی...";
    if (!canWrite) return "سطح دسترسی شما اجازه ثبت یا ویرایش ناحیه را نمی‌دهد.";
    if (!selectedSourceId) return "ابتدا یک منبع ویدیویی انتخاب کنید.";
    if (!selectedSource?.enabled) return "منبع انتخاب‌شده غیرفعال است.";
    if (cameraLoadError) return "فهرست دوربین‌ها دریافت نشد؛ تطبیق camera_id ممکن نیست.";
    if (!selectedCameraId) return "منبع انتخاب‌شده با هیچ camera_id عددی تطبیق داده نشد.";
    if (!imageRef.current) return "برای ثبت ناحیه ابتدا منتظر دریافت یک فریم معتبر بمانید.";
    if (currentPoints.length < 3) return "برای ثبت ناحیه حداقل سه نقطه لازم است.";
    return null;
  }, [authLoading, cameraLoadError, canWrite, currentPoints.length, selectedCameraId, selectedSource, selectedSourceId]);

  const videoAspectRatio = `${Math.max(1, frameDimensions.width)} / ${Math.max(1, frameDimensions.height)}`;

  return (
    <Layout
      title="🗺️ مدیریت نواحی نظارتی"
      subtitle="ابتدا دوربین یا ویدیوی مورد نظر را انتخاب کنید، سپس روی تصویر کلیک کنید تا نقاط ناحیه را مشخص کنید"
      showHeader={true}
      showFooter={true}
    >
      <style>{`
        .hover-effect-back:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
        }
        .areas-page-grid {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 320px;
          gap: 20px;
          align-items: start;
          width: 100%;
        }
        .areas-video-shell {
          margin-inline: auto;
        }
        @media (max-width: 1100px) {
          .areas-page-grid {
            grid-template-columns: minmax(0, 1fr);
          }
          .areas-controls-panel {
            width: 100% !important;
          }
        }
        @media (max-width: 720px) {
          .areas-page-content {
            padding: 12px !important;
          }
          .areas-topbar {
            padding: 0 12px 12px !important;
          }
        }
        @keyframes areasSlideIn {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
      `}</style>

      <div
        className="areas-topbar"
        dir="rtl"
        style={{
          padding: "0 20px 20px 20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <button
          type="button"
          onClick={() => router.push("/rooms")}
          className="hover-effect-back"
          style={{
            padding: "10px 20px",
            background: "linear-gradient(135deg, #6366f1, #4f46e5)",
            color: "white",
            border: "none",
            borderRadius: "10px",
            cursor: "pointer",
            fontWeight: 600,
            fontSize: "0.9rem",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            transition: "all 0.3s ease",
            fontFamily: "var(--app-font-family)",
          }}
        >
          <span>⬅️</span>
          <span>بازگشت به مدیریت اماکن</span>
        </button>

        <div style={{ fontSize: "0.875rem", color: isDark ? "#94a3b8" : "#64748b" }}>
          {visibleRooms.length.toLocaleString("fa-IR")} ناحیه برای دوربین فعلی
        </div>
      </div>

      <div className="areas-page-content" dir="rtl" style={{ padding: "20px", flex: 1, minHeight: 0 }}>
        {message && (
          <div
            style={{
              position: "fixed",
              top: "80px",
              right: "20px",
              background: message.type === "success" ? "#10b981" : "#ef4444",
              color: "white",
              padding: "12px 20px",
              borderRadius: "8px",
              zIndex: 1000,
              animation: "areasSlideIn 0.3s ease",
              boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
            }}
          >
            {message.text}
          </div>
        )}

        <div className="areas-page-grid">
          <div
            ref={videoPanelRef}
            style={{
              width: "100%",
              minWidth: 0,
              display: "flex",
              justifyContent: "center",
              alignItems: "flex-start",
            }}
          >
            <section
              className="areas-video-shell"
              style={{
                position: "relative",
                borderRadius: "12px",
                overflow: "hidden",
                boxShadow: "0 8px 32px rgba(0,0,0,0.3)",
                background: "#000",
                width: displaySize.width > 0 ? `${displaySize.width}px` : "100%",
                height: displaySize.height > 0 ? `${displaySize.height}px` : undefined,
                maxWidth: "100%",
                aspectRatio: videoAspectRatio,
                flexShrink: 0,
              }}
            >
              <canvas
              ref={canvasRef}
              onClick={handleCanvasClick}
              style={{
                display: "block",
                cursor: selectedSourceId && isConnected ? "crosshair" : "not-allowed",
                width: "100%",
                height: "100%",
                objectFit: "contain",
                opacity: selectedSourceId && isConnected ? 1 : 0.78,
              }}
            />

            <div
              style={{
                position: "absolute",
                top: "10px",
                right: "10px",
                background: isConnected ? "rgba(16, 185, 129, 0.9)" : "rgba(239, 68, 68, 0.9)",
                color: "white",
                padding: "5px 9px",
                borderRadius: "6px",
                fontSize: "var(--app-font-size-xs)",
                zIndex: 10,
                boxShadow: "0 2px 8px rgba(0,0,0,.25)",
              }}
            >
              {isConnected
                ? `✅ متصل • ${fps.toLocaleString("fa-IR")} FPS`
                : isLoading
                  ? "🔄 در حال اتصال"
                  : selectedSourceId
                    ? "❌ قطع"
                    : "⚠️ منبع انتخاب نشده"}
            </div>

            {!isConnected && selectedSourceId && (
              <button
                type="button"
                onClick={reconnect}
                style={{
                  position: "absolute",
                  top: "44px",
                  right: "10px",
                  zIndex: 10,
                  border: "1px solid rgba(255,255,255,.35)",
                  borderRadius: "6px",
                  padding: "5px 9px",
                  background: "rgba(0,0,0,.65)",
                  color: "white",
                  cursor: "pointer",
                  fontFamily: "var(--app-font-family)",
                }}
              >
                اتصال مجدد
              </button>
            )}

            {selectedSource && (
              <div
                style={{
                  position: "absolute",
                  bottom: "10px",
                  right: "10px",
                  background: "rgba(0,0,0,0.72)",
                  color: "#cbd5e1",
                  padding: "5px 10px",
                  borderRadius: "6px",
                  fontSize: "var(--app-font-size-sm)",
                  zIndex: 10,
                }}
              >
                {getSourceTypeLabel(selectedSource)}: {selectedSource.name} • بخش: {selectedSection?.name ?? "بدون بخش"} • {visibleRooms.length.toLocaleString("fa-IR")} ناحیه مرتبط با دوربین
              </div>
            )}
            </section>
          </div>

          <aside
            className="areas-controls-panel"
            style={{
              background: isDark ? "rgba(0,0,0,0.52)" : "rgba(15,23,42,0.94)",
              borderRadius: "12px",
              padding: "20px",
              width: "320px",
              maxWidth: "100%",
              backdropFilter: "blur(10px)",
              boxShadow: "0 4px 12px rgba(0,0,0,0.18)",
              boxSizing: "border-box",
            }}
          >
            <h3 style={{ margin: "0 0 12px", color: "#fff" }}>🎞️ انتخاب منبع ویدیویی</h3>

            <div
              style={{
                display: "flex",
                gap: "8px",
                marginBottom: "14px",
                color: "#cbd5e1",
                fontSize: "var(--app-font-size-xs)",
              }}
            >
              <span style={{ flex: 1, padding: "6px 8px", borderRadius: "7px", background: "rgba(59,130,246,.14)", textAlign: "center" }}>
                📷 {cameraSourceOptions.length.toLocaleString("fa-IR")} دوربین
              </span>
              <span style={{ flex: 1, padding: "6px 8px", borderRadius: "7px", background: "rgba(168,85,247,.14)", textAlign: "center" }}>
                🎬 {staticVideoSourceOptions.length.toLocaleString("fa-IR")} ویدیو
              </span>
            </div>

            {dataLoading ? (
              <div style={{ color: "#94a3b8", textAlign: "center", padding: "10px" }}>
                در حال دریافت منابع از /api/v1/sources...
              </div>
            ) : cameraSourceOptions.length === 0 && staticVideoSourceOptions.length === 0 ? (
              <div style={{ color: "#f59e0b", textAlign: "center", padding: "10px", fontSize: "var(--app-font-size-sm)" }}>
                هیچ دوربین یا ویدیویی در /api/v1/sources ثبت نشده است
                <br />
                <button
                  type="button"
                  onClick={() => void fetchData()}
                  style={{
                    marginTop: "8px",
                    padding: "4px 12px",
                    background: "var(--accent)",
                    border: "none",
                    borderRadius: "6px",
                    color: "white",
                    cursor: "pointer",
                    fontSize: "var(--app-font-size-sm)",
                  }}
                >
                  تلاش مجدد
                </button>
              </div>
            ) : (
              <div style={{ marginBottom: "20px" }}>
                {cameraSourceOptions.length > 0 && (
                  <div style={{ marginBottom: staticVideoSourceOptions.length > 0 ? "14px" : 0 }}>
                    <ComboBox<string>
                      options={cameraSourceOptions}
                      value={selectedSource?.source_type !== "static_video" ? selectedSourceId || null : null}
                      onChange={selectSource}
                      label="دوربین‌ها"
                      placeholder="انتخاب دوربین"
                      emptyMessage="دوربینی یافت نشد"
                      width="100%"
                    />
                  </div>
                )}

                {staticVideoSourceOptions.length > 0 && (
                  <ComboBox<string>
                    options={staticVideoSourceOptions}
                    value={selectedSource?.source_type === "static_video" ? selectedSourceId || null : null}
                    onChange={selectSource}
                    label="ویدیوهای استاتیک"
                    placeholder="انتخاب ویدیو"
                    emptyMessage="ویدیویی یافت نشد"
                    width="100%"
                  />
                )}

                {selectedSourceId && (
                  <div
                    style={{
                      marginTop: "10px",
                      fontSize: "var(--app-font-size-sm)",
                      color: isConnected ? "#10b981" : "#f59e0b",
                      textAlign: "center",
                    }}
                  >
                    {isConnected
                      ? selectedCameraId
                        ? `🔴 ${getSourceTypeLabel(selectedSource)} آماده ثبت ناحیه است`
                        : `▶️ ${getSourceTypeLabel(selectedSource)} آماده نمایش است`
                      : error ?? `⏳ در حال اتصال به ${getSourceTypeLabel(selectedSource)}...`}
                  </div>
                )}
              </div>
            )}

            {selectedSourceId && !selectedCameraId && (
              <div
                style={{
                  color: "#f59e0b",
                  margin: "-8px 0 14px",
                  padding: "8px 10px",
                  border: "1px solid rgba(245,158,11,.35)",
                  borderRadius: "8px",
                  background: "rgba(245,158,11,.1)",
                  fontSize: "var(--app-font-size-xs)",
                  lineHeight: 1.8,
                }}
              >
                {selectedSource?.source_type === "static_video"
                  ? <>این ویدیو از مسیر <code>/api/v1/sources</code> قابل نمایش است، اما schema فعلی بک‌اند برای ثبت اماکن یک <code>camera_id</code> معتبر می‌خواهد؛ بنابراین ذخیره ناحیه برای ویدیو غیرفعال است.</>
                  : <>منبع دوربین از <code>/api/v1/sources</code> دریافت شد، اما با رکورد عددی دوربین تطبیق داده نشد؛ تا زمان دریافت <code>camera_id</code> معتبر، ذخیره ناحیه غیرفعال است.</>}
              </div>
            )}

            {cameraLoadError && (
              <div style={{ color: "#fecaca", margin: "0 0 14px", padding: "8px 10px", border: "1px solid rgba(239,68,68,.4)", borderRadius: 8, background: "rgba(239,68,68,.1)", fontSize: "var(--app-font-size-xs)" }}>
                خطا در دریافت دوربین‌ها: {cameraLoadError}
              </div>
            )}

            <hr style={{ borderColor: "rgba(255,255,255,0.1)", margin: "15px 0" }} />
            <h3 style={{ margin: "0 0 15px", color: "#fff" }}>🎯 نواحی تعریف شده</h3>

            <div style={{ background: "#fbbf24", color: "#000", padding: "10px", borderRadius: "8px", marginBottom: "12px" }}>
              <strong>نقاط فعلی: {currentPoints.length.toLocaleString("fa-IR")}</strong>
              {currentPoints.length >= 3 && <div style={{ fontSize: "var(--app-font-size-sm)", marginTop: "5px" }}>✅ آماده ذخیره (Enter)</div>}
            </div>

            {currentPoints.length >= 3 && (
              <input
                type="text"
                placeholder="نام ناحیه (اختیاری)"
                value={currentAreaName}
                onChange={(event) => setCurrentAreaName(event.target.value)}
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  padding: "8px 12px",
                  marginBottom: "10px",
                  borderRadius: "8px",
                  border: "1px solid var(--accent)",
                  background: "#1f2937",
                  color: "#fff",
                  fontSize: "0.875rem",
                  fontFamily: "var(--app-font-family)",
                }}
              />
            )}

            <div style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
              {canWrite && (
                <button
                  type="button"
                  onClick={saveRedesign}
                  disabled={Boolean(saveBlockReason)}
                  style={{
                    flex: 1,
                    padding: "10px",
                    background: saveBlockReason ? "#64748b" : "#10b981",
                    border: "none",
                    borderRadius: "8px",
                    color: "white",
                    cursor: saveBlockReason ? "not-allowed" : "pointer",
                    fontFamily: "var(--app-font-family)",
                  }}
                >
                  💾 {editingRoom ? "ذخیره بازطراحی" : "ذخیره و ایجاد اماکن"} (Enter)
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setCurrentPoints([]);
                  setEditingRoom(null);
                }}
                style={{
                  padding: "10px 15px",
                  background: "#ef4444",
                  border: "none",
                  borderRadius: "8px",
                  color: "white",
                  cursor: "pointer",
                  fontFamily: "var(--app-font-family)",
                }}
              >
                🗑️ پاک کردن
              </button>
            </div>
            {canWrite && saveBlockReason && (
              <div style={{ color: "#fbbf24", margin: "-10px 0 14px", fontSize: "var(--app-font-size-xs)", lineHeight: 1.8 }}>
                {saveBlockReason}
              </div>
            )}

            <div style={{ maxHeight: "360px", overflowY: "auto" }}>
              {visibleRooms.length === 0 ? (
                <div style={{ color: "#94a3b8", textAlign: "center", padding: "20px" }}>
                  {selectedCameraId ? "هنوز ناحیه‌ای برای این دوربین تعریف نشده است" : "برای ویدیوی استاتیک امکان ثبت اماکن در بک‌اند وجود ندارد"}
                </div>
              ) : (
                visibleRooms.map((room, index) => {
                  const points = parsePolygonJson(room.polygon_json);
                  const color = COLORS[index % COLORS.length];
                  return (
                    <div
                      key={room.id}
                      style={{
                        background: `${color}20`,
                        border: `2px solid ${color}`,
                        borderRadius: "8px",
                        padding: "10px",
                        marginBottom: "10px",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                        <strong style={{ color }}>{room.name}</strong>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => void deleteRoom(room)}
                            style={{ background: "none", border: "none", color: "#ef4444", cursor: "pointer", fontSize: "1.125rem" }}
                            title="حذف"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                      <div style={{ fontSize: "var(--app-font-size-2xs)", color: "#94a3b8", marginTop: "5px" }}>
                        {points.length.toLocaleString("fa-IR")} نقطه • شناسه اماکن: {room.id.toLocaleString("fa-IR")}
                      </div>
                      {canWrite && (
                        <div style={{ display: "flex", gap: "6px", marginTop: "8px", flexWrap: "wrap" }}>
                          <button
                            type="button"
                            onClick={() => openEditModal(room)}
                            style={{ border: 0, borderRadius: "6px", padding: "5px 9px", cursor: "pointer", color: "#0ea5e9", background: "rgba(14,165,233,.14)" }}
                          >
                            ✏️ ویرایش
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(room, true)}
                            style={{ border: 0, borderRadius: "6px", padding: "5px 9px", cursor: "pointer", color: "#a78bfa", background: "rgba(139,92,246,.15)" }}
                          >
                            🖊️ بازطراحی
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowTips((current) => !current)}
              className="hover-effect-back"
              style={{
                width: "100%",
                marginTop: "15px",
                padding: "10px",
                background: "var(--accent-gradient)",
                border: "none",
                borderRadius: "8px",
                color: "white",
                cursor: "pointer",
                fontFamily: "var(--app-font-family)",
                fontSize: "0.8125rem",
                fontWeight: 600,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                transition: "all 0.3s ease",
              }}
            >
              <span>💡</span>
              <span>{showTips ? "بستن راهنما" : "نمایش راهنما"}</span>
            </button>
          </aside>
        </div>
      </div>

      {showTips && (
        <div
          dir="rtl"
          style={{
            position: "fixed",
            bottom: "20px",
            right: "20px",
            background: "rgba(0, 0, 0, 0.95)",
            backdropFilter: "blur(12px)",
            border: "1px solid rgba(139, 92, 246, 0.3)",
            borderRadius: "12px",
            padding: "16px",
            minWidth: "280px",
            zIndex: 1000,
            animation: "areasSlideIn 0.3s ease",
            boxShadow: "0 8px 32px rgba(0,0,0,0.3)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px", paddingBottom: "8px", borderBottom: "1px solid rgba(255,255,255,0.1)" }}>
            <div style={{ color: "#8b5cf6", fontWeight: "bold", fontSize: "0.875rem" }}>💡 راهنمای استفاده</div>
            <button type="button" onClick={() => setShowTips(false)} style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer", fontSize: "1.125rem" }}>✕</button>
          </div>
          <div style={{ fontSize: "var(--app-font-size-sm)", color: "#cbd5e1", lineHeight: 2 }}>
            <div>🖱️ <strong>کلیک چپ</strong> روی تصویر: اضافه کردن نقطه</div>
            <div>📍 <strong>نقاط فعلی</strong>: {currentPoints.length.toLocaleString("fa-IR")} نقطه</div>
            <div>⏎ <strong>Enter</strong>: ذخیره ناحیه و ایجاد اماکن</div>
            <div>🗑️ <strong>D</strong>: حذف آخرین نقطه</div>
            <div>❌ <strong>C</strong>: پاک کردن همه نقاط</div>
            <div style={{ color: "#f59e0b", marginTop: "4px" }}>هر ناحیه با شناسه دوربین فعلی در بک‌اند ذخیره می‌شود.</div>
          </div>
        </div>
      )}

      {modalOpen && <CreateAreaRoomModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingRoom(null);
          setPendingPoints([]);
        }}
        onSubmit={submitRoom}
        mode={modalMode}
        initialData={editingRoom}
        sections={sections}
        cameras={roomCameraOptions}
        fixedSectionId={editingRoom?.section_id ?? selectedSectionId}
        fixedCameraId={editingRoom?.camera_id ?? selectedCameraId}
        points={pendingPoints.length >= 3 ? pendingPoints : undefined}
        areaName={editingRoom?.name ?? currentAreaName}
        isSubmitting={submitting}
      />}
    </Layout>
  );

}
