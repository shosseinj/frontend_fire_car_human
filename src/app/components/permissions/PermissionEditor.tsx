"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft } from "lucide-react";
import ComboBox from "../ui/ComboBox";
import { fetchPermissionResources } from "../../services/permissionApi";
import type { AccessDefinition, PermissionResource, PermissionScopeType, UserPermissionGrant } from "../../types/permissions";
import {
  enableGlobalGrant,
  getActionGrants,
  normalizeGrants,
  removeActionGrants,
  removeActionScopeType,
  replaceActionScopes,
} from "../../utils/permissionGrants";
import styles from "./PermissionEditor.module.css";

type ScopeType = Exclude<PermissionScopeType, "global">;
type ActionMode = "global" | "restricted";

type Props = {
  definitions: AccessDefinition[];
  grants: UserPermissionGrant[];
  onChange: (grants: UserPermissionGrant[]) => void;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  disabled?: boolean;
  onValidityChange?: (valid: boolean) => void;
};

type ResourceCache = Partial<Record<ScopeType, PermissionResource[]>>;
type LoadingCache = Partial<Record<ScopeType, boolean>>;
type ErrorCache = Partial<Record<ScopeType, string | null>>;

const actionLabels: Record<string, string> = {
  read: "مشاهده",
  create: "ایجاد",
  edit: "ویرایش",
  delete: "حذف",
  manage: "مدیریت",
  system: "سیستمی",
};
const scopeLabels: Record<PermissionScopeType, string> = {
  global: "سراسری",
  building: "ساختمان",
  section: "بخش",
  camera: "دوربین",
};

function buildInitialModes(definitions: AccessDefinition[], grants: UserPermissionGrant[]) {
  const result: Record<string, ActionMode | undefined> = {};
  for (const definition of definitions) {
    for (const action of definition.actions) {
      const actionGrants = getActionGrants(grants, definition.application, action);
      if (actionGrants.some((grant) => grant.scope_type === "global")) result[`${definition.application}.${action}`] = "global";
      else if (actionGrants.length > 0) result[`${definition.application}.${action}`] = "restricted";
    }
  }
  return result;
}

