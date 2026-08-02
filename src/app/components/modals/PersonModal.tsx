/* eslint-disable react-hooks/set-state-in-effect, react-hooks/immutability, react-hooks/preserve-manual-memoization, @typescript-eslint/no-explicit-any */
// src/app/components/modals/PersonModal.tsx

"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { toastApiError, toastError } from "../../utils/alerts";
import { buildEditModalTitle } from "../../utils/editModalTitle";
import ComboBox from "../ui/ComboBox";
import PersianDatePicker from "../ui/PersianDatePicker";
import { URLs, buildUrl } from "../../config/urls";
import { authFetch } from "@/app/providers/AuthProvider";
import { parseSectionResponse, type SectionResponse } from "../../types/location";
import { parsePaginatedResponse } from "../../utils/locationApi";
import { readApiResponseError } from "../../utils/apiError";
import {
  hasPersonnelImageResult,
  normalizePersonnelImageResult,
  type PersonnelImageResultSummary,
} from "../../utils/personnelImageResults";
import PersonnelImageResultModal from "./PersonnelImageResultModal";
import {
  PERSONNEL_APPEND_IMAGE_FIELD,
  PERSONNEL_CREATE_IMAGE_FIELD,
} from "../../utils/personnelMultipart";
import styles from "./AppModal.module.css";
import personStyles from "./PersonModal.module.css";

type FaceApiModule = typeof import("face-api.js");
let faceApiModulePromise: Promise<FaceApiModule> | null = null;

const loadFaceApiModule = (): Promise<FaceApiModule> => {
  if (!faceApiModulePromise) {
    faceApiModulePromise = import("face-api.js");
  }
  return faceApiModulePromise;
};

const postMultipartForm = (url: string, formData: FormData) =>
  authFetch(url, {
    method: "POST",
    // Do not add Content-Type here. authFetch also removes any inherited
    // value so the browser can append the required multipart boundary.
    headers: { Accept: "application/json" },
    body: formData,
  });

type ImageSource = "upload" | "webcam";
type DetectionStatus = "idle" | "recording" | "processing" | "done";

interface ImageItem {
  id: string;
  source: ImageSource;
  data: string;
  name?: string;
  step?: string;
  needCropping?: boolean;
}

interface DetectionFrame {
  id: string;
  data: string;
  selected: boolean;
}

type ExtractedFramePayload = {
  frame_number?: number;
  frame_index?: number;
  image_base64?: string;
};

const parseExtractedFrames = (
  payload: unknown,
  logId: number,
): DetectionFrame[] => {
  const response = payload && typeof payload === "object"
    ? payload as { frames?: unknown }
    : null;
  const rawFrames = Array.isArray(response?.frames)
    ? response.frames
    : Array.isArray(payload)
      ? payload
      : [];

  return rawFrames.flatMap((rawFrame, index) => {
    if (typeof rawFrame === "string" && rawFrame.trim()) {
      return [{
        id: `frame-${logId}-${index}`,
        data: rawFrame.trim(),
        selected: false,
      }];
    }
    if (!rawFrame || typeof rawFrame !== "object") return [];
    const frame = rawFrame as ExtractedFramePayload;
    if (typeof frame.image_base64 !== "string" || !frame.image_base64.trim()) {
      return [];
    }
    const frameIndex = Number(frame.frame_index ?? frame.frame_number ?? index);
    return [{
      id: `frame-${logId}-${Number.isFinite(frameIndex) ? frameIndex : index}`,
      data: frame.image_base64.trim(),
      selected: false,
    }];
  });
};

const readExtractFramesError = async (response: Response): Promise<string> => {
  const payload = await response.json().catch(() => null) as { detail?: unknown } | null;
  if (typeof payload?.detail === "string" && payload.detail.trim()) {
    return payload.detail.trim();
  }
  return `خطا در استخراج تصاویر (${response.status})`;
};

interface PersonModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (formData: FormData) => void | Promise<unknown>;
  mode: "create" | "edit";
  initialData?: {
    id?: number;
    fname: string;
    lname: string;
    national_code: string;
    employee_type: string;
    department_id?: number | null; // <-- Add this
    department_name?: string | null;
    created_at: string;
    shift_id?: number | null;
    shift_name?: string | null;
    shift_start_date?: string | null;
    shift_end_date?: string | null;
    degree?: string | null;
  } | null;

  isLogMode?: boolean;
  selectedLogId?: number | null;
  isAddImagesOnly?: boolean;
  existingPersonId?: number | null;
  existingPersonName?: string;
}

type ShiftOption = {
  id: number;
  shift_name: string;
};

type ShiftAssignmentResponse = {
  id: number;
  personnel_id: number;
  shift_id: number;
  start_date: string;
  end_date: string;
};

