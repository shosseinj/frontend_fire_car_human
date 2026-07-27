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
    confirmation_threshold?: number;
  };
  operational?: {
    face_recognition_threshold?: number;
  };
  display?: {
    confirmation_threshold?: number;
  };
  metadata?: {
    _settings_overrides?: {
      face_rec_score?: number;
      face_recognition_threshold?: number;
      confirmation_threshold?: number;
    };
  };
};

const readResponse = async (url: string): Promise<EffectiveSettingsResponse> => {
  const response = await authFetch(url, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Threshold request failed with status ${response.status}`);
  }
  return (await response.json()) as EffectiveSettingsResponse;
};

async function requestThresholds(sourceUri: string | null) {
  const general = await readResponse(URLs.fastapi.generalSettings);
  const generalLow = general.operational?.face_recognition_threshold;
  const generalHigh = general.display?.confirmation_threshold;

  if (!sourceUri) {
    return normalizeConfidenceThresholds({
      lowLevel: generalLow,
      highLevel: generalHigh,
    });
  }

  const source = await readResponse(URLs.fastapi.cameraEffectiveSettings(sourceUri));
  const overrides = source.metadata?._settings_overrides;
  const low =
    source.effective_settings?.face_recognition_threshold
    ?? source.face_recognition_threshold
    ?? overrides?.face_recognition_threshold
    ?? overrides?.face_rec_score
    ?? generalLow;
  const high =
    source.effective_settings?.confirmation_threshold
    ?? overrides?.confirmation_threshold
    ?? generalHigh;

  return normalizeConfidenceThresholds({ lowLevel: low, highLevel: high });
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
