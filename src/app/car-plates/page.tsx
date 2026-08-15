"use client";

import { CarFront, Plus, RefreshCw } from "lucide-react";
import { useCallback, useMemo, useRef, useState, type FormEvent } from "react";
import dynamic from "next/dynamic";
import type { GridApi } from "ag-grid-community";
import Layout from "../components/layout/Layout";
import AGGridTable from "../components/ui/ag-grid-table";
import ComboBox from "../components/ui/ComboBox";
import { TableActionButton, TableActionGroup } from "../components/ui/TableActionButton";
import type { AGGridColumn } from "../components/ui/ag-grid-table/types";
import type { AGGridServerSideFetch } from "../components/ui/ag-grid-table/serverSideData";
import styles from "../components/management/management.module.css";
import plateStyles from "./CarPlatesPage.module.css";
import { carPlatesApi } from "../services/vehicleManagementApi";
import type { CarPlate, CarPlatePayload, PlateFormat, PlateUsageType, VehicleType } from "../types/vehicleManagement";
import { useAuth } from "../providers/AuthProvider";
import { useTheme } from "../providers/ThemeProvider";
import {
  adminOnlyMessage,
  canDeleteCarPlates,
  canManageCarPlates,
  superuserOnlyMessage,
} from "../utils/permissions";
import { alertSuccess, showAppAlert, toastApiError, toastError, toastSuccess } from "../utils/alerts";
import { buildEditModalTitle } from "../utils/editModalTitle";

const ManagementModal = dynamic(() => import("../components/management/ManagementModal"), { ssr: false });

const usageLabels: Record<PlateUsageType, string> = {
  personal: "شخصی",
  taxi: "تاکسی",
  public_transport: "حمل‌ونقل عمومی",
  government: "دولتی",
  police: "پلیس",
  military: "نظامی",
  diplomatic: "دیپلماتیک",
  temporary: "موقت",
  free_zone: "منطقه آزاد",
  historical: "تاریخی",
  agricultural: "کشاورزی",
  other: "سایر",
};

const vehicleLabels: Record<VehicleType, string> = {
  sedan: "سدان",
  hatchback: "هاچ‌بک",
  suv: "شاسی‌بلند",
  pickup: "وانت",
  van: "ون",
  minibus: "مینی‌بوس",
  bus: "اتوبوس",
  truck: "کامیون",
  motorcycle: "موتورسیکلت",
  agricultural: "ماشین‌آلات کشاورزی",
  construction: "ماشین‌آلات عمرانی",
  other: "سایر",
};

const formatLabels: Record<PlateFormat, string> = {
  standard: "استاندارد",
  motorcycle: "موتورسیکلت",
  diplomatic: "دیپلماتیک",
  temporary: "موقت",
  free_zone: "منطقه آزاد",
  historical: "تاریخی",
};

const alphabets = ["الف", "ب", "پ", "ت", "ث", "ج", "د", "س", "ص", "ط", "ع", "ف", "ق", "ک", "ل", "م", "ن", "و", "ه", "ی", "ز", "ش"];
const alphabetsByUsage: Partial<Record<PlateUsageType, string[]>> = {
  personal: ["ب", "ج", "د", "س", "ص", "ط", "ق", "ک", "ل", "م", "ن", "و", "ه", "ی"],
  taxi: ["ت"],
  public_transport: ["ع"],
  government: ["الف"],
  police: ["پ"],
  military: ["ث", "ز", "ش", "ف"],
  agricultural: ["ک"],
};

const preferredFormatByUsage: Partial<Record<PlateUsageType, PlateFormat>> = {
  diplomatic: "diplomatic",
  temporary: "temporary",
  free_zone: "free_zone",
  historical: "historical",
};

