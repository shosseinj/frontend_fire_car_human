export type TabKey = "checkin" | "shift" | "cafeteria" | "payroll" | "analytics" | "employees" | "employeeTypes" | "leave" | "monthly" | "timesheet";

export interface TabItem {
  key: TabKey;
  label: string;
  icon: string;
  color: string;
}

export const TABS: TabItem[] = [
  { key: "employees", label: "کارکنان", icon: "👥", color: "#ec4899" },
  { key: "employeeTypes", label: "انواع افراد", icon: "🪪", color: "#8b5cf6" },
  { key: "shift", label: "مدیریت شیفت", icon: "🕒", color: "var(--accent)" },
  { key: "checkin", label: "ثبت تردد", icon: "🚪", color: "#22c55e" },
  { key: "cafeteria", label: "ثبت درخواست کارکنان", icon: "📨", color: "#f59e0b" },
  { key: "timesheet", label: "تایم‌شیت روزانه", icon: "⏳", color: "var(--accent-2)" },
  { key: "monthly", label: "کارکرد ماهیانه", icon: "📈", color: "#f97316" },
  { key: "leave", label: "کاردکس مرخصی", icon: "📅", color: "#14b8a6" },
  // { key: "payroll", label: "حقوق و دستمزد", icon: "💰", color: "#8b5cf6" },
  // { key: "analytics", label: "تحلیل رفتار", icon: "📊", color: "#06b6d4" },
];

export interface PersonnelOption {
  id: number;
  national_code: string;
  full_name: string;
  section_id?: number | null;
  section_name?: string | null;
}
