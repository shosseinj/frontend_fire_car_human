import {
  DEFAULT_DRAW_OPTIONS,
  DEFAULT_THRESHOLDS,
  type ProcessingType,
  type TaskDrawOptions,
  type TaskThresholds,
} from "../task-management/types";

export type CameraSourceOptions = {
  enabled: boolean;
  processes: ProcessingType[];
  thresholds: TaskThresholds;
  drawOptions: TaskDrawOptions;
};

export type CameraAutomationSchedule = {
  enabled: boolean;
  turn_on_time: string;
  turn_off_time: string;
  active_days: number[];
  timezone: string;
  idle_shutdown_minutes: number;
  restart_on_failure: boolean;
  warmup_seconds: number;
};

export const DEFAULT_CAMERA_SOURCE_OPTIONS: CameraSourceOptions = {
  enabled: true,
  processes: [],
  thresholds: { ...DEFAULT_THRESHOLDS },
  drawOptions: { ...DEFAULT_DRAW_OPTIONS },
};

export const DEFAULT_CAMERA_AUTOMATION_SCHEDULE: CameraAutomationSchedule = {
  enabled: false,
  turn_on_time: "07:00",
  turn_off_time: "23:00",
  active_days: [0, 1, 2, 3, 4, 5, 6],
  timezone: "Asia/Tehran",
  idle_shutdown_minutes: 0,
  restart_on_failure: true,
  warmup_seconds: 10,
};