const getPlateToneClass = (usageType: PlateUsageType, alphabet: string) => {
  if (usageType === "taxi" || usageType === "public_transport" || usageType === "agricultural") return plateStyles.plateYellow;
  if (usageType === "government") return plateStyles.plateRed;
  if (usageType === "police") return plateStyles.plateGreen;
  if (usageType === "diplomatic") return plateStyles.plateDeepBlue;
  if (usageType === "temporary") return plateStyles.plateTemporary;
  if (usageType === "free_zone") return plateStyles.plateFreeZone;
  if (usageType === "historical") return plateStyles.plateHistorical;
  if (usageType === "military") {
    if (alphabet === "ث") return plateStyles.plateGreen;
    if (alphabet === "ش") return plateStyles.plateBrown;
    if (alphabet === "ز" || alphabet === "ف") return plateStyles.plateLightBlue;
  }
  return plateStyles.plateWhite;
};

const getPlateRuleDescription = (usageType: PlateUsageType, alphabet: string) => {
  switch (usageType) {
    case "personal": return "پلاک شخصی: زمینه سفید با حروف مشکی و حروف سری مجاز شخصی.";
    case "taxi": return "تاکسی: زمینه زرد و حرف ثابت «ت».";
    case "public_transport": return "عمومی: زمینه زرد و حرف ثابت «ع».";
    case "agricultural": return "کشاورزی: زمینه زرد و حرف ثابت «ک».";
    case "government": return "دولتی: زمینه قرمز با نوشته سفید و حرف ثابت «الف».";
    case "police": return "پلیس: زمینه سبز تیره با نوشته سفید و حرف ثابت «پ».";
    case "military":
      if (alphabet === "ث") return "سپاه: زمینه سبز تیره و حرف «ث».";
      if (alphabet === "ش") return "ارتش: زمینه خاکی و حرف «ش».";
      if (alphabet === "ز") return "وزارت دفاع: زمینه آبی روشن و حرف «ز».";
      if (alphabet === "ف") return "ستاد کل نیروهای مسلح: زمینه آبی روشن و حرف «ف».";
      return "نظامی: رنگ پلاک بر اساس حرف سازمانی انتخاب می‌شود.";
    case "diplomatic": return "دیپلماتیک: نمایش با زمینه آبی تیره؛ مقدار حرف طبق محدودیت فعلی API از حروف فارسی پشتیبانی‌شده انتخاب می‌شود.";
    case "temporary": return "گذر موقت: نمایش سفید با حاشیه قرمز؛ API فعلی حرف واقعی «گ» را نمی‌پذیرد، بنابراین مقدار نامعتبر ارسال نمی‌شود.";
    case "free_zone": return "منطقه آزاد: نمایش سفید با نشانه سبز؛ قالب دقیق هر منطقه در API فعلی به‌صورت مجزا مدل نشده است.";
    case "historical": return "تاریخی: نمایش قهوه‌ای؛ قالب واقعی تاریخی با مدل ثابت فعلی API متفاوت است.";
    default: return "رنگ و ظاهر پلاک بر اساس نوع کاربری انتخاب می‌شود.";
  }
};

const toPersianDigits = (value: string | number) => String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);
const normalizePlateDigits = (value: string) => value
  .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
  .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
const formatPlateInputDigits = (value: string, maxLength: number) =>
  toPersianDigits(normalizePlateDigits(value).replace(/\D/g, "").slice(0, maxLength));

const carPlateDateTimeFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Tehran",
});

const formatDateTime = (value?: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return carPlateDateTimeFormatter.format(date);
};

function PlateRenderer({ plate }: { plate: Pick<CarPlate, "left_digits" | "plate_alphabet" | "right_digits" | "iran_code" | "usage_type"> }) {
  const toneClass = getPlateToneClass(plate.usage_type, plate.plate_alphabet);
  const title = `${plate.left_digits} ${plate.plate_alphabet} ${plate.right_digits} ایران ${plate.iran_code}`;

  return (
    <span
      className={`${plateStyles.realPlate} ${plateStyles.tablePlate} ${toneClass}`}
      role="img"
      aria-label={`پلاک ایران ${title}`}
      title={title}
    >
      <span className={plateStyles.plateBlueStrip} aria-hidden="true">
        <span className={plateStyles.plateFlag}><span /><span /><span /></span>
        <span className={plateStyles.plateCountryMark}><span>I.R.</span><span>IRAN</span></span>
      </span>
      <span className={plateStyles.plateMainValues}>
        <strong className={plateStyles.plateValue}>{toPersianDigits(plate.left_digits)}</strong>
        <strong className={plateStyles.plateValue}>{plate.plate_alphabet}</strong>
        <strong className={plateStyles.plateValue}>{toPersianDigits(plate.right_digits)}</strong>
      </span>
      <span className={plateStyles.plateIranBox} aria-hidden="true">
        <span className={plateStyles.plateIranLabel}>ایران</span>
        <strong className={plateStyles.plateIranValue}>{toPersianDigits(plate.iran_code)}</strong>
      </span>
    </span>
  );
}