function ResourcePicker({
  scopeType,
  selectedIds,
  resources,
  loading,
  errors,
  ensureResources,
  onChange,
  disabled,
}: {
  scopeType: ScopeType;
  selectedIds: number[];
  resources: ResourceCache;
  loading: LoadingCache;
  errors: ErrorCache;
  ensureResources: (scopeType: ScopeType, force?: boolean) => void;
  onChange: (ids: number[]) => void;
  disabled: boolean;
}) {
  const [search, setSearch] = useState("");
  const [buildingFilter, setBuildingFilter] = useState(0);
  const [sectionFilter, setSectionFilter] = useState(0);

  useEffect(() => {
    ensureResources(scopeType);
    if (scopeType === "section" || scopeType === "camera") ensureResources("building");
    if (scopeType === "camera") ensureResources("section");
  }, [ensureResources, scopeType]);

  const buildings = resources.building ?? [];
  const sections = resources.section ?? [];
  const items = resources[scopeType] ?? [];
  const sectionById = useMemo(() => new Map(sections.map((section) => [section.id, section])), [sections]);
  const visibleSections = useMemo(
    () => sections.filter((section) => buildingFilter === 0 || section.buildingId === buildingFilter),
    [buildingFilter, sections],
  );
  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("fa-IR");
    return items.filter((item) => {
      if (query && !item.name.toLocaleLowerCase("fa-IR").includes(query) && !String(item.id).includes(query)) return false;
      if (scopeType === "section" && buildingFilter > 0 && item.buildingId !== buildingFilter) return false;
      if (scopeType === "camera") {
        if (sectionFilter > 0 && item.sectionId !== sectionFilter) return false;
        if (buildingFilter > 0) {
          const parentSection = item.sectionId ? sectionById.get(item.sectionId) : undefined;
          if (parentSection?.buildingId !== buildingFilter) return false;
        }
      }
      return true;
    });
  }, [buildingFilter, items, scopeType, search, sectionById, sectionFilter]);
  const selected = useMemo(() => new Set(selectedIds), [selectedIds]);

  const toggle = (id: number) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onChange([...next].sort((a, b) => a - b));
  };

  return (
    <div className={styles.resourcePicker}>
      {scopeType !== "building" ? (
        <div className={styles.filters}>
          <ComboBox<number>
            options={[{ value: 0, label: "همه ساختمان‌ها" }, ...buildings.map((item) => ({ value: item.id, label: item.name }))]}
            value={buildingFilter}
            onChange={(value) => { setBuildingFilter(value); if (scopeType === "camera") setSectionFilter(0); }}
            disabled={disabled || Boolean(loading.building)}
            loading={Boolean(loading.building)}
            searchable
            ariaLabel="فیلتر ساختمان"
          />
          {scopeType === "camera" ? (
            <ComboBox<number>
              options={[{ value: 0, label: "همه بخش‌ها" }, ...visibleSections.map((item) => ({ value: item.id, label: item.name }))]}
              value={sectionFilter}
              onChange={setSectionFilter}
              disabled={disabled || Boolean(loading.section)}
              loading={Boolean(loading.section)}
              searchable
              ariaLabel="فیلتر بخش"
            />
          ) : <div />}
        </div>
      ) : null}

      <input className={styles.searchInput} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="جستجوی منبع..." disabled={disabled} aria-label="جستجوی منابع دسترسی" />

      {loading[scopeType] ? (
        <div className={styles.resourceState}>در حال بارگذاری منابع...</div>
      ) : errors[scopeType] ? (
        <div className={styles.resourceState}>
          <div>{errors[scopeType]}</div>
          <button type="button" className={styles.retryButton} onClick={() => ensureResources(scopeType, true)}>تلاش مجدد</button>
        </div>
      ) : filtered.length === 0 ? (
        <div className={styles.resourceState}>منبعی برای انتخاب پیدا نشد.</div>
      ) : (
        <div className={styles.resourceList} role="group" aria-label="منابع قابل انتخاب">
          {filtered.map((item) => (
            <label key={item.id} className={styles.resourceOption}>
              <span className={styles.resourceOptionMain}>
                <input type="checkbox" checked={selected.has(item.id)} onChange={() => toggle(item.id)} disabled={disabled} />
                <span className={styles.resourceName}>{item.name}</span>
              </span>
              <span className={styles.resourceId}>#{item.id}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

function ActionRow({
  definition,
  action,
  grants,
  mode,
  setMode,
  onChange,
  resources,
  resourceLoading,
  resourceErrors,
  ensureResources,
  disabled,
}: {
  definition: AccessDefinition;
  action: string;
  grants: UserPermissionGrant[];
  mode: ActionMode | undefined;
  setMode: (mode: ActionMode | undefined) => void;
  onChange: (grants: UserPermissionGrant[]) => void;
  resources: ResourceCache;
  resourceLoading: LoadingCache;
  resourceErrors: ErrorCache;
  ensureResources: (scopeType: ScopeType, force?: boolean) => void;
  disabled: boolean;
}) {
  const actionGrants = useMemo(() => getActionGrants(grants, definition.application, action), [action, definition.application, grants]);
  const restrictedScopeTypes = definition.scope_types.filter((scope): scope is ScopeType => scope !== "global");
  const firstExistingRestricted = actionGrants.find((grant) => grant.scope_type !== "global")?.scope_type as ScopeType | undefined;
  const [scopeType, setScopeType] = useState<ScopeType>(firstExistingRestricted ?? restrictedScopeTypes[0] ?? "building");
  const hasGlobal = actionGrants.some((grant) => grant.scope_type === "global");
  const enabled = Boolean(mode) || actionGrants.length > 0;
  const effectiveMode: ActionMode | undefined = mode ?? (hasGlobal ? "global" : actionGrants.length ? "restricted" : undefined);

  const toggleEnabled = () => {
    if (enabled) {
      setMode(undefined);
      onChange(removeActionGrants(grants, definition.application, action));
    } else if (definition.scope_types.includes("global")) {
      setMode("global");
      onChange(enableGlobalGrant(grants, definition.application, action));
    } else {
      setMode("restricted");
    }
  };
  const switchMode = (next: ActionMode) => {
    if (next === effectiveMode) return;
    setMode(next);
    onChange(next === "global" ? enableGlobalGrant(grants, definition.application, action) : removeActionGrants(grants, definition.application, action));
  };
  const selectedIds = actionGrants.filter((grant) => grant.scope_type === scopeType).map((grant) => grant.scope_id);
  const groups = restrictedScopeTypes.map((type) => ({ type, count: actionGrants.filter((grant) => grant.scope_type === type).length })).filter((item) => item.count > 0);
  const summary = !enabled ? "بدون دسترسی" : effectiveMode === "global" ? "سراسری" : actionGrants.length ? `${actionGrants.length} محدوده انتخاب شده` : "انتخاب محدوده الزامی است";

  return (
    <div className={styles.actionRow}>
      <div className={styles.actionTop}>
        <div className={styles.actionIdentity}>
          <button type="button" role="switch" aria-checked={enabled} className={styles.switchButton} data-checked={enabled ? "true" : "false"} onClick={toggleEnabled} disabled={disabled} aria-label={`${actionLabels[action] ?? action} ${enabled ? "فعال" : "غیرفعال"}`}>
            <span className={styles.switchKnob} />
          </button>
          <div><div className={styles.actionLabel}>{actionLabels[action] ?? action}</div><div className={styles.actionCode}>{definition.application}.{action}</div></div>
        </div>
        <div className={styles.actionSummary}>{summary}</div>
      </div>

      {enabled ? (
        <div className={styles.scopePanel}>
          {definition.scope_types.length === 1 && definition.scope_types[0] === "global" ? (
            <div className={styles.scopeStatic}>محدوده: سراسری</div>
          ) : (
            <>
              {definition.scope_types.includes("global") ? (
                <div className={styles.segmented} role="group" aria-label="محدوده دسترسی">
                  <button type="button" className={styles.segmentButton} data-active={effectiveMode === "global" ? "true" : "false"} onClick={() => switchMode("global")} disabled={disabled}>کل سامانه / سراسری</button>
                  <button type="button" className={styles.segmentButton} data-active={effectiveMode === "restricted" ? "true" : "false"} onClick={() => switchMode("restricted")} disabled={disabled}>محدود به منابع مشخص</button>
                </div>
              ) : null}
              {effectiveMode === "restricted" ? (
                <div className={styles.restricted}>
                  {groups.length ? <div className={styles.scopeGroups}>{groups.map(({ type, count }) => <span key={type} className={styles.scopeGroup}>{scopeLabels[type]}: {count}<button type="button" className={styles.scopeChipButton} onClick={() => onChange(removeActionScopeType(grants, definition.application, action, type))} disabled={disabled} aria-label={`حذف محدوده ${scopeLabels[type]}`}>×</button></span>)}</div> : null}
                  <div className={styles.scopePickerHeader}>
                    <label className={styles.scopePickerLabel}><span>نوع محدوده</span><ComboBox<ScopeType> options={restrictedScopeTypes.map((type) => ({ value: type, label: scopeLabels[type] }))} value={scopeType} onChange={setScopeType} disabled={disabled || restrictedScopeTypes.length < 2} searchable={false} ariaLabel="نوع محدوده دسترسی" /></label>
                    <div className={styles.scopePickerLabel}><span>منابع</span><span className={styles.scopeHint}>می‌توانید از چند نوع محدوده برای یک عملیات استفاده کنید.</span></div>
                  </div>
                  <ResourcePicker scopeType={scopeType} selectedIds={selectedIds} resources={resources} loading={resourceLoading} errors={resourceErrors} ensureResources={ensureResources} onChange={(ids) => onChange(replaceActionScopes(grants, definition.application, action, scopeType, ids))} disabled={disabled} />
                  {actionGrants.length === 0 ? <div className={styles.pendingWarning}>برای فعال ماندن این عملیات، حداقل یک منبع انتخاب کنید.</div> : null}
                </div>
              ) : null}
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}

export default function PermissionEditor({ definitions, grants, onChange, loading = false, error = null, onRetry, disabled = false, onValidityChange }: Props) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [modes, setModes] = useState<Record<string, ActionMode | undefined>>(() => buildInitialModes(definitions, grants));
  const [resources, setResources] = useState<ResourceCache>({});
  const [resourceLoading, setResourceLoading] = useState<LoadingCache>({});
  const [resourceErrors, setResourceErrors] = useState<ErrorCache>({});
  const controllers = useRef<Partial<Record<ScopeType, AbortController>>>({});

  useEffect(() => () => { Object.values(controllers.current).forEach((controller) => controller?.abort()); }, []);

  const ensureResources = useCallback((scopeType: ScopeType, force = false) => {
    if (resources[scopeType] || resourceLoading[scopeType] || (!force && resourceErrors[scopeType])) return;
    controllers.current[scopeType]?.abort();
    const controller = new AbortController();
    controllers.current[scopeType] = controller;
    setResourceLoading((current) => ({ ...current, [scopeType]: true }));
    setResourceErrors((current) => ({ ...current, [scopeType]: null }));
    void fetchPermissionResources(scopeType, controller.signal)
      .then((items) => { if (!controller.signal.aborted) setResources((current) => ({ ...current, [scopeType]: items })); })
      .catch((loadError: unknown) => { if (!controller.signal.aborted) setResourceErrors((current) => ({ ...current, [scopeType]: loadError instanceof Error ? loadError.message : "خطا در دریافت منابع" })); })
      .finally(() => { if (!controller.signal.aborted) setResourceLoading((current) => ({ ...current, [scopeType]: false })); });
  }, [resourceErrors, resourceLoading, resources]);

  const normalized = useMemo(() => normalizeGrants(grants, definitions), [definitions, grants]);
  const activeApplications = useMemo(() => new Set(normalized.map((grant) => grant.application)).size, [normalized]);
  const pendingRestrictedActions = useMemo(() => Object.entries(modes).filter(([key, mode]) => {
    if (mode !== "restricted") return false;
    const splitAt = key.lastIndexOf(".");
    return getActionGrants(normalized, key.slice(0, splitAt), key.slice(splitAt + 1)).length === 0;
  }).length, [modes, normalized]);

  useEffect(() => { onValidityChange?.(pendingRestrictedActions === 0); }, [onValidityChange, pendingRestrictedActions]);

  if (loading) return <div className={styles.stateCard}><span className={styles.spinner} /><span>در حال دریافت ساختار دسترسی‌ها...</span></div>;
  if (error) return <div className={styles.stateCard}><strong>دریافت دسترسی‌ها با خطا مواجه شد.</strong><span>{error}</span>{onRetry ? <button type="button" className={styles.retryButton} onClick={onRetry}>تلاش مجدد</button> : null}</div>;
  if (!definitions.length) return <div className={styles.stateCard}>تعریف دسترسی‌ای از سرور دریافت نشد.</div>;

  const setMode = (application: string, action: string, mode: ActionMode | undefined) => setModes((current) => ({ ...current, [`${application}.${action}`]: mode }));

  return (
    <div className={styles.editor}>
      <div className={styles.hero}>
        <div className={styles.heroCopy}><h3 className={styles.heroTitle}>دسترسی‌های کاربر</h3><p className={styles.heroText}>مشخص کنید این کاربر در هر بخش از سامانه چه عملیاتی را و در چه محدوده‌ای می‌تواند انجام دهد.</p></div>
        <div className={styles.summary}><span className={styles.summaryChip}>{normalized.length} دسترسی انتخاب شده</span><span className={styles.summaryChip}>{activeApplications} بخش فعال</span>{pendingRestrictedActions ? <span className={styles.summaryChip}>{pendingRestrictedActions} محدوده ناقص</span> : null}<button type="button" className={styles.clearAll} onClick={() => { setModes({}); onChange([]); }} disabled={disabled || (!normalized.length && !Object.values(modes).some(Boolean))}>پاک کردن همه</button></div>
      </div>

      <div className={styles.cards}>
        {definitions.map((definition, index) => {
          const isExpanded = expanded[definition.application] ?? index === 0;
          const activeActions = definition.actions.filter((action) => Boolean(modes[`${definition.application}.${action}`]) || grants.some((grant) => grant.application === definition.application && grant.action === action));
          const selectAll = () => {
            let next = grants;
            for (const action of definition.actions) {
              if (definition.scope_types.includes("global")) { next = enableGlobalGrant(next, definition.application, action); setMode(definition.application, action, "global"); }
              else setMode(definition.application, action, "restricted");
            }
            onChange(normalizeGrants(next, definitions));
          };
          const clearApplication = () => {
            let next = grants;
            for (const action of definition.actions) { next = removeActionGrants(next, definition.application, action); setMode(definition.application, action, undefined); }
            onChange(normalizeGrants(next, definitions));
          };
          return (
            <section key={definition.application} className={styles.card}>
              <button type="button" className={styles.cardHeader} onClick={() => setExpanded((current) => ({ ...current, [definition.application]: !isExpanded }))} aria-expanded={isExpanded}>
                <span className={styles.cardIdentity}><ChevronLeft className={`${styles.chevron} ${isExpanded ? styles.chevronOpen : ""}`} size={18} aria-hidden="true" /><span className={styles.cardTitleWrap}><span className={styles.cardTitle}>{definition.title}</span><span className={styles.cardTechnical}>{definition.application}</span></span></span>
                <span className={styles.cardMeta}><span className={styles.countBadge}>{activeActions.length} از {definition.actions.length} عملیات</span></span>
              </button>
              {isExpanded ? <div className={styles.cardBody}><div className={styles.cardToolbar}><button type="button" className={styles.smallButton} onClick={selectAll} disabled={disabled}>انتخاب همه عملیات</button><button type="button" className={styles.smallButton} onClick={clearApplication} disabled={disabled || !activeActions.length}>پاک کردن بخش</button></div><div className={styles.actions}>{definition.actions.map((action) => <ActionRow key={action} definition={definition} action={action} grants={grants} mode={modes[`${definition.application}.${action}`]} setMode={(mode) => setMode(definition.application, action, mode)} onChange={(next) => onChange(normalizeGrants(next, definitions))} resources={resources} resourceLoading={resourceLoading} resourceErrors={resourceErrors} ensureResources={ensureResources} disabled={disabled} />)}</div></div> : null}
            </section>
          );
        })}
      </div>
    </div>
  );
}
