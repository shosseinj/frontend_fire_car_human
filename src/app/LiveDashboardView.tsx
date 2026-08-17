"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import PersonPanel from "./components/panels/PersonPanel";
import NormalVideoPlayer from "./components/video/NormalVideoPlayer";
import VideoPlayer from "./components/video/VideoPlayer";
import { useDetections, type DetectionPerson } from "./components/hooks/useDetections";
import { beginDetectionStoreMutation, completeDetectionStoreMutation, rollbackDetectionStoreMutation, type Detection } from "./components/hooks/useVideoStream";
import CameraSelector from "./components/ui/CameraSelector";
import ComboBox from "./components/ui/ComboBox";
import { URLs } from "./config/urls";
import { authFetch, useAuth } from "./providers/AuthProvider";
import { confirmApp, toastError, toastInfo, toastSuccess } from "./utils/alerts";
import type { LogCategory } from "./utils/logConfidence";
import { buildDetectionPatchFromLogResponse, buildLogCategoryUpdatePayload, buildOptimisticDetectionPatch, updateLogPerson } from "./utils/logReclassification";
import { matchLogPersonToPersonnel } from "./utils/logPersonSelection";
import { canManageApplication, canReadPersonnel, canSystemApplication, permissionDeniedMessage } from "./utils/permissions";
import { fetchBroadcastGpuSources } from "./services/liveBranchApi";
import { fetchSourceVideoRecords } from "./services/sourceVideoApi";
import styles from "./Dashboard.module.css";
import modalStyles from "./components/modals/AppModal.module.css";

interface SelectorCamera {
  id: string;
  wsId: string;
  name: string;
  location: string;
  enabled: boolean;
  active: boolean;
}

interface PersonnelOptionSource {
  id: number;
  fname?: string;
  lname?: string;
  national_code: string;
}

type ManualTarget = Exclude<LogCategory, "middle">;
type DragState = { person: DetectionPerson; category: LogCategory } | null;
type NormalStreamBackend = "gpu" | "fall back";

const MAX_CAMERAS_LIMIT = 16;
const STORAGE_KEY = "user_selected_cameras";
const COLLAPSED_WIDTH = "46px";

