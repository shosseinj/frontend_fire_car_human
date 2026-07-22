/* eslint-disable @typescript-eslint/no-explicit-any */
// src/types/ag-grid.d.ts
declare module 'ag-grid-enterprise' {
  export { RowGroupingModule } from 'ag-grid-enterprise';
  export { RowGroupingPanelModule } from 'ag-grid-enterprise';
  export { PivotModule } from 'ag-grid-enterprise';
  export const IntegratedChartsModule: any;
  export const ServerSideRowModelModule: any;
}
declare module "ag-grid-enterprise" {
  export const RowSelectionModule: any;
  export const MenuModule: any;
  export const ColumnsToolPanelModule: any;
  export const FiltersToolPanelModule: any;
  export const SetFilterModule: any;
  export const MultiFilterModule: any;
  export const DateFilterModule: any;
  export const RichSelectModule: any;
  export const PaginationModule: any;
  export const ExcelExportModule: any;
  export const GridChartsModule: any;
  export const SparklinesModule: any;
  export const ClipboardModule: any;
  export const ContextMenuModule: any;
  export const MasterDetailModule: any;
  export const RangeSelectionModule: any;
  export const SideBarModule: any;
  export const StatusBarModule: any;
  export const LicenseManager: any;
  export const CsvExportModule: any;
}

// ============================================================
// Core Domain Types
// ============================================================

export type AttendanceData = {
  person: string;
  fname: string;
  lname: string;
  full_name: string;
  date: string;
  date_jalali: string;
  first_detection: string | null;
  last_detection: string | null;
  delay_minutes?: number;
  early_leave_minutes?: number;
  overtime_minutes?: number;
  absence_minutes?: number;
  total_span_minutes?: number;
  regular_work_time?: number;
};

export type DateRange = {
  from: string;
  to: string;
};

export type MonthlyFilter = {
  jalaliYear: number;
  jalaliMonth: number;
};

export type ReportType = "daily" | "monthly" | "range";

export type TabKey =
  | "checkin"
  | "shift"
  | "cafeteria"
  | "payroll"
  | "analytics"
  | "employees"
  | "leave"
  | "monthly"
  | "timesheet";

export interface TabItem {
  key: TabKey;
  label: string;
  icon: string;
}

export interface PersonnelOption {
  id: number;
  national_code: string;
  full_name: string;
}

export interface AttendanceStats {
  totalPersonnel: number;
  totalDetections: number;
  totalDelay: number;
  totalOvertime: number;
  totalAbsent: number;
}

export interface Shift {
  id: number;
  name: string;
  start: string;
  end: string;
}

export interface Employee {
  id: number;
  name: string;
  code: string;
  department: string;
}

export interface LeaveRequest {
  id: number;
  name: string;
  date: string;
  days: number;
  status: "تایید شده" | "در انتظار" | "رد شده";
}

export interface MealRequest {
  id: number;
  meal: string;
  date: string;
  status: string;
}

export interface PayrollRecord {
  name: string;
  base: number;
  overtime: number;
  total: number;
}

export interface MonthlyWorkRecord {
  name: string;
  totalHours: number;
  overtime: number;
  deficit: number;
}

export interface TimesheetActivity {
  time: string;
  activity: string;
}

export interface AttendanceLog {
  id: number;
  time: string;
  type: "ورود" | "خروج";
  date: string;
}