const normalizeJalaliForApi = (value: string): string =>
  value.trim().replace(/\//g, "-");

type DepartmentOption = Pick<SectionResponse, "id" | "name">;

const normalizeRelationName = (value?: string | null) =>
  value?.trim().replace(/\s+/g, " ") ?? "";

interface DirectionFrame {
  direction: string;
  frames: string[];
  selectedBest: string | null;
}

// Employee type options
const EMPLOYEE_TYPES = [
  { value: "employee", label: "کارمند", icon: "👨‍💼", color: "var(--accent)" },
  { value: "contractor", label: "پیمانکار", icon: "🔧", color: "#f59e0b" },
  { value: "customer", label: "مشتری", icon: "🤝", color: "#10b981" },
  { value: "guest", label: "مهمان", icon: "👥", color: "var(--accent-2)" },
  { value: "unknown", label: "ناشناس", icon: "❓", color: "#6b7280" },
];

const cx = (...classes: Array<string | false | null | undefined>) =>
  classes.filter(Boolean).join(" ");

const PersonModal: React.FC<PersonModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  mode,
  initialData,
  isLogMode = false,
  selectedLogId = null,
  isAddImagesOnly = false,
  existingPersonId = null,
  existingPersonName = "",
}) => {
  // ============ NORMAL MODE STATE ============
  const [webcamStream, setWebcamStream] = useState<MediaStream | null>(null);
  const [fname, setFname] = useState("");
  const [lname, setLname] = useState("");
  const [employeeType, setEmployeeType] = useState<string>("employee");
  const [nationalCode, setNationalCode] = useState("");
  const [degree, setDegree] = useState("");
  const [selectedImages, setSelectedImages] = useState<ImageItem[]>([]);
  const [imageSource, setImageSource] = useState<ImageSource>("upload");
  const [isWebcamActive, setIsWebcamActive] = useState(false);
  const [detectionStatus, setDetectionStatus] =
    useState<DetectionStatus>("idle");
  const [recordingTime, setRecordingTime] = useState(0);
  const [extractedFrames, setExtractedFrames] = useState<DirectionFrame[]>([]);
  const [isModelsLoaded, setIsModelsLoaded] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState("");

  // For normal mode tabs
  const [activeTab, setActiveTab] = useState<"new" | "existing">("new");
  const [selectedPerson, setSelectedPerson] = useState<number | null>(null);
  const [persons, setPersons] = useState<{ value: number; label: string }[]>(
    [],
  );
  const [isLoadingPersons, setIsLoadingPersons] = useState(false);

  // ============ LOG MODE STATE ============
  type WizardStep = "select-images" | "choose-action" | "person-form";
  const [currentStep, setCurrentStep] = useState<WizardStep>("select-images");
  const [selectedAction, setSelectedAction] = useState<"new" | "existing">(
    "new",
  );
  const [detectionFrames, setDetectionFrames] = useState<DetectionFrame[]>([]);
  const [isLoadingFrames, setIsLoadingFrames] = useState(false);
  const [framesError, setFramesError] = useState<string | null>(null);
  const [isLoadingPersonsWizard, setIsLoadingPersonsWizard] = useState(false);
  const [logModeFname, setLogModeFname] = useState("");
  const [logModeLname, setLogModeLname] = useState("");
  const [logModeEmployeeType, setLogModeEmployeeType] =
    useState<string>("employee");
  const [logModeNationalCode, setLogModeNationalCode] = useState("");
  const [logModeSelectedPerson, setLogModeSelectedPerson] = useState<
    number | null
  >(null);
  const [logModePersons, setLogModePersons] = useState<
    { value: number; label: string }[]
  >([]);

  // For AddImagesOnly mode (using frames from log)
  const [addImagesOnlyFrames, setAddImagesOnlyFrames] = useState<
    DetectionFrame[]
  >([]);
  const [isLoadingAddImagesFrames, setIsLoadingAddImagesFrames] =
    useState(false);
  const [addImagesFramesError, setAddImagesFramesError] = useState<
    string | null
  >(null);
  const [isAddImagesOnlySubmitting, setIsAddImagesOnlySubmitting] =
    useState(false);
  const [shifts, setShifts] = useState<ShiftOption[]>([]);
  const [isLoadingShifts, setIsLoadingShifts] = useState(false);
  const [shiftId, setShiftId] = useState<number | null>(null);
  const [shiftStartDate, setShiftStartDate] = useState("");
  const [shiftEndDate, setShiftEndDate] = useState("");
  const [loadedShiftAssignment, setLoadedShiftAssignment] = useState<ShiftAssignmentResponse | null>(null);
  const [isLoadingShiftAssignment, setIsLoadingShiftAssignment] = useState(false);
  const loadedShiftAssignmentKeyRef = useRef<string | null>(null);
  const userChangedShiftRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [departmentId, setDepartmentId] = useState<number | null>(null);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [isLoadingDepartments, setIsLoadingDepartments] = useState(false);

  // For Wizard Mode (Log Mode)
  const [logModeDepartmentId, setLogModeDepartmentId] = useState<number | null>(
    null,
  );
  const [webcamFeedback, setWebcamFeedback] = useState({
    hasFace: false,
    inGuide: false,
    poseOk: false,
    qualityOk: false,
    qualityMsg: "",
  });
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [imageResult, setImageResult] = useState<PersonnelImageResultSummary | null>(null);
  const [imageResultContext, setImageResultContext] = useState<
    "normal" | "wizard" | "add-images-only" | null
  >(null);

  const notifyError = (message: string) => {
    setError(message);
    toastError(message, "خطای اعتبارسنجی");
  };

  const presentImageResult = (
    payload: unknown,
    expectedTotal: number,
    fileNames: string[],
    context: "normal" | "wizard" | "add-images-only",
  ) => {
    const summary = normalizePersonnelImageResult(payload, {
      expectedTotal,
      fileNames,
    });
    if (!summary) return false;
    setImageResult(summary);
    setImageResultContext(context);
    return true;
  };

  const closeImageResult = () => {
    if (imageResultContext === "normal") resetNormalForm();
    if (imageResultContext === "wizard") resetWizard();
    if (imageResultContext === "add-images-only") {
      setAddImagesOnlyFrames([]);
    }
    setImageResult(null);
    setImageResultContext(null);
    onClose();
  };

  // Helper function to convert base64 to image URL
  const base64ToImageUrl = (base64String: string): string => {
    if (!base64String) return "";
    if (base64String.startsWith("data:image")) return base64String;
    if (base64String && !base64String.startsWith("{")) {
      return `data:image/jpeg;base64,${base64String}`;
    }
    try {
      const parsed = JSON.parse(base64String);
      if (parsed.image_base64) {
        return `data:image/jpeg;base64,${parsed.image_base64}`;
      }
    } catch (e) {}
    return "";
  };

  // ============ FACE API LOADING ============
  const loadFaceApiModels = async () => {
    setLoadingProgress("در حال بارگذاری مدل‌های تشخیص چهره...");
    try {
      const modelsPath = "/weights";
      const faceapi = await loadFaceApiModule();

      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(modelsPath),
        faceapi.nets.faceLandmark68Net.loadFromUri(modelsPath),
        faceapi.nets.faceRecognitionNet.loadFromUri(modelsPath),
      ]);

      setIsModelsLoaded(true);
      setLoadingProgress("");
      console.log("Face API models loaded successfully");
    } catch (error) {
      console.error("Error loading Face API models:", error);
      setLoadingProgress("خطا در بارگذاری مدل‌ها");
    }
  };

  // ============ EXTRACT FRAMES FROM VIDEO ============
  const extractFramesFromVideo = async (
    videoBlob: Blob,
  ): Promise<DirectionFrame[]> => {
    console.log("Starting frame extraction, blob size:", videoBlob.size);

    return new Promise((resolve, reject) => {
      const video = document.createElement("video");
      const videoUrl = URL.createObjectURL(videoBlob);
      video.src = videoUrl;
      video.muted = true;
      video.preload = "auto";

      const timeout = setTimeout(() => {
        console.error("Video loading timeout");
        URL.revokeObjectURL(videoUrl);
        reject(new Error("Video loading timeout"));
      }, 10000);

      video.onloadedmetadata = () => {
        clearTimeout(timeout);

        let duration = video.duration;
        if (!isFinite(duration) || duration === Infinity) {
          console.log(
            "Duration is Infinity, using estimated duration (12 seconds)",
          );
          duration = 12;
        }

        processFrames(duration, video);
      };

      const processFrames = async (
        duration: number,
        videoElement: HTMLVideoElement,
      ) => {
        console.log(
          "Video duration:",
          duration,
          "dimensions:",
          videoElement.videoWidth,
          "x",
          videoElement.videoHeight,
        );

        if (duration === 0 || !isFinite(duration)) {
          console.error("Invalid duration:", duration);
          URL.revokeObjectURL(videoUrl);
          reject(new Error("Invalid video duration"));
          return;
        }

        const framesByDirection: DirectionFrame[] = [
          { direction: "front", frames: [], selectedBest: null },
          { direction: "left", frames: [], selectedBest: null },
          { direction: "right", frames: [], selectedBest: null },
          { direction: "up", frames: [], selectedBest: null },
          { direction: "down", frames: [], selectedBest: null },
        ];

        const totalFrames = 40;
        const frameInterval = duration / totalFrames;

        const tempCanvas = document.createElement("canvas");
        tempCanvas.width = videoElement.videoWidth || 640;
        tempCanvas.height = videoElement.videoHeight || 480;
        const ctx = tempCanvas.getContext("2d");

        if (!ctx) {
          URL.revokeObjectURL(videoUrl);
          reject(new Error("Cannot create canvas context"));
          return;
        }

        await new Promise((r) => setTimeout(r, 500));

        try {
          await videoElement.play();
        } catch (err) {
          console.error("Error playing video:", err);
        }

        await new Promise((r) => setTimeout(r, 500));

        for (let i = 0; i < totalFrames; i++) {
          const time = i * frameInterval;
          if (time >= duration) break;

          videoElement.currentTime = time;

          await new Promise<void>((resolveFrame) => {
            const seekHandler = () => {
              videoElement.removeEventListener("seeked", seekHandler);

              try {
                ctx.drawImage(
                  videoElement,
                  0,
                  0,
                  tempCanvas.width,
                  tempCanvas.height,
                );
                const frameDataUrl = tempCanvas.toDataURL("image/jpeg", 0.8);

                let direction = "front";
                const dirIndex = i % 5;
                switch (dirIndex) {
                  case 0:
                    direction = "front";
                    break;
                  case 1:
                    direction = "left";
                    break;
                  case 2:
                    direction = "right";
                    break;
                  case 3:
                    direction = "up";
                    break;
                  case 4:
                    direction = "down";
                    break;
                }

                const directionFrame = framesByDirection.find(
                  (df) => df.direction === direction,
                );
                if (directionFrame && directionFrame.frames.length < 8) {
                  directionFrame.frames.push(frameDataUrl);
                }
              } catch (error) {
                console.error("Error processing frame:", error);
              }

              resolveFrame();
            };

            videoElement.addEventListener("seeked", seekHandler);

            setTimeout(() => {
              videoElement.removeEventListener("seeked", seekHandler);
              resolveFrame();
            }, 1000);
          });
        }

        videoElement.pause();
        URL.revokeObjectURL(videoUrl);

        console.log(
          "Extracted frames:",
          framesByDirection.map((f) => ({
            direction: f.direction,
            count: f.frames.length,
          })),
        );

        resolve(framesByDirection);
      };

      video.onerror = (err) => {
        console.error("Video error:", err);
        clearTimeout(timeout);
        URL.revokeObjectURL(videoUrl);
        reject(new Error("Error loading video"));
      };

      video.load();
    });
  };

  // ============ START VIDEO RECORDING ============
  const startRecording = useCallback(async () => {
    if (!videoRef.current || !webcamStream) {
      console.error("No video element or stream");
      return;
    }

    recordedChunksRef.current = [];

    const mediaRecorder = new MediaRecorder(webcamStream, {
      mimeType: "video/webm",
    });
    mediaRecorderRef.current = mediaRecorder;

    mediaRecorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        recordedChunksRef.current.push(event.data);
      }
    };

    mediaRecorder.onstop = async () => {
      console.log(
        "Recording stopped, total chunks:",
        recordedChunksRef.current.length,
      );

      if (recordedChunksRef.current.length === 0) {
        setWebcamFeedback((prev) => ({
          ...prev,
          qualityMsg: "خطا: ویدئویی ضبط نشد",
          qualityOk: false,
        }));
        setDetectionStatus("idle");
        return;
      }

      setDetectionStatus("processing");
      setWebcamFeedback((prev) => ({
        ...prev,
        qualityMsg: "در حال پردازش ویدئو و استخراج فریم‌ها...",
        qualityOk: false,
      }));

      try {
        const videoBlob = new Blob(recordedChunksRef.current, {
          type: "video/webm",
        });
        console.log("Video blob created, size:", videoBlob.size, "bytes");

        if (videoBlob.size < 50000) {
          throw new Error("ویدئو خیلی کوتاه است (کمتر از 50KB)");
        }

        const framesByDirection = await extractFramesFromVideo(videoBlob);
        setExtractedFrames(framesByDirection);

        const allCroppedImages: ImageItem[] = [];

        for (const dirFrame of framesByDirection) {
          for (let i = 0; i < dirFrame.frames.length; i++) {
            const frame = dirFrame.frames[i];

            const finalImage = frame;

            allCroppedImages.push({
              id: `${dirFrame.direction}-${i}-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
              source: "webcam",
              data: finalImage,
              name: `${dirFrame.direction}_${i + 1}.jpg`,
              step: dirFrame.direction,
              needCropping: true,
            });
          }
        }

        console.log("Total cropped images created:", allCroppedImages.length);

        if (allCroppedImages.length === 0) {
          throw new Error("هیچ فریمی از ویدئو استخراج نشد");
        }

        setSelectedImages(allCroppedImages);
        setDetectionStatus("done");

        setWebcamFeedback({
          hasFace: true,
          inGuide: true,
          poseOk: true,
          qualityOk: true,
          qualityMsg: `✅ ${allCroppedImages.length} تصویر با موفقیت استخراج و برش خورد`,
        });
      } catch (error) {
        console.error("Error processing video:", error);
        setWebcamFeedback({
          hasFace: false,
          inGuide: false,
          poseOk: false,
          qualityOk: false,
          qualityMsg:
            error instanceof Error ? error.message : "خطا در پردازش ویدئو",
        });
        setDetectionStatus("idle");
      }
    };

    mediaRecorder.start(100);
    setDetectionStatus("recording");
    setRecordingTime(0);

    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
    }

    recordingTimerRef.current = setInterval(() => {
      setRecordingTime((prev) => {
        const newTime = prev + 1;
        if (newTime >= 10) {
          stopRecording();
          return 10;
        }
        return newTime;
      });
    }, 1000);
  }, [webcamStream, isModelsLoaded]);

  const stopRecording = useCallback(() => {
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }

    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state === "recording"
    ) {
      mediaRecorderRef.current.stop();
    }
  }, []);

  // ============ WEBCAM FUNCTIONS ============
  const startWebcam = useCallback(async () => {
    if (isWebcamActive) return;

    if (!isModelsLoaded) {
      await loadFaceApiModels();
    }

    try {
      setError("");
      setIsWebcamActive(true);
      setDetectionStatus("idle");
      setExtractedFrames([]);
      setSelectedImages([]);

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640, max: 640 },
          height: { ideal: 480, max: 480 },
          facingMode: "user",
        },
        audio: false,
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setWebcamStream(stream);
      setWebcamFeedback({
        hasFace: false,
        inGuide: false,
        poseOk: false,
        qualityOk: false,
        qualityMsg: "آماده ضبط",
      });
    } catch (err) {
      console.error("Error accessing webcam:", err);
      notifyError("دسترسی به دوربین امکان‌پذیر نیست");
      setIsWebcamActive(false);
    }
  }, [isWebcamActive, isModelsLoaded]);

  const stopWebcam = useCallback(() => {
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }

    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state === "recording"
    ) {
      mediaRecorderRef.current.stop();
    }

    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }

    setIsWebcamActive(false);
    setDetectionStatus("idle");
    setRecordingTime(0);
    setWebcamFeedback({
      hasFace: false,
      inGuide: false,
      poseOk: false,
      qualityOk: false,
      qualityMsg: "",
    });
  }, []);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;

    const processImage = async (file: File) => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        if (e.target?.result) {
          const imageData = e.target.result as string;
          const newImage: ImageItem = {
            id: `upload-${Date.now()}-${file.name}`,
            source: "upload",
            data: imageData,
            name: file.name,
            needCropping: true,
          };
          setSelectedImages((prev) => [...prev, newImage]);
        }
      };
      reader.readAsDataURL(file);
    };

    Array.from(files).forEach(processImage);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeImage = (id: string) => {
    setSelectedImages((prev) => prev.filter((img) => img.id !== id));
  };

  const toggleFrameSelection = (frameId: string) => {
    if (isAddImagesOnly) {
      setAddImagesOnlyFrames((prev) =>
        prev.map((frame) =>
          frame.id === frameId
            ? { ...frame, selected: !frame.selected }
            : frame,
        ),
      );
    } else {
      setDetectionFrames((prev) =>
        prev.map((frame) =>
          frame.id === frameId
            ? { ...frame, selected: !frame.selected }
            : frame,
        ),
      );
    }
  };

  const selectAllFrames = () => {
    if (isAddImagesOnly) {
      setAddImagesOnlyFrames((prev) =>
        prev.map((frame) => ({ ...frame, selected: true })),
      );
    } else {
      setDetectionFrames((prev) =>
        prev.map((frame) => ({ ...frame, selected: true })),
      );
    }
  };

  const deselectAllFrames = () => {
    if (isAddImagesOnly) {
      setAddImagesOnlyFrames((prev) =>
        prev.map((frame) => ({ ...frame, selected: false })),
      );
    } else {
      setDetectionFrames((prev) =>
        prev.map((frame) => ({ ...frame, selected: false })),
      );
    }
  };

  const getSelectedFrames = () => {
    if (isAddImagesOnly) {
      return addImagesOnlyFrames.filter((frame) => frame.selected);
    }
    return detectionFrames.filter((frame) => frame.selected);
  };

  // ============ LOAD FRAMES FOR ADD IMAGES ONLY MODE ============
  const loadFramesForAddImagesOnly = async () => {
    if (!selectedLogId) return;

    setIsLoadingAddImagesFrames(true);
    setAddImagesFramesError(null);
    try {
      const url = buildUrl(URLs.fastapi.extractFrames(selectedLogId), {
        frame_interval: 1,
        max_frames: 50,
      });
      const response = await authFetch(url, { cache: "no-store" });
      if (!response.ok) throw new Error(await readExtractFramesError(response));
      const frames = parseExtractedFrames(await response.json(), selectedLogId);
      if (frames.length === 0) {
        throw new Error("فریمی از ویدیوی این لاگ استخراج نشد");
      }
      setAddImagesOnlyFrames(frames);
    } catch (err) {
      console.error("Error loading frames:", err);
      setAddImagesFramesError(
        err instanceof Error ? err.message : "خطا در بارگذاری تصاویر. لطفاً دوباره تلاش کنید.",
      );
    } finally {
      setIsLoadingAddImagesFrames(false);
    }
  };

  // ============ ADD IMAGES ONLY SUBMIT ============
  const handleAddImagesOnlySubmit = async () => {
    if (isAddImagesOnlySubmitting) return;

    const selectedFrames = getSelectedFrames();
    const fileNames = selectedFrames.map((_, index) => `frame_${index}.jpg`);

    if (selectedFrames.length === 0) {
      notifyError("لطفاً حداقل یک تصویر را انتخاب کنید");
      return;
    }

    if (!existingPersonId) {
      notifyError("شناسه پرسنل یافت نشد");
      return;
    }

    setIsAddImagesOnlySubmitting(true);
    setError("");

    try {
      const formData = new FormData();

      for (let i = 0; i < selectedFrames.length; i++) {
        const frame = selectedFrames[i];
        let base64String = frame.data;

        if (base64String.startsWith("{")) {
          try {
            const parsed = JSON.parse(base64String);
            if (parsed.image_base64) base64String = parsed.image_base64;
          } catch (e) {}
        }

        if (base64String.includes(",")) {
          base64String = base64String.split(",")[1];
        }

        base64String = base64String.trim();
        const byteCharacters = atob(base64String);
        const byteNumbers = new Array(byteCharacters.length);
        for (let j = 0; j < byteCharacters.length; j++) {
          byteNumbers[j] = byteCharacters.charCodeAt(j);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: "image/jpeg" });

        formData.append(PERSONNEL_APPEND_IMAGE_FIELD, blob, fileNames[i]);
      }

      const url = `${URLs.fastapi.personnel}/${existingPersonId}/images`;
      const response = await postMultipartForm(url, formData);

      if (!response.ok) {
        throw await readApiResponseError(response, "خطا در افزودن تصاویر");
      }

      const result = await response.json();
      const resultFormData = new FormData();
      resultFormData.append("result", JSON.stringify(result));
      resultFormData.append("isAddImagesOnly", "true");
      resultFormData.append("personnelId", existingPersonId.toString());

      await onSubmit(resultFormData);
      presentImageResult(
        result,
        selectedFrames.length,
        fileNames,
        "add-images-only",
      );
    } catch (err) {
      console.error("Error adding images:", err);
      if (hasPersonnelImageResult(err)) {
        presentImageResult(
          err,
          selectedFrames.length,
          fileNames,
          "add-images-only",
        );
      } else {
        toastApiError(err, "خطا در افزودن تصاویر چهره");
      }
      setError("");
    } finally {
      setIsAddImagesOnlySubmitting(false);
    }
  };

  // ============ FORM SUBMISSIONS ============
  const validateShiftAssignment = () => {
    if (isLoadingShiftAssignment) {
      notifyError("اطلاعات تخصیص شیفت هنوز در حال بارگذاری است");
      return false;
    }
    if (shiftId === null) {
      if (shiftStartDate || shiftEndDate) {
        notifyError("برای تاریخ‌های تخصیص، ابتدا شیفت کاری را انتخاب کنید");
        return false;
      }
      return true;
    }

    if (!shiftStartDate || !shiftEndDate) {
      notifyError("تاریخ شروع و پایان تخصیص شیفت الزامی است");
      return false;
    }

    const start = normalizeJalaliForApi(shiftStartDate);
    const end = normalizeJalaliForApi(shiftEndDate);
    if (end < start) {
      notifyError("تاریخ پایان شیفت نمی‌تواند قبل از تاریخ شروع باشد");
      return false;
    }
    return true;
  };

  const validateNormalForm = () => {
    setError("");

    if (mode === "edit") {
      if (!fname.trim()) {
        notifyError("نام الزامی است");
        return false;
      }
      if (!lname.trim()) {
        notifyError("نام خانوادگی الزامی است");
        return false;
      }
      if (!nationalCode.trim()) {
        notifyError("کد ملی الزامی است");
        return false;
      }
      if (nationalCode.length !== 10 || !/^\d+$/.test(nationalCode)) {
        notifyError("کد ملی باید ۱۰ رقم باشد");
        return false;
      }
      return validateShiftAssignment();
    }

    if (activeTab === "existing") {
      if (!selectedPerson) {
        notifyError("لطفاً یک پرسنل را انتخاب کنید");
        return false;
      }
      if (selectedImages.length === 0) {
        notifyError("لطفاً حداقل یک تصویر را انتخاب کنید");
        return false;
      }
      return true;
    }

    if (!fname.trim()) {
      notifyError("نام الزامی است");
      return false;
    }
    if (!lname.trim()) {
      notifyError("نام خانوادگی الزامی است");
      return false;
    }
    if (!nationalCode.trim()) {
      notifyError("کد ملی الزامی است");
      return false;
    }
    if (nationalCode.length !== 10 || !/^\d+$/.test(nationalCode)) {
      notifyError("کد ملی باید ۱۰ رقم باشد");
      return false;
    }
    if (selectedImages.length === 0) {
      notifyError("لطفاً حداقل یک تصویر را انتخاب کنید");
      return false;
    }
    return validateShiftAssignment();
  };

  const validateWizardForm = () => {
    if (selectedAction === "new") {
      if (!logModeFname.trim()) {
        notifyError("نام الزامی است");
        return false;
      }
      if (!logModeLname.trim()) {
        notifyError("نام خانوادگی الزامی است");
        return false;
      }
      if (!logModeNationalCode.trim()) {
        notifyError("کد ملی الزامی است");
        return false;
      }
      if (
        logModeNationalCode.length !== 10 ||
        !/^\d+$/.test(logModeNationalCode)
      ) {
        notifyError("کد ملی باید ۱۰ رقم باشد");
        return false;
      }
    } else {
      if (!logModeSelectedPerson) {
        notifyError("لطفاً یک پرسنل را انتخاب کنید");
        return false;
      }
    }
    return true;
  };

  const handleNormalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!validateNormalForm()) return;

    setIsSubmitting(true);
    const selectedFileNames = selectedImages.map(
      (image, index) => image.name || `image_${index}.jpg`,
    );

    try {
      if (mode === "edit" && initialData?.id) {
        const formData = new FormData();
        formData.append("fname", fname);
        formData.append("lname", lname);
        formData.append("national_code", nationalCode);
        formData.append("employee_type", employeeType);
        if (degree.trim()) formData.append("degree", degree.trim());

        // Always include relation fields in edit mode so selecting
        // "انتخاب نشده" explicitly clears the existing foreign key.
        formData.append(
          "department_id",
          departmentId !== null ? departmentId.toString() : "",
        );
        formData.append("shift_id", shiftId !== null ? shiftId.toString() : "");
        if (shiftId !== null) {
          formData.append("shift_start_date", normalizeJalaliForApi(shiftStartDate));
          formData.append("shift_end_date", normalizeJalaliForApi(shiftEndDate));
        }
        if (loadedShiftAssignment) {
          formData.append("_original_shift_assignment_id", String(loadedShiftAssignment.id));
          formData.append("_original_shift_id", String(loadedShiftAssignment.shift_id));
          formData.append("_original_shift_start_date", loadedShiftAssignment.start_date);
          formData.append("_original_shift_end_date", loadedShiftAssignment.end_date);
        }

        // ❌ Remove this line if it exists (using 'department' string)
        // if (department) formData.append("department", department);

        await onSubmit(formData);
        resetNormalForm();
        onClose();
      } else if (mode === "create" && activeTab === "new") {
        const formData = new FormData();
        formData.append("fname", fname);
        formData.append("lname", lname);
        formData.append("national_code", nationalCode);
        formData.append("employee_type", employeeType);
        if (degree.trim()) formData.append("degree", degree.trim());
        if (departmentId !== null)
          formData.append("department_id", departmentId.toString());
        if (shiftId !== null) {
          formData.append("shift_id", shiftId.toString());
          formData.append("shift_start_date", normalizeJalaliForApi(shiftStartDate));
          formData.append("shift_end_date", normalizeJalaliForApi(shiftEndDate));
        }

        const needCropping = selectedImages.some(
          (img) => img.needCropping !== false,
        );
        formData.append("enable_cropping", needCropping ? "true" : "false");

        for (let i = 0; i < selectedImages.length; i++) {
          const image = selectedImages[i];
          let base64String = image.data;
          if (base64String.includes(","))
            base64String = base64String.split(",")[1];
          const byteCharacters = atob(base64String);
          const byteNumbers = new Array(byteCharacters.length);
          for (let j = 0; j < byteCharacters.length; j++)
            byteNumbers[j] = byteCharacters.charCodeAt(j);
          const byteArray = new Uint8Array(byteNumbers);
          const blob = new Blob([byteArray], { type: "image/jpeg" });
          formData.append(PERSONNEL_CREATE_IMAGE_FIELD, blob, `image_${i}.jpg`);
        }

        const result = await onSubmit(formData);
        if (
          !presentImageResult(
            result,
            selectedImages.length,
            selectedFileNames,
            "normal",
          )
        ) {
          resetNormalForm();
          onClose();
        }
      } else if (mode === "create" && activeTab === "existing") {
        if (!selectedPerson) throw new Error("شناسه پرسنل انتخاب نشده است");

        const formData = new FormData();

        for (let i = 0; i < selectedImages.length; i++) {
          const image = selectedImages[i];
          let base64String = image.data;
          if (base64String.includes(",")) {
            base64String = base64String.split(",")[1];
          }
          const byteCharacters = atob(base64String);
          const byteNumbers = new Array(byteCharacters.length);
          for (let j = 0; j < byteCharacters.length; j++) {
            byteNumbers[j] = byteCharacters.charCodeAt(j);
          }
          const byteArray = new Uint8Array(byteNumbers);
          const blob = new Blob([byteArray], { type: "image/jpeg" });
          formData.append(PERSONNEL_APPEND_IMAGE_FIELD, blob, `image_${i}.jpg`);
        }
        const needCropping = selectedImages.some(
          (img) => img.needCropping !== false,
        );
        formData.append("enable_cropping", needCropping ? "true" : "false");
        const url = `${URLs.fastapi.personnel}/${selectedPerson}/images`;

        const response = await postMultipartForm(url, formData);

        if (!response.ok) {
          throw await readApiResponseError(response, "خطا در افزودن تصاویر");
        }

        const result = await response.json();

        if (onSubmit) {
          const successFormData = new FormData();
          successFormData.append("result", JSON.stringify(result));
          successFormData.append("isAddImagesOnly", "true");
          successFormData.append("personnelId", selectedPerson.toString());
          await onSubmit(successFormData);
        }

        presentImageResult(
          result,
          selectedImages.length,
          selectedFileNames,
          "normal",
        );
      }
    } catch (err) {
      console.error(err);
      if (mode === "create" && hasPersonnelImageResult(err)) {
        presentImageResult(
          err,
          selectedImages.length,
          selectedFileNames,
          "normal",
        );
      } else {
        toastApiError(err, "خطا در ثبت اطلاعات پرسنل");
      }
      setError("");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleWizardSubmit = async () => {
    if (!validateWizardForm()) return;
    const selectedFrames = getSelectedFrames();
    const fileNames = selectedFrames.map((_, index) => `frame_${index}.jpg`);
    setIsSubmitting(true);
    try {
      const formData = new FormData();

      for (let i = 0; i < selectedFrames.length; i++) {
        const frame = selectedFrames[i];
        let base64String = frame.data;

        if (base64String.startsWith("{")) {
          try {
            const parsed = JSON.parse(base64String);
            if (parsed.image_base64) base64String = parsed.image_base64;
          } catch (e) {}
        }

        if (base64String.includes(",")) {
          base64String = base64String.split(",")[1];
        }

        base64String = base64String.trim();
        const byteCharacters = atob(base64String);
        const byteNumbers = new Array(byteCharacters.length);
        for (let j = 0; j < byteCharacters.length; j++) {
          byteNumbers[j] = byteCharacters.charCodeAt(j);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: "image/jpeg" });

        formData.append(
          selectedAction === "new"
            ? PERSONNEL_CREATE_IMAGE_FIELD
            : PERSONNEL_APPEND_IMAGE_FIELD,
          blob,
          `frame_${i}.jpg`,
        );
      }

      let url = "";
      if (selectedAction === "new") {
        url = `${URLs.fastapi.personnel}/with-images`;
        formData.append("fname", logModeFname);
        formData.append("lname", logModeLname);
        formData.append("national_code", logModeNationalCode);
        formData.append("employee_type", logModeEmployeeType);
        if (logModeDepartmentId)
          formData.append("department_id", logModeDepartmentId.toString());
        formData.append("enable_cropping", "false");
      } else {
        if (!logModeSelectedPerson)
          throw new Error("شناسه پرسنل انتخاب نشده است");
        url = `${URLs.fastapi.personnel}/${logModeSelectedPerson}/images`;
        formData.append("enable_cropping", "false");
      }

      const response = await postMultipartForm(url, formData);

      if (!response.ok) {
        throw await readApiResponseError(response, "خطا در ثبت اطلاعات");
      }

      const result = await response.json();
      const resultFormData = new FormData();
      resultFormData.append("result", JSON.stringify(result));

      if (selectedAction === "existing" && logModeSelectedPerson) {
        resultFormData.append("isAddImagesOnly", "true");
        resultFormData.append("personnelId", logModeSelectedPerson.toString());
      }

      await onSubmit(resultFormData);
      presentImageResult(
        result,
        selectedFrames.length,
        fileNames,
        "wizard",
      );
    } catch (err: unknown) {
      console.error(err);
      if (hasPersonnelImageResult(err)) {
        presentImageResult(
          err,
          selectedFrames.length,
          fileNames,
          "wizard",
        );
      } else {
        toastApiError(err, "خطا در ثبت تصاویر پرسنل");
      }
      setError("");
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetNormalForm = () => {
    setFname("");
    setLname("");
    setEmployeeType("employee");
    setNationalCode("");
    setDegree("");
    setSelectedImages([]);
    setError("");
    setImageSource("upload");
    setIsWebcamActive(false);
    setActiveTab("new");
    setSelectedPerson(null);
    setDetectionStatus("idle");
    setRecordingTime(0);
    setExtractedFrames([]);
    setShiftId(null);
    setShiftStartDate("");
    setShiftEndDate("");
    setLoadedShiftAssignment(null);
    setIsLoadingShiftAssignment(false);
    loadedShiftAssignmentKeyRef.current = null;
    userChangedShiftRef.current = false;
    setDepartmentId(null);
  };

  const resetWizard = () => {
    setCurrentStep("select-images");
    setSelectedAction("new");
    setDetectionFrames([]);
    setFramesError(null);
    setLogModeSelectedPerson(null);
    setLogModeFname("");
    setLogModeLname("");
    setLogModeNationalCode("");
    setLogModeEmployeeType("employee");
    setLogModeDepartmentId(null);
  };

  const fetchPersons = async () => {
    setIsLoadingPersons(true);
    try {
      const res = await authFetch(`${URLs.fastapi.personnel}/`);
      if (!res.ok) throw new Error(`خطا در دریافت لیست پرسنل: ${res.status}`);
      const data: {
        fname: string;
        lname: string;
        national_code: string;
        id: number;
      }[] = await res.json();
      const mapped = data.map((p) => ({
        value: p.id,
        label: `${p.fname} ${p.lname} - ${p.national_code}`,
      }));
      setPersons(mapped);
    } catch (err) {
      console.error("Error fetching personnel list", err);
    } finally {
      setIsLoadingPersons(false);
    }
  };

  const fetchPersonsForWizard = async () => {
    setIsLoadingPersonsWizard(true);
    try {
      const res = await authFetch(`${URLs.fastapi.personnel}/`);
      if (!res.ok) throw new Error(`خطا در دریافت لیست پرسنل: ${res.status}`);
      const data: {
        fname: string;
        lname: string;
        national_code: string;
        id: number;
      }[] = await res.json();
      const mapped = data.map((p) => ({
        value: p.id,
        label: `${p.fname} ${p.lname} - ${p.national_code}`,
      }));
      setLogModePersons(mapped);
    } catch (err) {
      console.error("Error fetching personnel list", err);
    } finally {
      setIsLoadingPersonsWizard(false);
    }
  };

  const loadDetectionFrames = async () => {
    setIsLoadingFrames(true);
    setFramesError(null);
    try {
      if (!selectedLogId) throw new Error("شناسه لاگ برای استخراج تصاویر معتبر نیست");
      const url = buildUrl(URLs.fastapi.extractFrames(selectedLogId), {
        frame_interval: 1,
        max_frames: 50,
      });
      const response = await authFetch(url, { cache: "no-store" });
      if (!response.ok) throw new Error(await readExtractFramesError(response));
      const frames = parseExtractedFrames(await response.json(), selectedLogId);
      if (frames.length === 0) {
        throw new Error("فریمی از ویدیوی این لاگ استخراج نشد");
      }
      setDetectionFrames(frames);
    } catch (err) {
      console.error("Error loading frames:", err);
      setFramesError(
        err instanceof Error ? err.message : "خطا در بارگذاری تصاویر. لطفاً دوباره تلاش کنید.",
      );
    } finally {
      setIsLoadingFrames(false);
    }
  };

  const handleNextStep = () => {
    if (currentStep === "select-images") {
      if (getSelectedFrames().length === 0) {
        notifyError("لطفاً حداقل یک تصویر را انتخاب کنید");
        return;
      }
      setError("");
      setCurrentStep("choose-action");
    } else if (currentStep === "choose-action") {
      setCurrentStep("person-form");
      if (selectedAction === "existing") fetchPersonsForWizard();
    }
  };

  const handlePreviousStep = () => {
    if (currentStep === "choose-action") setCurrentStep("select-images");
    else if (currentStep === "person-form") setCurrentStep("choose-action");
  };

  const getProgress = () => {
    if (isAddImagesOnly) return 50;
    switch (currentStep) {
      case "select-images":
        return 33;
      case "choose-action":
        return 66;
      case "person-form":
        return 100;
      default:
        return 0;
    }
  };

  // ============ EFFECTS ============
  useEffect(() => {
    if (mode === "edit" && initialData && !isLogMode && !isAddImagesOnly) {
      setFname(initialData.fname || "");
      setLname(initialData.lname || "");
      setEmployeeType(initialData.employee_type || "employee");
      setNationalCode(initialData.national_code || "");
      setDegree(initialData.degree || "");
      setDepartmentId(initialData.department_id ?? null);
      setShiftId(initialData.shift_id ?? null);
      setShiftStartDate(initialData.shift_start_date || "");
      setShiftEndDate(initialData.shift_end_date || "");
      setLoadedShiftAssignment(null);
      setIsLoadingShiftAssignment(false);
      loadedShiftAssignmentKeyRef.current = null;
      userChangedShiftRef.current = false;
      setActiveTab("new");
    } else if (mode === "create" && !isLogMode && !isAddImagesOnly) {
      resetNormalForm();
    }
  }, [mode, initialData, isLogMode, isAddImagesOnly]);

  useEffect(() => {
    if (mode !== "edit" || !initialData || isLogMode || isAddImagesOnly) {
      return;
    }

    const requestedDepartmentName = normalizeRelationName(
      initialData.department_name,
    );
    const requestedShiftName = normalizeRelationName(initialData.shift_name);

    const resolvedDepartmentId =
      initialData.department_id ??
      departments.find(
        (item) =>
          normalizeRelationName(item.name) === requestedDepartmentName,
      )?.id ??
      null;

    const resolvedShiftId =
      initialData.shift_id ??
      shifts.find(
        (item) => normalizeRelationName(item.shift_name) === requestedShiftName,
      )?.id ??
      null;

    setDepartmentId(resolvedDepartmentId);
    setShiftId(resolvedShiftId);
  }, [mode, initialData, isLogMode, isAddImagesOnly, departments, shifts]);

  useEffect(() => {
    if (
      !isOpen ||
      mode !== "edit" ||
      !initialData?.id ||
      shiftId === null ||
      isLogMode ||
      isAddImagesOnly ||
      userChangedShiftRef.current
    ) {
      return;
    }

    const loadKey = `${initialData.id}:${shiftId}`;
    if (loadedShiftAssignmentKeyRef.current === loadKey) return;
    loadedShiftAssignmentKeyRef.current = loadKey;
    setIsLoadingShiftAssignment(true);

    let cancelled = false;
    const loadAssignment = async () => {
      try {
        const response = await authFetch(
          `${URLs.fastapi.shifts}/${shiftId}/personnel/${initialData.id}/assignments`,
          { cache: "no-store" },
        );
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const payload: unknown = await response.json();
        if (!Array.isArray(payload)) return;
        const assignments = payload
          .filter((item): item is ShiftAssignmentResponse =>
            Boolean(
              item &&
                typeof item === "object" &&
                typeof (item as ShiftAssignmentResponse).id === "number" &&
                typeof (item as ShiftAssignmentResponse).start_date === "string" &&
                typeof (item as ShiftAssignmentResponse).end_date === "string",
            ),
          )
          .sort((a, b) => b.end_date.localeCompare(a.end_date));
        const current = assignments[0] ?? null;
        if (cancelled || userChangedShiftRef.current) return;
        setLoadedShiftAssignment(current);
        if (current) {
          setShiftStartDate(current.start_date);
          setShiftEndDate(current.end_date);
        }
      } catch (requestError) {
        loadedShiftAssignmentKeyRef.current = null;
        console.error("Error fetching personnel shift assignment:", requestError);
        toastError("خطا در دریافت تاریخ‌های تخصیص شیفت", "خطا");
      } finally {
        if (!cancelled) setIsLoadingShiftAssignment(false);
      }
    };

    void loadAssignment();
    return () => {
      cancelled = true;
    };
  }, [isOpen, mode, initialData, shiftId, isLogMode, isAddImagesOnly]);

  useEffect(() => {
    if (
      !isLogMode &&
      activeTab === "existing" &&
      mode !== "edit" &&
      !isAddImagesOnly
    )
      fetchPersons();
  }, [isLogMode, activeTab, mode, isAddImagesOnly]);

  useEffect(() => {
    if (isOpen && isLogMode && selectedLogId) loadDetectionFrames();
  }, [isOpen, isLogMode, selectedLogId]);

  useEffect(() => {
    if (isOpen && isAddImagesOnly && selectedLogId) {
      loadFramesForAddImagesOnly();
    }
  }, [isOpen, isAddImagesOnly, selectedLogId]);

  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state === "recording"
      ) {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  useEffect(() => {
    if (isOpen && !isAddImagesOnly) {
      // Fetch shifts for the regular create/edit form.
      const fetchShifts = async () => {
        setIsLoadingShifts(true);
        try {
          const res = await authFetch(`${URLs.fastapi.shifts}/`);
          if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
          }

          const data: unknown = await res.json();
          setShifts(
            Array.isArray(data)
              ? data
                  .filter((item): item is ShiftOption =>
                    Boolean(
                      item &&
                      typeof item === "object" &&
                      typeof (item as ShiftOption).id === "number" &&
                      typeof (item as ShiftOption).shift_name === "string",
                    ),
                  )
                  .map((item) => ({
                    id: item.id,
                    shift_name: item.shift_name,
                  }))
              : [],
          );
        } catch (err) {
          console.error("Error fetching shifts:", err);
          setShifts([]);
          toastError("خطا در دریافت فهرست شیفت‌های کاری", "خطا");
        } finally {
          setIsLoadingShifts(false);
        }
      };

      // Fetch departments
      const fetchDepartments = async () => {
        setIsLoadingDepartments(true);
        try {
          const res = await authFetch(
            buildUrl(`${URLs.fastapi.sections}/`, { skip: 0, limit: 1000 }),
          );
          if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
          }

          const data: unknown = await res.json();
          const sectionResponse = parsePaginatedResponse(
            data,
            parseSectionResponse,
          );
          setDepartments(
            sectionResponse.items.map((section) => ({
              id: section.id,
              name: section.name,
            })),
          );
        } catch (err) {
          console.error("Error fetching departments:", err);
          setDepartments([]);
          toastError("خطا در دریافت فهرست محل‌های خدمت", "خطا");
        } finally {
          setIsLoadingDepartments(false);
        }
      };

      if (!isLogMode) fetchShifts();
      fetchDepartments();
    }
  }, [isOpen, isLogMode, isAddImagesOnly]);

  const departmentComboOptions = [
    {
      value: 0,
      label: isLoadingDepartments ? "در حال بارگذاری..." : "انتخاب نشده",
    },
    ...departments.map((departmentOption) => ({
      value: departmentOption.id,
      label: departmentOption.name,
    })),
  ];

  const shiftComboOptions = [
    {
      value: 0,
      label: isLoadingShifts ? "در حال بارگذاری..." : "انتخاب نشده",
    },
    ...shifts.map((shiftOption) => ({
      value: shiftOption.id,
      label: shiftOption.shift_name,
    })),
  ];

  const renderHeader = (
    badge: string,
    title: string,
    description: string,
    titleId: string,
  ) => (
    <header className={cx(styles.header, personStyles.modalHeader)}>
      <div className={styles.headerCopy}>
        <span className={personStyles.headerBadge}>{badge}</span>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        <p className={styles.description}>{description}</p>
      </div>
      <button
        type="button"
        className={styles.closeButton}
        onClick={onClose}
        aria-label="بستن"
      >
        ×
      </button>
    </header>
  );

  const renderEmployeeTypePicker = (
    value: string,
    onChange: (nextValue: string) => void,
  ) => (
    <div className={personStyles.typeGrid}>
      {EMPLOYEE_TYPES.map((type) => (
        <button
          key={type.value}
          type="button"
          onClick={() => onChange(type.value)}
          className={cx(
            personStyles.typeButton,
            value === type.value && personStyles.typeButtonActive,
          )}
          style={
            {
              "--person-type-color": type.color,
            } as React.CSSProperties
          }
          aria-pressed={value === type.value}
        >
          <span className={personStyles.typeIcon}>{type.icon}</span>
          <span>{type.label}</span>
        </button>
      ))}
    </div>
  );

  const renderFrames = (
    frames: DetectionFrame[],
    loading: boolean,
    frameError: string | null,
  ) => {
    if (loading) {
      return (
        <div className={personStyles.loadingState}>
          در حال بارگذاری تصاویر...
        </div>
      );
    }

    if (frameError) {
      return <div className={personStyles.errorBanner}>{frameError}</div>;
    }

    if (frames.length === 0) {
      return (
        <div className={personStyles.emptyState}>
          تصویری برای انتخاب وجود ندارد.
        </div>
      );
    }

    return (
      <div className={personStyles.frameGrid}>
        {frames.map((frame) => (
          <button
            key={frame.id}
            type="button"
            className={cx(
              personStyles.frameCard,
              frame.selected && personStyles.frameCardSelected,
            )}
            onClick={() => toggleFrameSelection(frame.id)}
            aria-pressed={frame.selected}
            aria-label={frame.selected ? "حذف تصویر از انتخاب" : "انتخاب تصویر"}
          >
            <img
              src={base64ToImageUrl(frame.data)}
              loading="lazy"
              decoding="async"
              alt="تصویر استخراج‌شده"
              className={personStyles.frameImage}
            />
            {frame.selected && (
              <span className={personStyles.selectedMark}>✓</span>
            )}
          </button>
        ))}
      </div>
    );
  };

  const renderSelectedFrameStrip = () => {
    const selectedFrames = getSelectedFrames();
    if (selectedFrames.length === 0) return null;

    return (
      <section className={personStyles.section}>
        <div className={personStyles.previewHeader}>
          <div className={personStyles.sectionTitleWrap}>
            <h3 className={personStyles.sectionTitle}>تصاویر انتخاب‌شده</h3>
            <p className={personStyles.sectionDescription}>
              این تصاویر در ثبت نهایی استفاده می‌شوند.
            </p>
          </div>
          <span className={personStyles.countBadge}>
            {selectedFrames.length}
          </span>
        </div>
        <div className={personStyles.selectedStrip}>
          {selectedFrames.slice(0, 8).map((frame) => (
            <img
              key={frame.id}
              src={base64ToImageUrl(frame.data)}
              loading="lazy"
              decoding="async"
              alt="تصویر انتخاب‌شده"
              className={personStyles.selectedThumb}
            />
          ))}
          {selectedFrames.length > 8 && (
            <span className={personStyles.moreThumb}>
              +{selectedFrames.length - 8}
            </span>
          )}
        </div>
      </section>
    );
  };

  const renderIdentityFields = (
    values: {
      firstName: string;
      lastName: string;
      nationalCodeValue: string;
      degreeValue?: string;
      typeValue: string;
      departmentValue: number | null;
      shiftValue?: number | null;
      shiftStartDateValue?: string;
      shiftEndDateValue?: string;
    },
    setters: {
      setFirstName: (value: string) => void;
      setLastName: (value: string) => void;
      setNationalCodeValue: (value: string) => void;
      setDegreeValue?: (value: string) => void;
      setTypeValue: (value: string) => void;
      setDepartmentValue: (value: number | null) => void;
      setShiftValue?: (value: number | null) => void;
      setShiftStartDateValue?: (value: string) => void;
      setShiftEndDateValue?: (value: string) => void;
    },
    options?: { showShift?: boolean },
  ) => (
    <section className={personStyles.section}>
      <div className={personStyles.sectionTitleWrap}>
        <h3 className={personStyles.sectionTitle}>اطلاعات فردی و سازمانی</h3>
        <p className={personStyles.sectionDescription}>
          اطلاعات پایه شخص و محل فعالیت را تکمیل کنید.
        </p>
      </div>

      <div className={personStyles.fieldGrid}>
        <label className={personStyles.field}>
          <span className={personStyles.label}>نام</span>
          <input
            type="text"
            value={values.firstName}
            onChange={(event) => setters.setFirstName(event.target.value)}
            className={styles.input}
            placeholder="نام"
            autoComplete="given-name"
          />
        </label>

        <label className={personStyles.field}>
          <span className={personStyles.label}>نام خانوادگی</span>
          <input
            type="text"
            value={values.lastName}
            onChange={(event) => setters.setLastName(event.target.value)}
            className={styles.input}
            placeholder="نام خانوادگی"
            autoComplete="family-name"
          />
        </label>

        <label className={personStyles.fullField}>
          <span className={personStyles.label}>کد ملی</span>
          <input
            type="text"
            inputMode="numeric"
            value={values.nationalCodeValue}
            onChange={(event) =>
              setters.setNationalCodeValue(event.target.value)
            }
            className={styles.input}
            placeholder="کد ملی ۱۰ رقمی"
            maxLength={10}
            autoComplete="off"
          />
        </label>

        {setters.setDegreeValue && (
          <label className={personStyles.field}>
            <span className={personStyles.label}>مدرک تحصیلی</span>
            <input
              type="text"
              value={values.degreeValue ?? ""}
              onChange={(event) => setters.setDegreeValue?.(event.target.value)}
              className={styles.input}
              placeholder="مدرک تحصیلی"
              autoComplete="off"
            />
          </label>
        )}

        <div className={personStyles.field}>
          <span className={personStyles.label}>محل خدمت</span>
          <ComboBox
            options={departmentComboOptions}
            value={values.departmentValue ?? 0}
            onChange={(value) =>
              setters.setDepartmentValue(value === 0 ? null : value)
            }
            placeholder={
              isLoadingDepartments ? "در حال بارگذاری..." : "انتخاب بخش"
            }
            icon="🏢"
          />
        </div>

        {options?.showShift && setters.setShiftValue && (
          <div className={personStyles.field}>
            <span className={personStyles.label}>شیفت کاری</span>
            <ComboBox
              options={shiftComboOptions}
              value={values.shiftValue ?? 0}
              onChange={(value) => {
                const nextShiftId = value === 0 ? null : value;
                if (nextShiftId !== (values.shiftValue ?? null)) {
                  userChangedShiftRef.current = true;
                  setters.setShiftStartDateValue?.("");
                  setters.setShiftEndDateValue?.("");
                }
                setters.setShiftValue?.(nextShiftId);
              }}
              placeholder={
                isLoadingShifts || isLoadingShiftAssignment ? "در حال بارگذاری..." : "انتخاب شیفت"
              }
              disabled={isSubmitting || isLoadingShifts || isLoadingShiftAssignment}
              loading={isLoadingShifts || isLoadingShiftAssignment}
              icon="⏱️"
            />
          </div>
        )}

        {options?.showShift && values.shiftValue && setters.setShiftStartDateValue && (
          <div className={personStyles.field}>
            <PersianDatePicker
              label="تاریخ شروع تخصیص شیفت"
              value={values.shiftStartDateValue ?? ""}
              onChange={setters.setShiftStartDateValue}
              placeholder="انتخاب تاریخ شروع"
              disabled={isSubmitting || isLoadingShiftAssignment}
            />
          </div>
        )}

        {options?.showShift && values.shiftValue && setters.setShiftEndDateValue && (
          <div className={personStyles.field}>
            <PersianDatePicker
              label="تاریخ پایان تخصیص شیفت"
              value={values.shiftEndDateValue ?? ""}
              onChange={setters.setShiftEndDateValue}
              placeholder="انتخاب تاریخ پایان"
              disabled={isSubmitting || isLoadingShiftAssignment}
            />
          </div>
        )}

        <div className={personStyles.fullField}>
          <span className={personStyles.label}>نوع شخص</span>
          {renderEmployeeTypePicker(values.typeValue, setters.setTypeValue)}
        </div>
      </div>
    </section>
  );

  const renderImageCaptureSection = () => (
    <section className={cx(personStyles.section, personStyles.uploadSection)}>
      <div className={personStyles.uploadToolbar}>
        <div className={personStyles.sectionTitleWrap}>
          <h3 className={personStyles.sectionTitle}>تصاویر چهره</h3>
          <p className={personStyles.sectionDescription}>
            فایل انتخاب کنید یا یک ویدیوی کوتاه با وب‌کم ضبط کنید.
          </p>
        </div>
        <div className={personStyles.sourceTabs}>
          <button
            type="button"
            onClick={() => {
              setImageSource("upload");
              if (isWebcamActive) stopWebcam();
            }}
            className={cx(
              personStyles.sourceButton,
              imageSource === "upload" && personStyles.sourceButtonActive,
            )}
          >
            آپلود فایل
          </button>
          <button
            type="button"
            onClick={() => {
              setImageSource("webcam");
              startWebcam();
            }}
            className={cx(
              personStyles.sourceButton,
              imageSource === "webcam" && personStyles.sourceButtonActive,
            )}
          >
            وب‌کم
          </button>
        </div>
      </div>

      {loadingProgress && !isModelsLoaded && (
        <div className={personStyles.webcamStatus}>{loadingProgress}</div>
      )}

      {imageSource === "upload" && (
        <div className={personStyles.uploadRow}>
          <div className={personStyles.uploadCopy}>
            <span className={personStyles.uploadTitle}>انتخاب تصاویر جدید</span>
            <span className={personStyles.uploadDescription}>
              JPG، PNG یا GIF — امکان انتخاب چند فایل وجود دارد.
            </span>
          </div>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileSelect}
            accept="image/*"
            multiple
            hidden
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={styles.secondaryButton}
          >
            انتخاب فایل‌ها
          </button>
        </div>
      )}

      {imageSource === "webcam" && (
        <div className={personStyles.webcamPanel}>
          {!isWebcamActive ? (
            <div className={personStyles.uploadRow}>
              <div className={personStyles.uploadCopy}>
                <span className={personStyles.uploadTitle}>
                  وب‌کم غیرفعال است
                </span>
                <span className={personStyles.uploadDescription}>
                  برای ضبط و استخراج تصاویر، دوربین را فعال کنید.
                </span>
              </div>
              <button
                type="button"
                onClick={startWebcam}
                className={styles.primaryButton}
                disabled={!isModelsLoaded && loadingProgress !== ""}
              >
                فعال‌کردن وب‌کم
              </button>
            </div>
          ) : (
            <>
              <div className={personStyles.webcamStatus}>
                <span>
                  {detectionStatus === "idle" && "آماده ضبط"}
                  {detectionStatus === "recording" &&
                    `در حال ضبط — ${recordingTime} ثانیه`}
                  {detectionStatus === "processing" &&
                    "در حال پردازش و استخراج فریم‌ها"}
                  {detectionStatus === "done" && "ضبط با موفقیت انجام شد"}
                </span>
                {webcamFeedback.qualityMsg && (
                  <span>{webcamFeedback.qualityMsg}</span>
                )}
              </div>
              <div className={personStyles.webcamViewport}>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={personStyles.webcamVideo}
                />
                <canvas ref={canvasRef} hidden />
              </div>
              <div className={personStyles.buttonRow}>
                {detectionStatus === "idle" && (
                  <>
                    <button
                      type="button"
                      onClick={stopWebcam}
                      className={styles.secondaryButton}
                    >
                      توقف وب‌کم
                    </button>
                    <button
                      type="button"
                      onClick={startRecording}
                      className={styles.successButton}
                    >
                      شروع ضبط ۱۰ ثانیه‌ای
                    </button>
                  </>
                )}
                {detectionStatus === "recording" && (
                  <button
                    type="button"
                    onClick={stopRecording}
                    className={styles.dangerButton}
                  >
                    توقف ضبط
                  </button>
                )}
                {detectionStatus === "done" && (
                  <>
                    <button
                      type="button"
                      onClick={stopWebcam}
                      className={styles.secondaryButton}
                    >
                      بستن وب‌کم
                    </button>
                    <button
                      type="button"
                      onClick={startWebcam}
                      className={styles.primaryButton}
                    >
                      ضبط مجدد
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {selectedImages.length > 0 && (
        <div className={personStyles.previewSection}>
          <div className={personStyles.previewHeader}>
            <span className={personStyles.label}>تصاویر انتخاب‌شده</span>
            <span className={personStyles.countBadge}>
              {selectedImages.length}
            </span>
          </div>
          <div className={personStyles.previewGrid}>
            {selectedImages.map((image) => (
              <div key={image.id} className={personStyles.previewCard}>
                <img
                  src={image.data}
                  decoding="async"
                  alt="تصویر انتخاب‌شده"
                  className={personStyles.previewImage}
                />
                <button
                  type="button"
                  onClick={() => removeImage(image.id)}
                  className={personStyles.removeImageButton}
                  aria-label="حذف تصویر"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );

  if (!isOpen) return null;

  if (imageResult) {
    return (
      <PersonnelImageResultModal
        result={imageResult}
        onClose={closeImageResult}
      />
    );
  }

  if (isAddImagesOnly) {
    const selectedCount = getSelectedFrames().length;

    return (
      <div className={styles.overlay} onClick={onClose}>
        <section
          className={cx(
            "app-modal-card",
            styles.modalCard,
            personStyles.modalShell,
            personStyles.compactShell,
          )}
          role="dialog"
          aria-modal="true"
          aria-labelledby="person-images-title"
          onClick={(event) => event.stopPropagation()}
        >
          {renderHeader(
            "مدیریت تصاویر",
            `افزودن تصاویر به ${existingPersonName || "پرسنل"}`,
            "تصاویر مناسب را از فریم‌های استخراج‌شده انتخاب کنید.",
            "person-images-title",
          )}

          <div className={personStyles.content}>
            <div className={personStyles.progressTrack}>
              <div
                className={personStyles.progressValue}
                style={{ width: `${getProgress()}%` }}
              />
            </div>

            {error && <div className={personStyles.errorBanner}>{error}</div>}

            <section className={personStyles.section}>
              <div className={personStyles.toolbar}>
                <div className={personStyles.sectionTitleWrap}>
                  <h3 className={personStyles.sectionTitle}>
                    فریم‌های قابل انتخاب
                  </h3>
                  <p className={personStyles.sectionDescription}>
                    {addImagesOnlyFrames.length} تصویر دریافت شده است.
                  </p>
                </div>
                <div className={personStyles.buttonRow}>
                  <button
                    type="button"
                    onClick={selectAllFrames}
                    className={styles.secondaryButton}
                  >
                    انتخاب همه
                  </button>
                  <button
                    type="button"
                    onClick={deselectAllFrames}
                    className={styles.secondaryButton}
                  >
                    حذف انتخاب‌ها
                  </button>
                </div>
              </div>
              {renderFrames(
                addImagesOnlyFrames,
                isLoadingAddImagesFrames,
                addImagesFramesError,
              )}
            </section>
          </div>

          <footer className={personStyles.footer}>
            <div className={personStyles.footerSecondary}>
              <button
                type="button"
                onClick={onClose}
                className={styles.secondaryButton}
              >
                انصراف
              </button>
            </div>
            <div className={personStyles.footerPrimary}>
              <button
                type="button"
                onClick={handleAddImagesOnlySubmit}
                className={styles.primaryButton}
                disabled={
                  isAddImagesOnlySubmitting ||
                  selectedCount === 0 ||
                  isLoadingAddImagesFrames
                }
              >
                {isAddImagesOnlySubmitting
                  ? "در حال افزودن..."
                  : `افزودن ${selectedCount} تصویر`}
              </button>
            </div>
          </footer>
        </section>
      </div>
    );
  }

  if (mode === "edit" && !isLogMode) {
    return (
      <div className={styles.overlay} onClick={onClose}>
        <section
          className={cx(
            "app-modal-card",
            styles.modalCard,
            personStyles.modalShell,
            personStyles.compactShell,
          )}
          role="dialog"
          aria-modal="true"
          aria-labelledby="person-edit-title"
          onClick={(event) => event.stopPropagation()}
        >
          {renderHeader(
            "ویرایش پرسنل",
            buildEditModalTitle("اطلاعات", [`${initialData?.fname ?? ""} ${initialData?.lname ?? ""}`], initialData?.id),
            "اطلاعات فردی، محل خدمت و شیفت کاری را به‌روزرسانی کنید.",
            "person-edit-title",
          )}

          <form className={personStyles.formRoot} onSubmit={handleNormalSubmit}>
            <div className={personStyles.formContent}>
              {error && <div className={personStyles.errorBanner}>{error}</div>}
              {renderIdentityFields(
                {
                  firstName: fname,
                  lastName: lname,
                  nationalCodeValue: nationalCode,
                  degreeValue: degree,
                  typeValue: employeeType,
                  departmentValue: departmentId,
                  shiftValue: shiftId,
                  shiftStartDateValue: shiftStartDate,
                  shiftEndDateValue: shiftEndDate,
                },
                {
                  setFirstName: setFname,
                  setLastName: setLname,
                  setNationalCodeValue: setNationalCode,
                  setDegreeValue: setDegree,
                  setTypeValue: setEmployeeType,
                  setDepartmentValue: setDepartmentId,
                  setShiftValue: setShiftId,
                  setShiftStartDateValue: setShiftStartDate,
                  setShiftEndDateValue: setShiftEndDate,
                },
                { showShift: true },
              )}
            </div>

            <footer className={personStyles.footer}>
              <div className={personStyles.footerSecondary}>
                <button
                  type="button"
                  onClick={onClose}
                  className={styles.secondaryButton}
                >
                  انصراف
                </button>
              </div>
              <div className={personStyles.footerPrimary}>
                <button
                  type="submit"
                  className={styles.primaryButton}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "در حال ثبت..." : "ذخیره تغییرات"}
                </button>
              </div>
            </footer>
          </form>
        </section>
      </div>
    );
  }

  if (isLogMode) {
    const stepIndex =
      currentStep === "select-images"
        ? 0
        : currentStep === "choose-action"
          ? 1
          : 2;

    return (
      <div className={styles.overlay} onClick={onClose}>
        <section
          className={cx(
            "app-modal-card",
            styles.modalCard,
            personStyles.modalShell,
          )}
          role="dialog"
          aria-modal="true"
          aria-labelledby="person-log-title"
          onClick={(event) => event.stopPropagation()}
        >
          {renderHeader(
            "ثبت از لاگ",
            "ثبت یا تکمیل اطلاعات شخص",
            "تصاویر لاگ را بررسی کنید و سپس شخص جدید یا موجود را انتخاب کنید.",
            "person-log-title",
          )}

          <div className={personStyles.wizardSteps} aria-label="مراحل ثبت شخص">
            {["انتخاب تصاویر", "نوع ثبت", "اطلاعات نهایی"].map(
              (label, index) => (
                <div
                  key={label}
                  className={cx(
                    personStyles.wizardStep,
                    index === stepIndex && personStyles.wizardStepActive,
                    index < stepIndex && personStyles.wizardStepDone,
                  )}
                >
                  <span className={personStyles.stepNumber}>
                    {index < stepIndex ? "✓" : index + 1}
                  </span>
                  <span>{label}</span>
                </div>
              ),
            )}
          </div>

          <div className={personStyles.content}>
            <div className={personStyles.progressTrack}>
              <div
                className={personStyles.progressValue}
                style={{ width: `${getProgress()}%` }}
              />
            </div>

            {error && <div className={personStyles.errorBanner}>{error}</div>}

            {currentStep === "select-images" && (
              <section className={personStyles.section}>
                <div className={personStyles.toolbar}>
                  <div className={personStyles.sectionTitleWrap}>
                    <h3 className={personStyles.sectionTitle}>
                      تصاویر استخراج‌شده از لاگ
                    </h3>
                    <p className={personStyles.sectionDescription}>
                      حداقل یک تصویر مناسب را برای ادامه انتخاب کنید.
                    </p>
                  </div>
                  <div className={personStyles.buttonRow}>
                    <button
                      type="button"
                      onClick={selectAllFrames}
                      className={styles.secondaryButton}
                    >
                      انتخاب همه
                    </button>
                    <button
                      type="button"
                      onClick={deselectAllFrames}
                      className={styles.secondaryButton}
                    >
                      حذف انتخاب‌ها
                    </button>
                  </div>
                </div>
                {renderFrames(detectionFrames, isLoadingFrames, framesError)}
              </section>
            )}

            {currentStep === "choose-action" && (
              <div className={personStyles.actionGrid}>
                <button
                  type="button"
                  className={cx(
                    personStyles.actionCard,
                    selectedAction === "new" && personStyles.actionCardSelected,
                  )}
                  onClick={() => setSelectedAction("new")}
                  aria-pressed={selectedAction === "new"}
                >
                  <span className={personStyles.actionIcon}>👤</span>
                  <h3 className={personStyles.actionTitle}>ایجاد شخص جدید</h3>
                  <p className={personStyles.actionDescription}>
                    اطلاعات فردی جدید ثبت و تصاویر انتخاب‌شده به او متصل می‌شود.
                  </p>
                </button>

                <button
                  type="button"
                  className={cx(
                    personStyles.actionCard,
                    selectedAction === "existing" &&
                      personStyles.actionCardSelected,
                  )}
                  onClick={() => setSelectedAction("existing")}
                  aria-pressed={selectedAction === "existing"}
                >
                  <span className={personStyles.actionIcon}>🗂️</span>
                  <h3 className={personStyles.actionTitle}>
                    افزودن به شخص موجود
                  </h3>
                  <p className={personStyles.actionDescription}>
                    تصاویر انتخاب‌شده به پرونده یکی از پرسنل فعلی اضافه می‌شود.
                  </p>
                </button>
              </div>
            )}

            {currentStep === "person-form" && (
              <div className={personStyles.sectionStack}>
                {selectedAction === "new" ? (
                  <section className={personStyles.section}>
                    <div className={personStyles.sectionTitleWrap}>
                      <h3 className={personStyles.sectionTitle}>
                        اطلاعات شخص جدید
                      </h3>
                      <p className={personStyles.sectionDescription}>
                        اطلاعات پایه را وارد کنید؛ تصاویر انتخاب‌شده به‌صورت
                        خودکار پیوست می‌شوند.
                      </p>
                    </div>
                    <div className={personStyles.fieldGrid}>
                      <label className={personStyles.field}>
                        <span className={personStyles.label}>نام</span>
                        <input
                          type="text"
                          value={logModeFname}
                          onChange={(event) =>
                            setLogModeFname(event.target.value)
                          }
                          className={styles.input}
                          placeholder="نام"
                        />
                      </label>
                      <label className={personStyles.field}>
                        <span className={personStyles.label}>نام خانوادگی</span>
                        <input
                          type="text"
                          value={logModeLname}
                          onChange={(event) =>
                            setLogModeLname(event.target.value)
                          }
                          className={styles.input}
                          placeholder="نام خانوادگی"
                        />
                      </label>
                      <label className={personStyles.fullField}>
                        <span className={personStyles.label}>کد ملی</span>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={logModeNationalCode}
                          onChange={(event) =>
                            setLogModeNationalCode(event.target.value)
                          }
                          className={styles.input}
                          placeholder="کد ملی ۱۰ رقمی"
                          maxLength={10}
                        />
                      </label>
                      <div className={personStyles.fullField}>
                        <span className={personStyles.label}>محل خدمت</span>
                        <ComboBox
                          options={departmentComboOptions}
                          value={logModeDepartmentId ?? 0}
                          onChange={(value) =>
                            setLogModeDepartmentId(value === 0 ? null : value)
                          }
                          placeholder={
                            isLoadingDepartments
                              ? "در حال بارگذاری..."
                              : "انتخاب بخش"
                          }
                          icon="🏢"
                        />
                      </div>
                      <div className={personStyles.fullField}>
                        <span className={personStyles.label}>نوع شخص</span>
                        {renderEmployeeTypePicker(
                          logModeEmployeeType,
                          setLogModeEmployeeType,
                        )}
                      </div>
                    </div>
                  </section>
                ) : (
                  <section className={personStyles.section}>
                    <div className={personStyles.sectionTitleWrap}>
                      <h3 className={personStyles.sectionTitle}>
                        انتخاب پرسنل موجود
                      </h3>
                      <p className={personStyles.sectionDescription}>
                        شخصی را انتخاب کنید که تصاویر باید به پرونده او افزوده
                        شود.
                      </p>
                    </div>
                    {isLoadingPersonsWizard ? (
                      <div className={personStyles.loadingState}>
                        در حال بارگذاری فهرست پرسنل...
                      </div>
                    ) : (
                      <ComboBox
                        options={logModePersons}
                        value={logModeSelectedPerson ?? -1}
                        onChange={(value) => setLogModeSelectedPerson(value)}
                        placeholder="یک نفر را انتخاب کنید"
                      />
                    )}
                  </section>
                )}
                {renderSelectedFrameStrip()}
              </div>
            )}
          </div>

          <footer className={personStyles.footer}>
            <div className={personStyles.footerSecondary}>
              <button
                type="button"
                onClick={onClose}
                className={styles.secondaryButton}
              >
                انصراف
              </button>
              {currentStep !== "select-images" && (
                <button
                  type="button"
                  onClick={handlePreviousStep}
                  className={styles.secondaryButton}
                >
                  مرحله قبل
                </button>
              )}
            </div>
            <div className={personStyles.footerPrimary}>
              {currentStep !== "person-form" ? (
                <button
                  type="button"
                  onClick={handleNextStep}
                  className={styles.primaryButton}
                >
                  مرحله بعد
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleWizardSubmit}
                  className={styles.primaryButton}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "در حال ثبت..." : "ثبت نهایی"}
                </button>
              )}
            </div>
          </footer>
        </section>
      </div>
    );
  }

  return (
    <div className={styles.overlay} onClick={onClose}>
      <section
        className={cx(
          "app-modal-card",
          styles.modalCard,
          personStyles.modalShell,
        )}
        role="dialog"
        aria-modal="true"
        aria-labelledby="person-create-title"
        onClick={(event) => event.stopPropagation()}
      >
        {renderHeader(
          "مدیریت پرسنل",
          activeTab === "existing"
            ? "افزودن تصویر به پرسنل موجود"
            : "ایجاد شخص جدید",
          activeTab === "existing"
            ? "پرسنل را انتخاب کنید و تصاویر جدید را به پرونده او اضافه کنید."
            : "اطلاعات فردی، سازمانی و تصاویر چهره را در یک فرم ثبت کنید.",
          "person-create-title",
        )}

        <div className={personStyles.tabs} role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "new"}
            onClick={() => {
              setActiveTab("new");
              resetNormalForm();
            }}
            className={cx(
              personStyles.tabButton,
              activeTab === "new" && personStyles.tabButtonActive,
            )}
          >
            <span className={personStyles.tabIcon} aria-hidden="true">
              ＋
            </span>
            <span className={personStyles.tabCopy}>
              <strong>ایجاد شخص جدید</strong>
              <small>ثبت مشخصات و تصاویر چهره</small>
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "existing"}
            onClick={() => {
              setActiveTab("existing");
              fetchPersons();
            }}
            className={cx(
              personStyles.tabButton,
              activeTab === "existing" && personStyles.tabButtonActive,
            )}
          >
            <span className={personStyles.tabIcon} aria-hidden="true">
              🗂️
            </span>
            <span className={personStyles.tabCopy}>
              <strong>افزودن به شخص موجود</strong>
              <small>اتصال تصاویر به پرونده فعلی</small>
            </span>
          </button>
        </div>

        <form className={personStyles.formRoot} onSubmit={handleNormalSubmit}>
          <div
            className={cx(personStyles.formContent, personStyles.createContent)}
          >
            {error && <div className={personStyles.errorBanner}>{error}</div>}

            <div
              className={cx(
                personStyles.createWorkspace,
                activeTab === "existing" && personStyles.existingWorkspace,
              )}
            >
              <div className={personStyles.detailsColumn}>
                {activeTab === "new" ? (
                  renderIdentityFields(
                    {
                      firstName: fname,
                      lastName: lname,
                      nationalCodeValue: nationalCode,
                      degreeValue: degree,
                      typeValue: employeeType,
                      departmentValue: departmentId,
                      shiftValue: shiftId,
                      shiftStartDateValue: shiftStartDate,
                      shiftEndDateValue: shiftEndDate,
                    },
                    {
                      setFirstName: setFname,
                      setLastName: setLname,
                      setNationalCodeValue: setNationalCode,
                      setDegreeValue: setDegree,
                      setTypeValue: setEmployeeType,
                      setDepartmentValue: setDepartmentId,
                      setShiftValue: setShiftId,
                      setShiftStartDateValue: setShiftStartDate,
                      setShiftEndDateValue: setShiftEndDate,
                    },
                    { showShift: true },
                  )
                ) : (
                  <section
                    className={cx(
                      personStyles.section,
                      personStyles.personSelectorSection,
                    )}
                  >
                    <div className={personStyles.selectorIntro}>
                      <span
                        className={personStyles.selectorIcon}
                        aria-hidden="true"
                      >
                        🗂️
                      </span>
                      <div className={personStyles.sectionTitleWrap}>
                        <h3 className={personStyles.sectionTitle}>
                          افزودن به شخص موجود
                        </h3>
                        <p className={personStyles.sectionDescription}>
                          تصاویر انتخاب‌شده به پرونده یکی از پرسنل فعلی اضافه
                          می‌شود.
                        </p>
                      </div>
                    </div>

                    <div className={personStyles.field}>
                      <span className={personStyles.label}>پرسنل مقصد</span>
                      {isLoadingPersons ? (
                        <div className={personStyles.loadingState}>
                          در حال بارگذاری فهرست پرسنل...
                        </div>
                      ) : (
                        <ComboBox
                          options={persons}
                          value={selectedPerson ?? -1}
                          onChange={(value) => setSelectedPerson(value)}
                          placeholder="نام یا کد ملی را جستجو کنید"
                          icon="👤"
                        />
                      )}
                    </div>

                    <div className={personStyles.selectorHint}>
                      <span aria-hidden="true">✓</span>
                      فقط تصاویر اضافه می‌شوند و اطلاعات فرد تغییر نمی‌کند.
                    </div>
                  </section>
                )}
              </div>

              <div className={personStyles.mediaColumn}>
                {renderImageCaptureSection()}
              </div>
            </div>
          </div>

          <footer className={personStyles.footer}>
            <div className={personStyles.footerSecondary}>
              <button
                type="button"
                onClick={onClose}
                className={styles.secondaryButton}
              >
                انصراف
              </button>
              <span className={personStyles.footerSummary}>
                {selectedImages.length > 0
                  ? `${selectedImages.length} تصویر آماده ثبت`
                  : "هنوز تصویری انتخاب نشده است"}
              </span>
            </div>
            <div className={personStyles.footerPrimary}>
              <button
                type="submit"
                className={styles.primaryButton}
                disabled={isSubmitting}
              >
                {isSubmitting
                  ? "در حال ثبت..."
                  : activeTab === "existing"
                    ? "افزودن تصاویر"
                    : "ثبت شخص"}
              </button>
            </div>
          </footer>
        </form>
      </section>
    </div>
  );
};

export default PersonModal;