export function LiveDashboardView() {
  const router = useRouter();
  const { user } = useAuth();
  const canReclassifyLogs = canManageApplication(user);
  const canDeleteLogs = canSystemApplication(user);
  const canLoadPersonnel = canReadPersonnel(user);
  const [spotlightCameraId, setSpotlightCameraId] = useState<string | null>(null);
  const [isKnownPanelVisible, setIsKnownPanelVisible] = useState(true);
  const [isUnknownPanelVisible, setIsUnknownPanelVisible] = useState(true);
  const [selectedCameraIds, setSelectedCameraIds] = useState<string[]>([]);
  const [isSelectorOpen, setIsSelectorOpen] = useState(false);
  const [isLoadingStorage, setIsLoadingStorage] = useState(true);
  const [cameras, setCameras] = useState<SelectorCamera[]>([]);
  const [isLoadingCameras, setIsLoadingCameras] = useState(true);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [personnelList, setPersonnelList] = useState<PersonnelOptionSource[]>([]);
  const [isPersonnelLoading, setIsPersonnelLoading] = useState(false);
  const personnelRequestRef = useRef<Promise<PersonnelOptionSource[]> | null>(null);
  const [selectedPersonnelId, setSelectedPersonnelId] = useState<number>(0);
  const [pendingKnownLog, setPendingKnownLog] = useState<DetectionPerson | null>(null);
  const [dragState, setDragState] = useState<DragState>(null);
  const [moveBusyId, setMoveBusyId] = useState<number | null>(null);
  const [deletingLogId, setDeletingLogId] = useState<number | null>(null);
  const [deletedLogIds, setDeletedLogIds] = useState<Set<number>>(() => new Set());
  const [normalStreamBackend, setNormalStreamBackend] = useState<NormalStreamBackend>("gpu");

  const loadSavedSelections = useCallback((availableCameras: SelectorCamera[]) => {
    try {
      const savedCameras = localStorage.getItem(STORAGE_KEY);
      if (savedCameras && availableCameras.length > 0) {
        const parsed: unknown = JSON.parse(savedCameras);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const validCameras = parsed
            .filter((id): id is string => typeof id === "string")
            .flatMap((savedId) => {
              const camera = availableCameras.find((item) => item.id === savedId || item.wsId === savedId);
              return camera ? [camera.id] : [];
            });
          setSelectedCameraIds(validCameras.length > 0 ? [...new Set(validCameras)] : [availableCameras[0].id]);
        } else {
          setSelectedCameraIds([availableCameras[0].id]);
        }
      } else if (availableCameras.length > 0) {
        setSelectedCameraIds([availableCameras[0].id]);
      }
    } catch (error) {
      console.error("Error loading saved cameras:", error);
      if (availableCameras.length > 0) setSelectedCameraIds([availableCameras[0].id]);
    } finally {
      setIsLoadingStorage(false);
    }
  }, []);

  const fetchCameras = useCallback(async () => {
    try {
      setIsLoadingCameras(true);
      setCameraError(null);

      // Source discovery must not depend on the GPU branch. If the GPU path is
      // unavailable, users still need the same registry list for CPU fallback.
      const [sourceResult, gpuResult] = await Promise.allSettled([fetchSourceVideoRecords({ cache: "no-store" }), fetchBroadcastGpuSources()]);

      const gpuSources = gpuResult.status === "fulfilled" ? gpuResult.value.sources : [];
      const gpuStatusByUri = new Map(gpuSources.map((source) => [source.source_uri, source] as const));

      const sourceRecords = sourceResult.status === "fulfilled" ? sourceResult.value : [];
      const selectorByRuntimeId = new Map<string, SelectorCamera>();
      const disabledSourceUris = new Set(
        sourceRecords.filter((source) => !source.enabled).map((source) => source.source_uri),
      );

      sourceRecords.forEach((source) => {
        if (!source.enabled) return;
        const gpuStatus = gpuStatusByUri.get(source.source_uri);
        selectorByRuntimeId.set(source.source_id, {
          id: source.source_id,
          wsId: source.source_id,
          name: source.name,
          enabled: true,
          active: gpuStatus?.active ?? false,
          location: `${source.source_type === "static_video" ? "ویدیوی ثابت" : "دوربین"} · ${source.frame_width || "--"}×${source.frame_height || "--"}${gpuStatus?.active ? " · GPU آماده" : ""}`,
        });
      });

      // Merge GPU-registry-only rows only when they are enabled. If the source
      // registry explicitly marks the same URI disabled, that state wins.
      gpuSources.forEach((source) => {
        if (!source.enabled || disabledSourceUris.has(source.source_uri)) return;
        if (selectorByRuntimeId.has(source.source_uri)) return;
        selectorByRuntimeId.set(source.source_uri, {
          id: source.source_uri,
          wsId: source.source_uri,
          name: source.name,
          enabled: true,
          active: source.active,
          location: `${source.source_type === "static_video" ? "ویدیوی ثابت" : "دوربین"} · ${source.frame_width || "--"}×${source.frame_height || "--"}${source.active ? " · GPU آماده" : ""}`,
        });
      });

      const selectorCameras = [...selectorByRuntimeId.values()];
      selectorCameras.sort((left, right) => {
        const rank = (camera: SelectorCamera) => (camera.enabled && camera.active ? 2 : camera.enabled ? 1 : 0);
        const rankDelta = rank(right) - rank(left);
        if (rankDelta !== 0) return rankDelta;
        return left.name.localeCompare(right.name, "fa");
      });

      if (selectorCameras.length > 0) {
        setCameras(selectorCameras);
        loadSavedSelections(selectorCameras);
        if (sourceResult.status === "rejected") {
          console.warn("Source preview list unavailable; using GPU registry fallback", sourceResult.reason);
        }
      } else {
        const sourceError = sourceResult.status === "rejected" ? sourceResult.reason : null;
        const gpuError = gpuResult.status === "rejected" ? gpuResult.reason : null;
        if (sourceError || gpuError) {
          throw sourceError instanceof Error ? sourceError : gpuError instanceof Error ? gpuError : new Error("منابع ویدیویی دریافت نشد");
        }
        setCameraError("هیچ منبع ویدیویی ثبت‌شده‌ای یافت نشد");
        setCameras([]);
        setIsLoadingStorage(false);
      }
    } catch (error) {
      console.error("Error fetching video sources:", error);
      setCameraError(error instanceof Error ? error.message : "خطا در دریافت منابع ویدیویی");
      setCameras([]);
      setIsLoadingStorage(false);
    } finally {
      setIsLoadingCameras(false);
    }
  }, [loadSavedSelections]);

  useEffect(() => {
    void fetchCameras();
  }, [fetchCameras]);

  const loadPersonnelList = useCallback(async (): Promise<PersonnelOptionSource[]> => {
    if (!canLoadPersonnel) {
      throw new Error("برای انتساب لاگ به فرد، مجوز مشاهده پرسنل لازم است.");
    }
    if (personnelList.length > 0) return personnelList;
    if (personnelRequestRef.current) return personnelRequestRef.current;

    setIsPersonnelLoading(true);
    const request = (async () => {
      try {
        const response = await authFetch(`${URLs.fastapi.personnel}/?skip=0&limit=1000`, {
          cache: "no-store",
        });
        if (!response.ok) {
          throw new Error(`خطا در دریافت فهرست پرسنل (${response.status})`);
        }
        const data = (await response.json()) as PersonnelOptionSource[];
        const normalized = Array.isArray(data) ? data : [];
        setPersonnelList(normalized);
        return normalized;
      } finally {
        personnelRequestRef.current = null;
        setIsPersonnelLoading(false);
      }
    })();

    personnelRequestRef.current = request;
    return request;
  }, [canLoadPersonnel, personnelList]);

  useEffect(() => {
    if (!isLoadingStorage && selectedCameraIds.length > 0 && cameras.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(selectedCameraIds));
    }
  }, [selectedCameraIds, isLoadingStorage, cameras.length]);

  const allCameras = useMemo(() => cameras.filter((camera) => selectedCameraIds.includes(camera.id)), [cameras, selectedCameraIds]);

  const resolvedSpotlightCameraId = spotlightCameraId && allCameras.some((camera) => camera.id === spotlightCameraId) ? spotlightCameraId : (allCameras[0]?.id ?? null);
  const spotlightCamera = resolvedSpotlightCameraId ? (allCameras.find((camera) => camera.id === resolvedSpotlightCameraId) ?? null) : null;
  const otherCameras = resolvedSpotlightCameraId ? allCameras.filter((camera) => camera.id !== resolvedSpotlightCameraId) : [];
  const leftPreviewCameras = otherCameras.filter((_, index) => index % 2 === 0);
  const rightPreviewCameras = otherCameras.filter((_, index) => index % 2 === 1);
  const selectedCameraCount = allCameras.length;
  const previewCameraCount = otherCameras.length;
  const hasMultipleSelectedCameras = selectedCameraCount > 1;
  const hasLeftPreviewCameras = leftPreviewCameras.length > 0;
  const hasRightPreviewCameras = rightPreviewCameras.length > 0;
  const videoGridLayoutClass = hasLeftPreviewCameras && hasRightPreviewCameras ? styles.videoGridBoth : hasLeftPreviewCameras ? styles.videoGridLeftOnly : styles.videoGridRightOnly;

  const { leftLogs, rightLogs, middleLogs, isLoading: personsLoading, error: personsError, refresh: refreshPersons } = useDetections();
  const visibleLeftLogs = useMemo(() => leftLogs.filter((person) => !deletedLogIds.has(person.id)), [deletedLogIds, leftLogs]);
  const visibleMiddleLogs = useMemo(() => middleLogs.filter((person) => !deletedLogIds.has(person.id)), [deletedLogIds, middleLogs]);
  const visibleRightLogs = useMemo(() => rightLogs.filter((person) => !deletedLogIds.has(person.id)), [deletedLogIds, rightLogs]);

  const personnelOptions = useMemo(
    () =>
      personnelList.map((person) => ({
        value: person.id,
        label: `${person.fname || ""} ${person.lname || ""} (${person.national_code})`.trim(),
      })),
    [personnelList],
  );

  const handlePersonClick = (personName: string, logId?: number, personnelId?: number) => {
    const params = new URLSearchParams();
    if (logId) params.set("logId", logId.toString());
    if (personnelId) params.set("personnel_id", personnelId.toString());
    router.push(`/person/${encodeURIComponent(personName)}${params.toString() ? `?${params.toString()}` : ""}`);
  };

  const handleDeleteUnknownLog = useCallback(async (person: DetectionPerson) => {
    if (!canDeleteLogs) {
      toastError(permissionDeniedMessage, "عدم دسترسی");
      return;
    }
    if (deletingLogId !== null) return;
    const confirmed = await confirmApp(
      `لاگ ناشناس با شناسه ${person.id.toLocaleString("fa-IR")} حذف شود؟ این عملیات غیرقابل بازگشت است.`,
      "حذف لاگ ناشناس",
    );
    if (!confirmed) return;

    setDeletingLogId(person.id);
    try {
      const response = await authFetch(URLs.fastapi.logById(person.id), { method: "DELETE" });
      if (!response.ok) {
        const payload = await response.json().catch(() => null) as { detail?: unknown } | null;
        const detail = typeof payload?.detail === "string" && payload.detail.trim()
          ? payload.detail
          : `حذف لاگ با خطا مواجه شد (${response.status})`;
        throw new Error(detail);
      }

      setDeletedLogIds((current) => {
        const next = new Set(current);
        next.add(person.id);
        return next;
      });
      toastSuccess("لاگ ناشناس با موفقیت حذف شد.", "حذف موفق");
      void refreshPersons();
    } catch (error) {
      toastError(error instanceof Error ? error.message : "حذف لاگ انجام نشد.", "خطا در حذف لاگ");
    } finally {
      setDeletingLogId(null);
    }
  }, [canDeleteLogs, deletingLogId, refreshPersons]);

  const handleCameraSelectionChange = (selectedIds: string[]) => {
    setSelectedCameraIds(selectedIds);
    if (spotlightCameraId && !selectedIds.includes(spotlightCameraId)) {
      setSpotlightCameraId(selectedIds[0] || null);
    }
  };

  const openKnownLogModal = async (person: DetectionPerson) => {
    if (!canReclassifyLogs) {
      toastError(permissionDeniedMessage, "عدم دسترسی");
      return;
    }
    if (!canLoadPersonnel) {
      toastError("برای انتساب لاگ به فرد، مجوز مشاهده پرسنل لازم است.", "عدم دسترسی");
      return;
    }
    setPendingKnownLog(person);
    setSelectedPersonnelId(0);
    try {
      const availablePersonnel = await loadPersonnelList();
      if (availablePersonnel.length === 0) {
        toastInfo("فهرست پرسنل خالی است.");
        return;
      }
      setSelectedPersonnelId(matchLogPersonToPersonnel(person, availablePersonnel));
    } catch (error) {
      setPendingKnownLog(null);
      setSelectedPersonnelId(0);
      console.error("Failed to load personnel for dashboard move:", error);
      toastError(error instanceof Error ? error.message : "فهرست پرسنل دریافت نشد.", "خطا در دریافت پرسنل");
    }
  };

  const applyMove = async (person: DetectionPerson, target: ManualTarget, selectedPerson?: PersonnelOptionSource) => {
    if (!canReclassifyLogs) {
      toastError(permissionDeniedMessage, "عدم دسترسی");
      return;
    }
    if (target === "left" && !selectedPerson) {
      void openKnownLogModal(person);
      return;
    }

    if (moveBusyId !== null) return;
    setMoveBusyId(person.id);
    const classification = target === "left" ? "known" : "unknown";
    const selectedFullName = target === "left" ? `${selectedPerson?.fname || ""} ${selectedPerson?.lname || ""}`.trim() : undefined;
    const retainedPersonnelId = target === "left" ? (selectedPerson?.id ?? null) : null;
    const fallback = person as Detection;
    const mutationToken = beginDetectionStoreMutation(
      person.id,
      buildOptimisticDetectionPatch({
        fallback,
        classification,
        nationalCode: selectedPerson?.national_code,
        personnelId: retainedPersonnelId,
        fullName: selectedFullName,
      }),
      fallback,
    );

    // Update only identity fields optimistically. The card remains in its current
    // panel until the backend WebSocket publishes the authoritative classification.
    if (target === "left") {
      setPendingKnownLog(null);
      setSelectedPersonnelId(0);
    }
    setDragState(null);

    try {
      const payload = buildLogCategoryUpdatePayload(classification, selectedPerson?.national_code);
      const updated = await updateLogPerson(person.id, payload);

      completeDetectionStoreMutation(
        mutationToken,
        buildDetectionPatchFromLogResponse(updated, {
          fallback,
          personnelId: retainedPersonnelId,
          fullNameFallback: selectedFullName,
        }),
      );

      // Do not reconnect or refetch after a successful move. The existing live
      // WebSocket publishes the authoritative log_updated payload. Reconnecting
      // here caused an older initial snapshot to flash for a couple of seconds.

      const successMessages: Record<ManualTarget, string> = {
        left: "تغییر فرد ثبت شد؛ جایگاه لاگ با طبقه‌بندی سرور به‌روزرسانی می‌شود.",
        right: "تغییر لاگ ثبت شد؛ جایگاه آن با طبقه‌بندی سرور به‌روزرسانی می‌شود.",
      };
      toastSuccess(successMessages[target]);
    } catch (error) {
      rollbackDetectionStoreMutation(mutationToken);
      if (target === "left") {
        setPendingKnownLog(person);
        setSelectedPersonnelId(selectedPerson?.id ?? 0);
      }
      console.error("Dashboard log move failed:", error);
      toastError(error instanceof Error ? error.message : "انتقال لاگ انجام نشد.", "خطا در انتقال");
    } finally {
      setMoveBusyId(null);
      setDragState(null);
    }
  };

  const requestMove = (person: DetectionPerson, target: ManualTarget) => {
    if (!canReclassifyLogs) {
      setDragState(null);
      return;
    }
    setDragState(null);
    if (target === "left") {
      void openKnownLogModal(person);
      return;
    }
    void applyMove(person, target);
  };

  const handleCardDragStart = (event: React.DragEvent<HTMLDivElement>, person: DetectionPerson, category: LogCategory) => {
    if (!canReclassifyLogs) {
      event.preventDefault();
      return;
    }
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", String(person.id));
    setDragState({ person, category });
  };

  const handleCardDragEnd = () => setDragState(null);

  const handleDrop = (event: React.DragEvent<HTMLElement>, target: ManualTarget) => {
    event.preventDefault();
    if (!canReclassifyLogs) {
      setDragState(null);
      return;
    }
    if (!dragState || dragState.category === target || moveBusyId !== null) {
      setDragState(null);
      return;
    }
    requestMove(dragState.person, target);
  };

  const dashboardVariables = {
    "--known-width": isKnownPanelVisible ? "clamp(22rem, 27vw, 31rem)" : COLLAPSED_WIDTH,
    "--unknown-width": isUnknownPanelVisible ? "clamp(15.75rem, 20vw, 20.375rem)" : COLLAPSED_WIDTH,
  } as CSSProperties;

  return (
    <>
      <div className={styles.dashboard} style={dashboardVariables}>
        <aside className={`${styles.sideRail} ${styles.knownRail}`} onDragOver={(event) => canReclassifyLogs && dragState && event.preventDefault()} onDrop={(event) => canReclassifyLogs && handleDrop(event, "left")}>
          {isKnownPanelVisible ? (
            <div className={`${styles.panelFrame} ${dragState && dragState.category !== "left" ? styles.dropReady : ""}`} data-drop-label="رها کنید تا به شناخته‌شده منتقل شود">
              <PersonPanel
                title="شناخته‌شده‌ها"
                subtitle={`${visibleLeftLogs.length} مورد · طبقه‌بندی‌شده توسط سرور`}
                persons={visibleLeftLogs}
                isLoading={personsLoading && visibleLeftLogs.length === 0}
                error={personsError}
                onRefresh={refreshPersons}
                onPersonClick={canLoadPersonnel ? handlePersonClick : undefined}
                emptyMessage="تشخیص قطعی جدیدی ثبت نشده است"
                maxVisibleCards={100}
                height="100%"
                scale={0.9}
                imageWidth={210}
                category="left"
                draggableCards={canReclassifyLogs}
                draggedPersonId={dragState?.person.id}
                onCardDragStart={handleCardDragStart}
                onCardDragEnd={handleCardDragEnd}
              />
              <button className={styles.collapseButton} onClick={() => setIsKnownPanelVisible(false)}>
                جمع کردن
              </button>
            </div>
          ) : (
            <div className={styles.collapsedRail}>
              <button className={styles.expandButton} onClick={() => setIsKnownPanelVisible(true)} aria-label="نمایش پنل شناخته‌شده‌ها">
                ›
              </button>
              <span className={styles.collapsedLabel}>شناخته‌شده‌ها</span>
              <span className={styles.collapsedCount}>{visibleLeftLogs.length}</span>
            </div>
          )}
        </aside>

        <section className={styles.centerColumn}>
          <div className={styles.selectorBar}>
            <div className={styles.selectorToolbar}>
              <div className={styles.selectorControl}>
                <CameraSelector
                  availableCameras={cameras.map((camera) => ({
                    id: camera.id,
                    name: camera.name,
                    location: camera.location,
                  }))}
                  selectedCameraIds={selectedCameraIds}
                  onSelectionChange={handleCameraSelectionChange}
                  isOpen={isSelectorOpen}
                  onOpenChange={setIsSelectorOpen}
                  maxSelection={MAX_CAMERAS_LIMIT}
                />
              </div>
              <div className={styles.streamBackendSwitch} role="group" aria-label="روش پخش ویدیوی عادی">
                <button type="button" className={`${styles.streamBackendButton} ${normalStreamBackend === "gpu" ? styles.streamBackendButtonActive : ""}`} onClick={() => setNormalStreamBackend("gpu")} title="پخش بدون پردازش با GPU / Live Branch">
                  GPU
                  <span>پیش‌فرض</span>
                </button>
                <button
                  type="button"
                  className={`${styles.streamBackendButton} ${normalStreamBackend === "fall back" ? styles.streamBackendButtonActive : ""}`}
                  onClick={() => setNormalStreamBackend("fall back")}
                  title="پخش بدون پردازش با CPU / Video Wall WebSocket"
                >
                  fall back
                  <span>جایگزین</span>
                </button>
              </div>
            </div>
          </div>

          <div className={styles.videoStage}>
            {isLoadingCameras || (isLoadingStorage && cameras.length === 0) ? (
              <div className={styles.emptyVideo} role="status">
                <div className={styles.spinner} />
                <span>در حال بارگذاری منابع ویدیویی...</span>
              </div>
            ) : selectedCameraCount === 0 ? (
              <div className={styles.emptyVideo}>
                <span className={styles.emptyVideoIcon}>{cameraError ? "⚠️" : "🎥"}</span>
                <span>{cameraError ? cameraError : cameras.length > 0 ? "لطفاً حداقل یک منبع ویدیویی را انتخاب کنید" : "منبع ویدیویی برای نمایش ثبت نشده است"}</span>
                {cameraError ? (
                  <button className={styles.primaryButton} onClick={() => void fetchCameras()}>
                    تلاش مجدد برای منابع
                  </button>
                ) : cameras.length > 0 ? (
                  <button className={styles.primaryButton} onClick={() => setSelectedCameraIds([cameras[0].id])}>
                    انتخاب منبع پیش‌فرض
                  </button>
                ) : null}
              </div>
            ) : hasMultipleSelectedCameras && spotlightCamera ? (
              <div className={`${styles.videoGrid} ${videoGridLayoutClass}`} aria-label={`${previewCameraCount} پیش‌نمایش پیرامون منبع منتخب`}>
                {hasLeftPreviewCameras && (
                  <div className={`${styles.cameraRail} ${styles.leftCameraRail}`} aria-label="پیش‌نمایش منابع سمت چپ">
                    {leftPreviewCameras.map((camera) => (
                      <div className={styles.cameraTile} key={camera.id}>
                        {normalStreamBackend === "gpu" ? (
                          <NormalVideoPlayer sourceUri={camera.wsId} title={camera.name} compact onClick={() => setSpotlightCameraId(camera.id)} />
                        ) : (
                          <VideoPlayer streamMode="simple" cameraId={camera.wsId} title={camera.name} compact onClick={() => setSpotlightCameraId(camera.id)} routeBase="/" />
                        )}
                      </div>
                    ))}
                  </div>
                )}
                <div className={styles.spotlight}>
                  {normalStreamBackend === "gpu" ? (
                    <NormalVideoPlayer sourceUri={spotlightCamera.wsId} title={`${spotlightCamera.name} - ${spotlightCamera.location}`} isSpotlight />
                  ) : (
                    <VideoPlayer streamMode="simple" cameraId={spotlightCamera.wsId} title={`${spotlightCamera.name} - ${spotlightCamera.location}`} isSpotlight routeBase="/" />
                  )}
                </div>
                {hasRightPreviewCameras && (
                  <div className={`${styles.cameraRail} ${styles.rightCameraRail}`} aria-label="پیش‌نمایش منابع سمت راست">
                    {rightPreviewCameras.map((camera) => (
                      <div className={styles.cameraTile} key={camera.id}>
                        {normalStreamBackend === "gpu" ? (
                          <NormalVideoPlayer sourceUri={camera.wsId} title={camera.name} compact onClick={() => setSpotlightCameraId(camera.id)} />
                        ) : (
                          <VideoPlayer streamMode="simple" cameraId={camera.wsId} title={camera.name} compact onClick={() => setSpotlightCameraId(camera.id)} routeBase="/" />
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : spotlightCamera ? (
              <div className={styles.singleCameraStage}>
                {normalStreamBackend === "gpu" ? (
                  <NormalVideoPlayer sourceUri={spotlightCamera.wsId} title={`${spotlightCamera.name} - ${spotlightCamera.location}`} isSpotlight />
                ) : (
                  <VideoPlayer streamMode="simple" cameraId={spotlightCamera.wsId} title={`${spotlightCamera.name} - ${spotlightCamera.location}`} isSpotlight routeBase="/" />
                )}
              </div>
            ) : null}

            <div className={styles.statusBar}>
              <span className={styles.statusItem}>📹 {selectedCameraCount} منبع</span>
              <span className={styles.statusItem}>{normalStreamBackend === "gpu" ? "⚡ GPU · بدون AI" : "🖥️ Fall back · بدون AI"}</span>
              <span className={styles.statusItem}>✓ {visibleLeftLogs.length} شناخته‌شده</span>
              <span className={styles.statusItem}>؟ {visibleMiddleLogs.length} نامطمئن</span>
              <span className={styles.statusItem}>× {visibleRightLogs.length} ناشناس</span>
            </div>
          </div>

          <div className={`${styles.unsureFrame} ${dragState ? styles.dropBlocked : ""}`} data-drop-label="بخش نامطمئن فقط به‌صورت خودکار تعیین می‌شود">
            <PersonPanel
              title="لاگ‌های نامطمئن"
              subtitle="طبقه‌بندی نامطمئن بر اساس تنظیمات مؤثر دوربین"
              persons={visibleMiddleLogs}
              isLoading={personsLoading && visibleMiddleLogs.length === 0}
              error={personsError}
              onRefresh={refreshPersons}
              onPersonClick={canLoadPersonnel ? handlePersonClick : undefined}
              emptyMessage="تشخیص نامطمئنی در این بازه وجود ندارد"
              maxVisibleCards={100}
              height="100%"
              scale={0.72}
              imageWidth={112}
              orientation="horizontal"
              horizontalCardWidth="clamp(14rem, 20vw, 17rem)"
              horizontalCardMinWidth="14rem"
              headerPlacement="inline"
              compactEmptyState
              showFooter={false}
              category="middle"
              draggableCards={canReclassifyLogs}
              draggedPersonId={dragState?.person.id}
              onCardDragStart={handleCardDragStart}
              onCardDragEnd={handleCardDragEnd}
            />
          </div>
        </section>

        <aside className={`${styles.sideRail} ${styles.unknownRail}`} onDragOver={(event) => canReclassifyLogs && dragState && event.preventDefault()} onDrop={(event) => canReclassifyLogs && handleDrop(event, "right")}>
          {isUnknownPanelVisible ? (
            <div className={`${styles.panelFrame} ${dragState && dragState.category !== "right" ? styles.dropReady : ""}`} data-drop-label="رها کنید تا به ناشناس منتقل شود">
              <PersonPanel
                title="ناشناس‌ها"
                subtitle={`${visibleRightLogs.length} مورد · طبقه‌بندی‌شده توسط سرور`}
                persons={visibleRightLogs}
                isLoading={personsLoading && visibleRightLogs.length === 0}
                error={personsError}
                onRefresh={refreshPersons}
                onPersonClick={canLoadPersonnel ? handlePersonClick : undefined}
                onDeleteLog={canDeleteLogs ? handleDeleteUnknownLog : undefined}
                deletingLogId={deletingLogId}
                emptyMessage="تشخیص ناشناس جدیدی ثبت نشده است"
                maxVisibleCards={100}
                height="100%"
                scale={0.82}
                imageWidth={160}
                category="right"
                draggableCards={canReclassifyLogs}
                draggedPersonId={dragState?.person.id}
                onCardDragStart={handleCardDragStart}
                onCardDragEnd={handleCardDragEnd}
              />
              <button className={styles.collapseButton} onClick={() => setIsUnknownPanelVisible(false)}>
                جمع کردن
              </button>
            </div>
          ) : (
            <div className={styles.collapsedRail}>
              <button className={styles.expandButton} onClick={() => setIsUnknownPanelVisible(true)} aria-label="نمایش پنل ناشناس‌ها">
                ‹
              </button>
              <span className={styles.collapsedLabel}>ناشناس‌ها</span>
              <span className={styles.collapsedCount}>{visibleRightLogs.length}</span>
            </div>
          )}
        </aside>
      </div>

      {canReclassifyLogs && canLoadPersonnel && pendingKnownLog && (
        <div
          className={modalStyles.overlay}
          role="dialog"
          aria-modal="true"
          aria-labelledby="known-log-modal-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && moveBusyId === null) {
              setPendingKnownLog(null);
              setSelectedPersonnelId(0);
            }
          }}
        >
          <section className={`${modalStyles.modalCard} ${styles.knownLogModalCard}`} dir="rtl">
            <header className={modalStyles.header}>
              <div className={modalStyles.headerCopy}>
                <span className={modalStyles.eyebrow}>تغییر وضعیت لاگ</span>
                <h2 id="known-log-modal-title" className={modalStyles.title}>
                  انتقال به افراد شناخته‌شده
                </h2>
                <p className={modalStyles.subtitle}>برای تأیید این لاگ، فرد صحیح را انتخاب کنید. بخش نامطمئن به‌عنوان مقصد دستی در دسترس نیست.</p>
              </div>
              <button
                type="button"
                className={modalStyles.closeButton}
                aria-label="بستن"
                disabled={moveBusyId !== null}
                onClick={() => {
                  setPendingKnownLog(null);
                  setSelectedPersonnelId(0);
                }}
              >
                ×
              </button>
            </header>

            <div className={`${modalStyles.body} ${styles.knownLogModalBody}`}>
              <ComboBox options={personnelOptions} value={selectedPersonnelId} onChange={setSelectedPersonnelId} placeholder={isPersonnelLoading ? "در حال دریافت پرسنل..." : "انتخاب پرسنل..."} icon="👤" width="100%" disabled={isPersonnelLoading} />
            </div>

            <footer className={modalStyles.footer}>
              <button
                type="button"
                className="app-secondary-action"
                onClick={() => {
                  setPendingKnownLog(null);
                  setSelectedPersonnelId(0);
                }}
                disabled={moveBusyId !== null}
              >
                انصراف
              </button>
              <button
                type="button"
                className="app-primary-action"
                onClick={() => {
                  const selectedPerson = personnelList.find((person) => person.id === selectedPersonnelId);
                  if (!selectedPerson) {
                    toastInfo("لطفاً یک پرسنل را انتخاب کنید.");
                    return;
                  }
                  void applyMove(pendingKnownLog, "left", selectedPerson);
                }}
                disabled={moveBusyId !== null || isPersonnelLoading}
              >
                {isPersonnelLoading ? "در حال دریافت پرسنل…" : moveBusyId !== null ? "در حال ثبت…" : "تأیید انتقال"}
              </button>
            </footer>
          </section>
        </div>
      )}
    </>
  );
}
