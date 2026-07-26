"use client";

import { useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import PersonPanel from "./components/panels/PersonPanel";
import VideoPlayer from "./components/video/VideoPlayer";
import Layout from "./components/layout/Layout";
import { useDetections, type DetectionPerson } from "./components/hooks/useDetections";
import { updateDetectionInStore, type Detection } from "./components/hooks/useVideoStream";
import { useEffectiveConfidenceThresholds } from "./components/hooks/useEffectiveConfidenceThresholds";
import CameraSelector from "./components/ui/CameraSelector";
import ComboBox from "./components/ui/ComboBox";
import { URLs } from "./config/urls";
import { authFetch } from "./providers/AuthProvider";
import { toastError, toastInfo, toastSuccess } from "./utils/alerts";
import { formatConfidenceThreshold, type LogCategory } from "./utils/logConfidence";
import { buildDetectionPatchFromLogResponse, updateLogPerson } from "./utils/logReclassification";
import { matchLogPersonToPersonnel } from "./utils/logPersonSelection";
import { fetchPlayableSources } from "./services/playableSourceApi";
import {
  findPlayableSourceByReference,
  playableSourceTypeLabel,
  type PlayableSource,
} from "./types/playableSource";
import styles from "./Dashboard.module.css";
import modalStyles from "./components/modals/AppModal.module.css";

interface PersonnelOptionSource {
  id: number;
  fname?: string;
  lname?: string;
  national_code: string;
}

type ManualTarget = Exclude<LogCategory, "middle">;
type DragState = { person: DetectionPerson; category: LogCategory } | null;

const MAX_SOURCES_LIMIT = 16;
// Keep the legacy key so existing camera-only selections migrate automatically.
const STORAGE_KEY = "user_selected_cameras";
const COLLAPSED_WIDTH = "46px";

const describePlayableSource = (source: PlayableSource): string =>
  source.tasks.length > 0
    ? source.tasks.join("، ")
    : `${playableSourceTypeLabel(source.type)} · ${source.frameWidth}×${source.frameHeight}`;

export default function Home() {
  const router = useRouter();
  const [spotlightSourceKey, setSpotlightSourceKey] = useState<string | null>(null);
  const [isKnownPanelVisible, setIsKnownPanelVisible] = useState(true);
  const [isUnknownPanelVisible, setIsUnknownPanelVisible] = useState(true);
  const [selectedSourceKeys, setSelectedSourceKeys] = useState<string[]>([]);
  const [isSelectorOpen, setIsSelectorOpen] = useState(false);
  const [isLoadingStorage, setIsLoadingStorage] = useState(true);
  const [sources, setSources] = useState<PlayableSource[]>([]);
  const [isLoadingSources, setIsLoadingSources] = useState(true);
  const [sourceError, setSourceError] = useState<string | null>(null);
  const [personnelList, setPersonnelList] = useState<PersonnelOptionSource[]>([]);
  const [selectedPersonnelId, setSelectedPersonnelId] = useState<number>(0);
  const [pendingKnownLog, setPendingKnownLog] = useState<DetectionPerson | null>(null);
  const [dragState, setDragState] = useState<DragState>(null);
  const [moveBusyId, setMoveBusyId] = useState<number | null>(null);

  const loadSavedSelections = useCallback((availableSources: PlayableSource[]) => {
    try {
      const savedSources = localStorage.getItem(STORAGE_KEY);
      if (savedSources && availableSources.length > 0) {
        const parsed: unknown = JSON.parse(savedSources);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const validSourceKeys = parsed
            .filter(
              (value): value is string | number =>
                typeof value === "string" || typeof value === "number",
            )
            .flatMap((savedReference) => {
              const source = findPlayableSourceByReference(
                availableSources,
                String(savedReference),
              );
              return source ? [source.key] : [];
            });
          setSelectedSourceKeys(
            validSourceKeys.length > 0
              ? [...new Set(validSourceKeys)]
              : [availableSources[0].key],
          );
        } else {
          setSelectedSourceKeys([availableSources[0].key]);
        }
      } else if (availableSources.length > 0) {
        setSelectedSourceKeys([availableSources[0].key]);
      }
    } catch (error) {
      console.error("Error loading saved video sources:", error);
      if (availableSources.length > 0) {
        setSelectedSourceKeys([availableSources[0].key]);
      }
    } finally {
      setIsLoadingStorage(false);
    }
  }, []);

  const fetchSources = useCallback(async () => {
    try {
      setIsLoadingSources(true);
      setSourceError(null);
      const result = await fetchPlayableSources({ cache: "no-store" });
      const enabledSources = result.sources.filter((source) => source.enabled);

      setSources(enabledSources);
      setSourceError(result.issues.length > 0 ? result.issues.join(" · ") : null);
      if (enabledSources.length > 0) {
        loadSavedSelections(enabledSources);
      } else {
        if (result.issues.length === 0) {
          setSourceError("هیچ دوربین یا ویدئوی ثابت فعالی یافت نشد");
        }
        setIsLoadingStorage(false);
      }
    } catch (error) {
      console.error("Error fetching video sources:", error);
      setSourceError(
        error instanceof Error
          ? error.message
          : "خطا در دریافت فهرست منابع ویدیویی",
      );
      setSources([]);
      setIsLoadingStorage(false);
    } finally {
      setIsLoadingSources(false);
    }
  }, [loadSavedSelections]);

  useEffect(() => {
    const initializationTimer = window.setTimeout(() => {
      void fetchSources();
      void (async () => {
        try {
          const response = await authFetch(`${URLs.fastapi.personnel}/?skip=0&limit=1000`, {
            cache: "no-store",
          });
          if (!response.ok) return;
          const data = (await response.json()) as PersonnelOptionSource[];
          setPersonnelList(Array.isArray(data) ? data : []);
        } catch (error) {
          console.error("Failed to preload personnel for dashboard moves:", error);
        }
      })();
    }, 0);

    return () => window.clearTimeout(initializationTimer);
  }, [fetchSources]);

  useEffect(() => {
    if (!isLoadingStorage && selectedSourceKeys.length > 0 && sources.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(selectedSourceKeys));
    }
  }, [selectedSourceKeys, isLoadingStorage, sources.length]);

  const allSources = useMemo(
    () => sources.filter((source) => selectedSourceKeys.includes(source.key)),
    [sources, selectedSourceKeys],
  );

  const resolvedSpotlightSourceKey =
    spotlightSourceKey &&
    allSources.some((source) => source.key === spotlightSourceKey)
      ? spotlightSourceKey
      : (allSources[0]?.key ?? null);
  const spotlightSource = resolvedSpotlightSourceKey
    ? allSources.find((source) => source.key === resolvedSpotlightSourceKey) ?? null
    : null;
  const otherSources = resolvedSpotlightSourceKey
    ? allSources.filter((source) => source.key !== resolvedSpotlightSourceKey)
    : [];
  const leftPreviewSources = otherSources.filter((_, index) => index % 2 === 0);
  const rightPreviewSources = otherSources.filter((_, index) => index % 2 === 1);
  const selectedSourceCount = allSources.length;
  const previewSourceCount = otherSources.length;
  const hasMultipleSelectedSources = selectedSourceCount > 1;
  const hasLeftPreviewSources = leftPreviewSources.length > 0;
  const hasRightPreviewSources = rightPreviewSources.length > 0;
  const videoGridLayoutClass =
    hasLeftPreviewSources && hasRightPreviewSources
      ? styles.videoGridBoth
      : hasLeftPreviewSources
        ? styles.videoGridLeftOnly
        : styles.videoGridRightOnly;

  const { thresholds } = useEffectiveConfidenceThresholds(spotlightSource?.runtimeSourceId ?? null);

  const {
    leftLogs,
    rightLogs,
    middleLogs,
    isLoading: personsLoading,
    error: personsError,
    refresh: refreshPersons,
  } = useDetections({
    fallbackThresholds: thresholds,
    preferEffectiveThresholds: selectedSourceCount === 1,
  });

  const personnelOptions = useMemo(
    () =>
      personnelList.map((person) => ({
        value: person.id,
        label: `${person.fname || ""} ${person.lname || ""} (${person.national_code})`.trim(),
      })),
    [personnelList],
  );

  const handlePersonClick = (personName: string, logId?: number) => {
    const params = new URLSearchParams();
    if (logId) params.set("logId", logId.toString());
    router.push(`/person/${encodeURIComponent(personName)}${params.toString() ? `?${params.toString()}` : ""}`);
  };

  const handleSourceSelectionChange = (selectedIds: string[]) => {
    setSelectedSourceKeys(selectedIds);
    if (spotlightSourceKey && !selectedIds.includes(spotlightSourceKey)) {
      setSpotlightSourceKey(selectedIds[0] || null);
    }
  };

  const openKnownLogModal = (person: DetectionPerson) => {
    const currentPersonnelId = matchLogPersonToPersonnel(person, personnelList);
    setSelectedPersonnelId(currentPersonnelId);
    setPendingKnownLog(person);
  };

  const applyMove = async (person: DetectionPerson, target: ManualTarget, selectedPerson?: PersonnelOptionSource) => {
    if (target === "left" && !selectedPerson) {
      openKnownLogModal(person);
      return;
    }

    if (moveBusyId !== null) return;
    setMoveBusyId(person.id);
    try {
      const payload =
        target === "right"
          ? { person: "Unknown", confidence: 0 }
          : {
              personnel_id: selectedPerson!.id,
              person: selectedPerson!.national_code,
              confidence: 1,
            };
      const updated = await updateLogPerson(person.id, payload);

      const selectedFullName = target === "left" ? `${selectedPerson?.fname || ""} ${selectedPerson?.lname || ""}`.trim() : undefined;

      updateDetectionInStore(
        person.id,
        buildDetectionPatchFromLogResponse(updated, {
          fallback: person as Detection,
          classification: target === "left" ? "known" : "unknown",
          personnelId: target === "left" ? (selectedPerson?.id ?? null) : null,
          fullNameFallback: selectedFullName,
        }),
      );

      toastSuccess(target === "left" ? "لاگ به بخش افراد شناخته‌شده منتقل شد." : "لاگ به بخش افراد ناشناس منتقل شد.");
      setPendingKnownLog(null);
      setSelectedPersonnelId(0);
    } catch (error) {
      console.error("Dashboard log move failed:", error);
      toastError(error instanceof Error ? error.message : "انتقال لاگ انجام نشد.", "خطا در انتقال");
    } finally {
      setMoveBusyId(null);
      setDragState(null);
    }
  };

  const requestMove = (person: DetectionPerson, target: ManualTarget) => {
    setDragState(null);
    if (target === "left") {
      if (personnelList.length === 0) {
        toastInfo("لیست پرسنل هنوز آماده نیست. چند لحظه بعد دوباره تلاش کنید.");
        return;
      }
      openKnownLogModal(person);
      return;
    }
    void applyMove(person, target);
  };

  const handleCardDragStart = (event: React.DragEvent<HTMLDivElement>, person: DetectionPerson, category: LogCategory) => {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", String(person.id));
    setDragState({ person, category });
  };

  const handleCardDragEnd = () => setDragState(null);

  const handleDrop = (event: React.DragEvent<HTMLElement>, target: ManualTarget) => {
    event.preventDefault();
    if (!dragState || dragState.category === target || moveBusyId !== null) {
      setDragState(null);
      return;
    }
    requestMove(dragState.person, target);
  };

  const dashboardVariables = {
    "--known-width": isKnownPanelVisible ? "clamp(15.75rem, 20vw, 20.375rem)" : COLLAPSED_WIDTH,
    "--unknown-width": isUnknownPanelVisible ? "clamp(15.75rem, 20vw, 20.375rem)" : COLLAPSED_WIDTH,
  } as CSSProperties;

  return (
    <Layout title="🧠 هوش مصنوعی نیکان" subtitle="پایش زنده تشخیص‌های قطعی، احتمالی و ناشناس" showHeader showFooter>
      <div className={styles.dashboard} style={dashboardVariables}>
        <aside className={`${styles.sideRail} ${styles.knownRail}`} onDragOver={(event) => dragState && event.preventDefault()} onDrop={(event) => handleDrop(event, "left")}>
          {isKnownPanelVisible ? (
            <div className={`${styles.panelFrame} ${dragState && dragState.category !== "left" ? styles.dropReady : ""}`} data-drop-label="رها کنید تا به شناخته‌شده منتقل شود">
              <PersonPanel
                title="شناخته‌شده‌ها"
                subtitle={`${leftLogs.length} مورد · اطمینان ≥ ${formatConfidenceThreshold(thresholds.highLevel)}`}
                persons={leftLogs}
                isLoading={personsLoading && leftLogs.length === 0}
                error={personsError}
                onRefresh={refreshPersons}
                onPersonClick={handlePersonClick}
                emptyMessage="تشخیص قطعی جدیدی ثبت نشده است"
                maxVisibleCards={100}
                height="100%"
                scale={0.74}
                imageWidth={180}
                category="left"
                draggableCards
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
              <span className={styles.collapsedCount}>{leftLogs.length}</span>
            </div>
          )}
        </aside>

        <section className={styles.centerColumn}>
          <div className={styles.selectorBar}>
            <CameraSelector
              availableSources={sources.map((source) => ({
                id: source.key,
                name: source.name,
                type: source.type,
                location: describePlayableSource(source),
              }))}
              selectedSourceIds={selectedSourceKeys}
              onSelectionChange={handleSourceSelectionChange}
              isOpen={isSelectorOpen}
              onOpenChange={setIsSelectorOpen}
              maxSelection={MAX_SOURCES_LIMIT}
            />
            {sourceError && sources.length > 0 && (
              <div
                role="status"
                style={{
                  marginTop: "6px",
                  padding: "6px 10px",
                  border: "1px solid rgba(245, 158, 11, 0.35)",
                  borderRadius: "9px",
                  background: "rgba(245, 158, 11, 0.12)",
                  color: "#d97706",
                  fontSize: "var(--app-font-size-sm)",
                  lineHeight: 1.6,
                }}
              >
                بخشی از منابع همگام نشد: {sourceError}
              </div>
            )}
          </div>

          <div className={styles.videoStage}>
            {isLoadingSources || (isLoadingStorage && sources.length === 0) ? (
              <div className={styles.emptyVideo} role="status">
                <div className={styles.spinner} />
                <span>در حال بارگذاری منابع ویدیویی...</span>
              </div>
            ) : selectedSourceCount === 0 ? (
              <div className={styles.emptyVideo}>
                <span className={styles.emptyVideoIcon}>{sourceError ? "⚠️" : "🎥"}</span>
                <span>
                  {sourceError
                    ? sourceError
                    : sources.length > 0
                      ? "لطفاً حداقل یک منبع ویدیویی را انتخاب کنید"
                      : "دوربین یا ویدئوی ثابتی برای نمایش ثبت نشده است"}
                </span>
                {sourceError ? (
                  <button className={styles.primaryButton} onClick={() => void fetchSources()}>
                    تلاش مجدد برای منابع
                  </button>
                ) : sources.length > 0 ? (
                  <button className={styles.primaryButton} onClick={() => setSelectedSourceKeys([sources[0].key])}>
                    انتخاب منبع پیش‌فرض
                  </button>
                ) : null}
              </div>
            ) : hasMultipleSelectedSources && spotlightSource ? (
              <div className={`${styles.videoGrid} ${videoGridLayoutClass}`} aria-label={`${previewSourceCount} پیش‌نمایش پیرامون منبع منتخب`}>
                {hasLeftPreviewSources && (
                  <div className={`${styles.cameraRail} ${styles.leftCameraRail}`} aria-label="پیش‌نمایش منابع سمت چپ">
                    {leftPreviewSources.map((source) => (
                      <div className={styles.cameraTile} key={source.key}>
                        <VideoPlayer sourceId={source.runtimeSourceId} sourceKey={source.key} title={source.name} compact onClick={() => setSpotlightSourceKey(source.key)} />
                      </div>
                    ))}
                  </div>
                )}
                <div className={styles.spotlight}>
                  <VideoPlayer sourceId={spotlightSource.runtimeSourceId} sourceKey={spotlightSource.key} title={`${spotlightSource.name} - ${describePlayableSource(spotlightSource)}`} isSpotlight />
                </div>
                {hasRightPreviewSources && (
                  <div className={`${styles.cameraRail} ${styles.rightCameraRail}`} aria-label="پیش‌نمایش منابع سمت راست">
                    {rightPreviewSources.map((source) => (
                      <div className={styles.cameraTile} key={source.key}>
                        <VideoPlayer sourceId={source.runtimeSourceId} sourceKey={source.key} title={source.name} compact onClick={() => setSpotlightSourceKey(source.key)} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : spotlightSource ? (
              <div className={styles.singleCameraStage}>
                <VideoPlayer sourceId={spotlightSource.runtimeSourceId} sourceKey={spotlightSource.key} title={`${spotlightSource.name} - ${describePlayableSource(spotlightSource)}`} isSpotlight />
              </div>
            ) : null}

            <div className={styles.statusBar}>
              <span className={styles.statusItem}>🎥 {selectedSourceCount} منبع</span>
              <span className={styles.statusItem}>✓ {leftLogs.length} شناخته‌شده</span>
              <span className={styles.statusItem}>؟ {middleLogs.length} نامطمئن</span>
              <span className={styles.statusItem}>× {rightLogs.length} ناشناس</span>
            </div>
          </div>

          <div className={`${styles.unsureFrame} ${dragState ? styles.dropBlocked : ""}`} data-drop-label="بخش نامطمئن فقط به‌صورت خودکار تعیین می‌شود">
            <PersonPanel
              title="لاگ‌های نامطمئن"
              subtitle={`${formatConfidenceThreshold(thresholds.lowLevel)} < اطمینان < ${formatConfidenceThreshold(thresholds.highLevel)}`}
              persons={middleLogs}
              isLoading={personsLoading && middleLogs.length === 0}
              error={personsError}
              onRefresh={refreshPersons}
              onPersonClick={handlePersonClick}
              emptyMessage="تشخیص نامطمئنی در این بازه وجود ندارد"
              maxVisibleCards={100}
              height="auto"
              scale={0.85}
              imageWidth={116}
              orientation="horizontal"
              headerPlacement="inline"
              compactEmptyState
              showFooter={false}
              category="middle"
              draggableCards
              draggedPersonId={dragState?.person.id}
              onCardDragStart={handleCardDragStart}
              onCardDragEnd={handleCardDragEnd}
            />
          </div>
        </section>

        <aside className={`${styles.sideRail} ${styles.unknownRail}`} onDragOver={(event) => dragState && event.preventDefault()} onDrop={(event) => handleDrop(event, "right")}>
          {isUnknownPanelVisible ? (
            <div className={`${styles.panelFrame} ${dragState && dragState.category !== "right" ? styles.dropReady : ""}`} data-drop-label="رها کنید تا به ناشناس منتقل شود">
              <PersonPanel
                title="ناشناس‌ها"
                subtitle={`${rightLogs.length} مورد · اطمینان ≤ ${formatConfidenceThreshold(thresholds.lowLevel)}`}
                persons={rightLogs}
                isLoading={personsLoading && rightLogs.length === 0}
                error={personsError}
                onRefresh={refreshPersons}
                onPersonClick={handlePersonClick}
                emptyMessage="تشخیص ناشناس جدیدی ثبت نشده است"
                maxVisibleCards={100}
                height="100%"
                scale={0.74}
                imageWidth={126}
                category="right"
                draggableCards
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
              <span className={styles.collapsedCount}>{rightLogs.length}</span>
            </div>
          )}
        </aside>
      </div>

      {pendingKnownLog && (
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
              <ComboBox options={personnelOptions} value={selectedPersonnelId} onChange={setSelectedPersonnelId} placeholder="انتخاب پرسنل..." icon="👤" width="100%" />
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
                disabled={moveBusyId !== null}
              >
                {moveBusyId !== null ? "در حال ثبت…" : "تأیید انتقال"}
              </button>
            </footer>
          </section>
        </div>
      )}
    </Layout>
  );
}