const emptyPayload: CarPlatePayload = {
  left_digits: "",
  plate_alphabet: "",
  right_digits: "",
  iran_code: "",
  plate_format: "standard",
  usage_type: "personal",
  vehicle_type: "sedan",
  owner_name: "",
  owner_phone: "",
  color: null,
  brand: null,
  model: null,
  manufacture_year: null,
  description: null,
  is_active: true,
};

export default function CarPlatesPage() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const canWrite = canManageCarPlates(user);
  const canDelete = canDeleteCarPlates(user);

  const gridApiRef = useRef<GridApi<CarPlate> | null>(null);
  const [rows, setRows] = useState<CarPlate[]>([]);
  const [totalRows, setTotalRows] = useState(0);
  const [serverSideRefreshKey, setServerSideRefreshKey] = useState(0);
  const [gridMountKey, setGridMountKey] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CarPlate | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [usageType, setUsageType] = useState<PlateUsageType>("personal");
  const [plateAlphabet, setPlateAlphabet] = useState("");
  const [plateFormat, setPlateFormat] = useState<PlateFormat>("standard");
  const [vehicleType, setVehicleType] = useState<VehicleType>("sedan");

  const fetchRows = useCallback<AGGridServerSideFetch<CarPlate>>(async (request) => {
    const isDerivedRequest = request.purpose === "derived-cache";
    if (!isDerivedRequest) {
      setLoading(true);
      setLoadError(null);
    }
    try {
      const page = await carPlatesApi.listPage({
        skip: request.skip,
        limit: request.limit,
        search: request.quickFilter,
        signal: request.signal,
      });
      if (!isDerivedRequest) {
        setRows(page.items);
        setTotalRows(page.total);
      }
      return { rows: page.items, totalRows: page.total, meta: { totalRowsExact: page.totalKnown } };
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") throw error;
      const message = error instanceof Error ? error.message : "خطا در دریافت پلاک‌ها";
      if (!isDerivedRequest) {
        setLoadError(message);
        toastError(message, "خطا");
      }
      throw error;
    } finally {
      if (!isDerivedRequest && !request.signal?.aborted) setLoading(false);
    }
  }, []);

  const refreshRows = useCallback(async () => {
    setServerSideRefreshKey((current) => current + 1);
  }, []);

  const openCreate = () => {
    if (!canWrite) {
      toastError(adminOnlyMessage, "دسترسی محدود");
      return;
    }
    setEditing(null);
    setUsageType("personal");
    setPlateAlphabet("");
    setPlateFormat("standard");
    setVehicleType("sedan");
    setModalOpen(true);
  };

  const openEdit = useCallback((row: CarPlate) => {
    if (!canWrite) {
      toastError(adminOnlyMessage, "دسترسی محدود");
      return;
    }
    setEditing(row);
    setUsageType(row.usage_type);
    setPlateAlphabet(row.plate_alphabet);
    setPlateFormat(row.plate_format);
    setVehicleType(row.vehicle_type);
    setModalOpen(true);
  }, [canWrite]);

  const handleDelete = useCallback(async (row: CarPlate) => {
    if (!canDelete) {
      toastError(superuserOnlyMessage, "دسترسی محدود");
      return;
    }
    const confirmed = await showAppAlert({
      type: "warning",
      title: "حذف پلاک خودرو",
      message: `پلاک «${row.formatted_plate}» متعلق به ${row.owner_name} حذف شود؟`,
      confirmText: "حذف",
      cancelText: "انصراف",
      showCancel: true,
    });
    if (!confirmed) return;

    try {
      await carPlatesApi.remove(row.id);
      await refreshRows();
      await alertSuccess("پلاک خودرو با موفقیت حذف شد.", "حذف موفق");
    } catch (error) {
      toastApiError(error, "خطا در حذف پلاک");
    }
  }, [canDelete, refreshRows]);

  const columns = useMemo<AGGridColumn<CarPlate>[]>(() => [
    { field: "id", headerName: "شناسه", width: 88, fieldType: "number" },
    {
      field: "formatted_plate",
      headerName: "پلاک خودرو",
      width: 286,
      minWidth: 276,
      cellRenderer: ({ data }) => data ? <PlateRenderer plate={data} /> : null,
    },
    {
      field: "usage_type",
      headerName: "نوع کاربری",
      minWidth: 145,
      valueFormatter: ({ value }) => usageLabels[value as PlateUsageType] ?? String(value ?? "—"),
    },
    {
      field: "vehicle_type",
      headerName: "نوع خودرو",
      minWidth: 145,
      valueFormatter: ({ value }) => vehicleLabels[value as VehicleType] ?? String(value ?? "—"),
    },
    { field: "owner_name", headerName: "نام مالک", minWidth: 160 },
    { field: "owner_phone", headerName: "شماره تماس", minWidth: 150, cellStyle: { direction: "ltr", textAlign: "left" } },
    { field: "brand", headerName: "برند", minWidth: 115, valueFormatter: ({ value }) => String(value || "—") },
    { field: "model", headerName: "مدل", minWidth: 115, valueFormatter: ({ value }) => String(value || "—") },
    { field: "color", headerName: "رنگ", minWidth: 105, valueFormatter: ({ value }) => String(value || "—") },
    {
      field: "manufacture_year",
      headerName: "سال ساخت",
      minWidth: 105,
      fieldType: "number",
      valueFormatter: ({ value }) => value ? Number(value).toLocaleString("fa-IR", { useGrouping: false }) : "—",
    },
    {
      field: "plate_format",
      headerName: "قالب پلاک",
      minWidth: 125,
      valueFormatter: ({ value }) => formatLabels[value as PlateFormat] ?? String(value ?? "—"),
    },
    {
      field: "is_active",
      headerName: "وضعیت",
      minWidth: 105,
      cellRenderer: ({ value }) => (
        <span className={`${styles.badge} ${value ? styles.badgeSuccess : styles.badgeNeutral}`}>
          {value ? "فعال" : "غیرفعال"}
        </span>
      ),
    },
    {
      field: "created_at",
      headerName: "زمان ثبت",
      minWidth: 175,
      fieldType: "jalaliDate",
      valueFormatter: ({ value }) => formatDateTime(String(value ?? "")),
    },
    {
      field: "actions",
      headerName: "عملیات",
      width: 112,
      pinned: "left",
      sortable: false,
      filter: false,
      enableRowGroup: false,
      cellRenderer: ({ data }) => data ? (
        <TableActionGroup>
          {canWrite && <TableActionButton action="edit" onClick={() => openEdit(data)} title="ویرایش" />}
          {canDelete && <TableActionButton action="delete" onClick={() => void handleDelete(data)} title="حذف" />}
          {!canWrite && !canDelete && <span style={{ color: "var(--text-muted)", fontSize: "var(--app-font-size-sm)" }}>فقط مشاهده</span>}
        </TableActionGroup>
      ) : null,
    },
  ], [canDelete, canWrite, handleDelete, openEdit]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canWrite) {
      toastError(adminOnlyMessage, "دسترسی محدود");
      return;
    }
    const form = event.currentTarget;
    const data = new FormData(form);
    const read = (name: string) => String(data.get(name) ?? "").trim();
    const alphabet = read("plate_alphabet");
    if (!alphabets.includes(alphabet)) {
      toastError("حرف پلاک را انتخاب کنید.", "حرف پلاک نامعتبر");
      return;
    }
    const allowed = alphabetsByUsage[usageType];
    if (allowed && !allowed.includes(alphabet)) {
      toastError(`حرف «${alphabet}» برای نوع کاربری «${usageLabels[usageType]}» مجاز نیست.`, "حرف پلاک نامعتبر");
      return;
    }

    const yearValue = read("manufacture_year");
    const payload: CarPlatePayload = {
      left_digits: normalizePlateDigits(read("left_digits")),
      plate_alphabet: alphabet,
      right_digits: normalizePlateDigits(read("right_digits")),
      iran_code: normalizePlateDigits(read("iran_code")),
      plate_format: read("plate_format") as PlateFormat,
      usage_type: usageType,
      vehicle_type: read("vehicle_type") as VehicleType,
      owner_name: read("owner_name"),
      owner_phone: read("owner_phone"),
      color: read("color") || null,
      brand: read("brand") || null,
      model: read("model") || null,
      manufacture_year: yearValue ? Number(yearValue) : null,
      description: read("description") || null,
      is_active: data.get("is_active") === "on",
    };

    setSubmitting(true);
    try {
      if (editing) {
        await carPlatesApi.update(editing.id, payload);
        await refreshRows();
        toastSuccess("اطلاعات پلاک با موفقیت ویرایش شد.", "ویرایش موفق");
      } else {
        await carPlatesApi.create(payload);
        // Rebuild only this grid after create. A normal SSRM purge can keep the
        // previous datasource/store alive, which may leave the just-created row
        // invisible until a full page reload. Remounting the grid guarantees a
        // fresh datasource and a fresh first-page request without reloading the page.
        setGridMountKey((current) => current + 1);
        toastSuccess("پلاک خودرو با موفقیت ثبت شد.", "ثبت موفق");
      }
      setModalOpen(false);
      setEditing(null);
    } catch (error) {
      toastApiError(error, "خطا در ذخیره پلاک");
    } finally {
      setSubmitting(false);
    }
  };

  const initial = editing ?? emptyPayload;
  const availableAlphabets = alphabetsByUsage[usageType] ?? alphabets;
  const plateToneClass = getPlateToneClass(usageType, plateAlphabet);
  const plateRuleDescription = getPlateRuleDescription(usageType, plateAlphabet);

  const handleUsageTypeChange = (value: PlateUsageType) => {
    setUsageType(value);
    const nextAlphabets = alphabetsByUsage[value] ?? alphabets;
    setPlateAlphabet((current) => {
      if (nextAlphabets.length === 1) return nextAlphabets[0];
      return nextAlphabets.includes(current) ? current : "";
    });
    setPlateFormat(preferredFormatByUsage[value] ?? (vehicleType === "motorcycle" ? "motorcycle" : "standard"));
  };

  const handleVehicleTypeChange = (value: VehicleType) => {
    setVehicleType(value);
    if (value === "motorcycle") {
      setPlateFormat("motorcycle");
      return;
    }
    if (plateFormat === "motorcycle") {
      setPlateFormat(preferredFormatByUsage[usageType] ?? "standard");
    }
  };

  return (
    <Layout title="خودروهای مجاز" subtitle="ثبت و مدیریت پلاک‌ها و اطلاعات مالک خودرو">
      <div className={styles.page}>
        <section className={styles.hero}>
          <div className={styles.heroCopy}>
            <span className={styles.heroIcon}><CarFront size={23} /></span>
            <div>
              <h1>مدیریت خودروهای مجاز</h1>
              <p>مدیریت اطلاعات پلاک ایرانی، نوع خودرو و مشخصات مالک</p>
            </div>
          </div>
          <div className={styles.heroActions}>
            <button type="button" className={styles.secondaryButton} onClick={() => void refreshRows()} disabled={loading}>
              <RefreshCw size={16} /> بروزرسانی
            </button>
            {canWrite && <button type="button" className={styles.primaryButton} onClick={openCreate} title="ثبت پلاک جدید">
              <Plus size={17} /> ثبت پلاک جدید
            </button>}
          </div>
        </section>

        <section className={styles.gridCard}>
          <AGGridTable<CarPlate>
            key={`car-plates-grid-${gridMountKey}`}
            data={rows}
            columns={columns}
            loading={loading}
            error={loadError}
            title="خودروهای مجاز"
            description={`${totalRows.toLocaleString("fa-IR")} پلاک فعال`}
            lang="fa"
            withSearch
            withPagination
            pageSize={50}
            rowModelType="serverSide"
            serverSideFetch={fetchRows}
            serverSideOptions={{ pageSize: 50, maxPageSize: 500 }}
            serverSideRefreshKey={serverSideRefreshKey}
            onGridReady={(event) => { gridApiRef.current = event.api; }}
            estimatedRowCount={totalRows}
            cacheBlockSize={50}
            maxBlocksInCache={2}
            pageSizeOptions={[10, 20, 50, 100]}
            withRefresh
            onRefresh={refreshRows}
            withColumnFit
            withSidebar
            withGrouping
            withExcelExport
            withCsvExport
            withStats={false}
            withSelection={false}
            minGridHeight={520}
            rowHeight={54}
            headerHeight={36}
            getRowId={(row) => row.id}
            storageKey="car-plates-grid"
            autoPersistColumnState
            autoRestoreColumnState
            themeMode={isDark ? "dark" : "light"}
            visualDensity="compact"
            designVariant="minimal"
            showGridWhenEmpty
          />
        </section>
      </div>

      {modalOpen && (
      <ManagementModal
          key={editing?.id ?? "create"}
          open={modalOpen}
          title={editing ? buildEditModalTitle("پلاک خودرو", [editing.formatted_plate, editing.owner_name], editing.id) : "ثبت پلاک خودرو"}
          description="اجزای پلاک، نوع کاربری، نوع خودرو و اطلاعات مالک را وارد کنید."
          submitLabel={editing ? "ذخیره تغییرات" : "ثبت پلاک"}
          submitting={submitting}
          onClose={() => {
            if (submitting) return;
            setModalOpen(false);
            setEditing(null);
          }}
          onSubmit={handleSubmit}
          wide
        >
          <div className={`${styles.formGrid} ${styles.formGridThree}`}>
            <div className={styles.field}>
              <label className={styles.required}>نوع کاربری</label>
              <ComboBox<PlateUsageType>
                name="usage_type"
                options={Object.entries(usageLabels).map(([value, label]) => ({ value: value as PlateUsageType, label }))}
                value={usageType}
                onChange={handleUsageTypeChange}
                required
                searchable={false}
                ariaLabel="نوع کاربری پلاک"
              />
            </div>
            <div className={styles.field}>
              <label>قالب پلاک</label>
              <ComboBox<PlateFormat>
                name="plate_format"
                options={Object.entries(formatLabels).map(([value, label]) => ({ value: value as PlateFormat, label }))}
                value={plateFormat}
                onChange={setPlateFormat}
                searchable={false}
                ariaLabel="قالب پلاک"
              />
            </div>
            <div className={styles.field}>
              <label className={styles.required}>نوع خودرو</label>
              <ComboBox<VehicleType>
                name="vehicle_type"
                options={Object.entries(vehicleLabels).map(([value, label]) => ({ value: value as VehicleType, label }))}
                value={vehicleType}
                onChange={handleVehicleTypeChange}
                required
                searchable={false}
                ariaLabel="نوع خودرو"
              />
            </div>

            <section className={plateStyles.plateConfigurator} aria-label="سازنده پلاک ایرانی">
              <div className={plateStyles.plateConfiguratorHeader}>
                <div>
                  <h3 className={plateStyles.plateConfiguratorTitle}>پلاک را مستقیم روی نمونه واقعی وارد کنید</h3>
                  <p className={plateStyles.plateConfiguratorHint}>اعداد و حرف پلاک داخل خود پلاک قرار دارند؛ در ثبت جدید همه خانه‌ها خالی هستند.</p>
                </div>
                <span className={plateStyles.plateRuleBadge}>{usageLabels[usageType]}</span>
              </div>

              <div className={`${plateStyles.realPlate} ${plateToneClass}`}>
                <div className={plateStyles.plateBlueStrip} aria-hidden="true">
                  <span className={plateStyles.plateFlag}><span /><span /><span /></span>
                  <span className={plateStyles.plateCountryMark}><span>I.R.</span><span>IRAN</span></span>
                </div>

                <div className={plateStyles.plateMainInputs}>
                  <input
                    className={plateStyles.plateInput}
                    name="left_digits"
                    inputMode="numeric"
                    pattern="[0-9۰-۹٠-٩]{2}"
                    maxLength={2}
                    defaultValue={toPersianDigits(initial.left_digits)}
                    onInput={(event) => { event.currentTarget.value = formatPlateInputDigits(event.currentTarget.value, 2); }}
                    required
                    aria-label="دو رقم سمت چپ پلاک"
                    autoComplete="off"
                  />
                  <div className={plateStyles.plateAlphabetSlot}>
                    <ComboBox<string>
                      name="plate_alphabet"
                      options={availableAlphabets.map((value) => ({ value, label: value }))}
                      value={plateAlphabet}
                      onChange={setPlateAlphabet}
                      placeholder="حرف"
                      required
                      searchable={false}
                      ariaLabel="حرف پلاک"
                    />
                  </div>
                  <input
                    className={plateStyles.plateInput}
                    name="right_digits"
                    inputMode="numeric"
                    pattern="[0-9۰-۹٠-٩]{3}"
                    maxLength={3}
                    defaultValue={toPersianDigits(initial.right_digits)}
                    onInput={(event) => { event.currentTarget.value = formatPlateInputDigits(event.currentTarget.value, 3); }}
                    required
                    aria-label="سه رقم میانی پلاک"
                    autoComplete="off"
                  />
                </div>

                <div className={plateStyles.plateIranBox}>
                  <span className={plateStyles.plateIranLabel}>ایران</span>
                  <input
                    className={plateStyles.plateIranInput}
                    name="iran_code"
                    inputMode="numeric"
                    pattern="[0-9۰-۹٠-٩]{2}"
                    maxLength={2}
                    defaultValue={toPersianDigits(initial.iran_code)}
                    onInput={(event) => { event.currentTarget.value = formatPlateInputDigits(event.currentTarget.value, 2); }}
                    required
                    aria-label="کد ایران پلاک"
                    autoComplete="off"
                  />
                </div>
              </div>

              <p className={plateStyles.plateRulesNote}>
                <span aria-hidden="true">ⓘ</span>
                <span><strong>قاعده فعال:</strong> {plateRuleDescription}</span>
              </p>
            </section>

            <div className={styles.field}>
              <label className={styles.required}>نام مالک</label>
              <input name="owner_name" minLength={2} maxLength={200} defaultValue={initial.owner_name} required />
            </div>
            <div className={styles.field}>
              <label className={styles.required}>شماره تماس مالک</label>
              <input name="owner_phone" dir="ltr" defaultValue={initial.owner_phone} required placeholder="09121234567" />
              <small>شماره ایرانی با قالب 09... یا +98...</small>
            </div>
            <div className={styles.field}>
              <label>برند</label>
              <input name="brand" maxLength={80} defaultValue={initial.brand ?? ""} />
            </div>
            <div className={styles.field}>
              <label>مدل</label>
              <input name="model" maxLength={80} defaultValue={initial.model ?? ""} />
            </div>
            <div className={styles.field}>
              <label>رنگ</label>
              <input name="color" maxLength={50} defaultValue={initial.color ?? ""} />
            </div>
            <div className={styles.field}>
              <label>سال ساخت</label>
              <input name="manufacture_year" type="number" min={1300} max={1600} defaultValue={initial.manufacture_year ?? ""} />
            </div>
            <div className={`${styles.field} ${styles.fieldFull}`}>
              <label>توضیحات</label>
              <textarea name="description" defaultValue={initial.description ?? ""} />
            </div>
            <label className={styles.checkboxCard}><input name="is_active" type="checkbox" defaultChecked={initial.is_active} /> پلاک فعال است</label>
          </div>
        </ManagementModal>
      )}
    </Layout>
  );
}
