// Centralized test/mock-data configuration used by browser-only mock services.
// Keep this lightweight and frontend-only.
export const MOCK_CONFIG = {
  fps: 24,
  frameCount: 0,
  connectionStatuses: ["connected", "connecting", "disconnected", "متصل - در حال استریم (تست)", "متوقف شده (تست)"] as string[],
  streamStatuses: ["active", "buffering", "idle", "در حال پردازش فریم‌ها", "متوقف"] as string[],
  errors: ["خطای اتصال آزمایشی", "خطای دریافت فریم آزمایشی", "خطای پردازش آزمایشی"] as string[],
  detectionIntervalMs: 2500,
  statusIntervalMs: 5000,
};

export const TEST_MODE = process.env.NEXT_PUBLIC_TEST_MODE === "true";
