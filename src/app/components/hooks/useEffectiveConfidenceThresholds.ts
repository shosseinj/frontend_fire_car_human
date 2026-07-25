import { useCallback, useEffect, useState } from "react";
import { URLs } from "../../config/urls";
import { authFetch } from "../../providers/AuthProvider";
import {
  DEFAULT_CONFIDENCE_THRESHOLDS,
  normalizeConfidenceThresholds,
  type ConfidenceThresholds,
} from "../../utils/logConfidence";

type EffectiveSettingsResponse = {
  face_recognition_threshold?: number;
  effective_settings?: {
    face_recognition_threshold?: number;
  };
  operational?: {
    face_recognition_threshold?: number;
  };
};

async function requestThresholds(sourceUri: string | null) {
  const url = sourceUri
    ? URLs.fastapi.cameraEffectiveSettings(sourceUri)
    : URLs.fastapi.generalSettings;
  const response = await authFetch(url, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Threshold request failed with status ${response.status}`);
  }
  const data = (await response.json()) as EffectiveSettingsResponse;
  const threshold = data.effective_settings?.face_recognition_threshold
    ?? data.operational?.face_recognition_threshold
    ?? data.face_recognition_threshold;
  return normalizeConfidenceThresholds({ lowLevel: threshold, highLevel: threshold });
}

export function useEffectiveConfidenceThresholds(sourceUri: string | null) {
  const [thresholds, setThresholds] = useState<ConfidenceThresholds>(
    DEFAULT_CONFIDENCE_THRESHOLDS,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      setThresholds(await requestThresholds(sourceUri));
    } catch (requestError) {
      console.error("Failed to load effective confidence thresholds:", requestError);
      setThresholds(DEFAULT_CONFIDENCE_THRESHOLDS);
      setError("آستانه‌های تشخیص از سرور دریافت نشد؛ مقادیر پیش‌فرض موقت استفاده می‌شوند.");
    } finally {
      setIsLoading(false);
    }
  }, [sourceUri]);

  useEffect(() => {
    let active = true;

    void requestThresholds(sourceUri)
      .then((nextThresholds) => {
        if (!active) return;
        setThresholds(nextThresholds);
        setError(null);
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        console.error("Failed to load effective confidence thresholds:", requestError);
        setThresholds(DEFAULT_CONFIDENCE_THRESHOLDS);
        setError("آستانه‌های تشخیص از سرور دریافت نشد؛ مقادیر پیش‌فرض موقت استفاده می‌شوند.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [sourceUri]);

  return { thresholds, isLoading, error, refresh };
}
