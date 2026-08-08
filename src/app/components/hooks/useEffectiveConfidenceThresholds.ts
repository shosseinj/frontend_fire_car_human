import { useCallback, useEffect, useState } from "react";
import { URLs } from "../../config/urls";
import { authFetch } from "../../providers/AuthProvider";
import {
  DEFAULT_CONFIDENCE_THRESHOLDS,
  normalizeConfidenceThresholds,
  type ConfidenceThresholds,
} from "../../utils/logConfidence";

type EffectiveSettingsResponse = {
  /** Global lower presentation/classification boundary, if a future backend exposes it. */
  face_rec_score?: number;
  effective_settings?: {
    face_rec_score?: number;
    confirmation_threshold?: number;
  };
  display?: {
    confirmation_threshold?: number;
  };
  metadata?: {
    _settings_overrides?: {
      face_rec_score?: number;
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
  // face_recognition_threshold is a processor/model threshold in the new backend.
  // It must never be used as the lower known/unsure/unknown classification boundary.
  // The current /settings/general response does not publish face_rec_score, so the
  // shared backend default (0.4) remains the safe fallback until that API exposes it.
  const generalLow = general.face_rec_score ?? DEFAULT_CONFIDENCE_THRESHOLDS.lowLevel;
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
    source.effective_settings?.face_rec_score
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
