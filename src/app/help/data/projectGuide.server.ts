import fs from "node:fs";
import path from "node:path";
import { helpCategories as curatedCategories, helpQuickLinks as curatedQuickLinks } from "./helpContent";
import type { HelpArticle, HelpCategory, HelpQuickLink, HelpSyncMeta } from "../types";
import { hasAnyPermission } from "../../utils/permissions";
import { canAccessRoute } from "../../utils/routePermissions";

type NavigationItem = {
  path: string;
  label: string;
  group: string;
  requiredAny?: string[];
  requiredAll?: string[];
};

type RouteInfo = {
  route: string;
  routePattern: string;
  filePath: string;
  title: string;
  subtitle?: string;
  capabilities: string[];
  dynamic: boolean;
  redirectTarget?: string;
};

type BuildProjectHelpResult = {
  categories: HelpCategory[];
  quickLinks: HelpQuickLink[];
  syncMeta: HelpSyncMeta;
};

const APP_DIR = path.join(process.cwd(), "src", "app");
const SIDEBAR_FILE = path.join(APP_DIR, "components", "layout", "Sidebar.tsx");

const canViewRequirements = (
  permissions: readonly string[],
  requiredAny?: readonly string[],
  requiredAll?: readonly string[],
) =>
  (!requiredAny?.length || hasAnyPermission({ permissions }, requiredAny))
  && (!requiredAll?.length || requiredAll.every((permission) => hasAnyPermission({ permissions }, [permission])));

const parsePermissionArray = (source: string, key: "requiredAny" | "requiredAll"): string[] | undefined => {
  const match = source.match(new RegExp(`${key}:\\s*\\[([^\\]]*)\\]`));
  if (!match) return undefined;
  const values = Array.from(match[1].matchAll(/["']([^"']+)["']/g), (item) => item[1]);
  return values.length ? values : undefined;
};


const FALLBACK_ROUTE_LABELS: Record<string, string> = {
  "/": "کنترل تردد",
  "/auth/login": "ورود به سامانه",
  "/auth/forgot-password": "بازیابی رمز عبور",
  "/profile": "پروفایل کاربری",
  "/settings": "تنظیمات ظاهر",
  "/general-settings": "تنظیمات عمومی",
  "/help": "مرکز راهنما",
};

const normalizeText = (value: string) =>
  value
    .replace(/\{[^}]+\}/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const stripDecorativeEmoji = (value: string) =>
  value
    .replace(/[\p{Extended_Pictographic}\uFE0F]/gu, "")
    .replace(/\s+/g, " ")
    .trim();

const safeRead = (filePath: string) => {
  try {
    return fs.readFileSync(filePath, "utf8");
  } catch {
    return "";
  }
};

const getPageFiles = (directory: string): string[] => {
  if (!fs.existsSync(directory)) return [];

  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name === "node_modules" || entry.name === ".next" || entry.name.startsWith("_")) return [];
    const absolutePath = path.join(directory, entry.name);
    if (entry.isDirectory()) return getPageFiles(absolutePath);
    return entry.isFile() && entry.name === "page.tsx" ? [absolutePath] : [];
  });
};

const fileToRoutePattern = (filePath: string) => {
  const relativeDirectory = path.relative(APP_DIR, path.dirname(filePath));
  if (!relativeDirectory) return "/";

  const segments = relativeDirectory
    .split(path.sep)
    .filter(Boolean)
    .filter((segment) => !(segment.startsWith("(") && segment.endsWith(")")))
    .filter((segment) => !segment.startsWith("@"));

  return `/${segments.join("/")}`.replace(/\/+/g, "/");
};

const humanizeRoute = (routePattern: string) => {
  if (FALLBACK_ROUTE_LABELS[routePattern]) return FALLBACK_ROUTE_LABELS[routePattern];
  const lastSegment = routePattern.split("/").filter(Boolean).at(-1) ?? "صفحه اصلی";
  if (/^\[.+\]$/.test(lastSegment)) {
    const parent = routePattern.split("/").filter(Boolean).at(-2) ?? "جزئیات";
    return `جزئیات ${parent.replace(/[-_]/g, " ")}`;
  }
  return lastSegment.replace(/[-_]/g, " ");
};

const extractBestLiteral = (source: string, patterns: RegExp[]) => {
  const score = (value: string) => {
    const transientPenalty = /(در حال|بارگذاری|آماده.?سازی|بررسی دسترسی|لطفاً صبر)/.test(value) ? 80 : 0;
    return Math.min(value.length, 70) - transientPenalty;
  };

  for (const pattern of patterns) {
    const flags = pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`;
    const globalPattern = new RegExp(pattern.source, flags);
    const values = Array.from(source.matchAll(globalPattern))
      .map((match) => stripDecorativeEmoji(normalizeText(match[1] ?? "")))
      .filter((value) => value && value.length <= 120);

    if (values.length) {
      return values.sort((first, second) => score(second) - score(first))[0] ?? "";
    }
  }

  return "";
};

const readLocalRouteSource = (pageFilePath: string) => {
  const directory = path.dirname(pageFilePath);
  const pageSource = safeRead(pageFilePath);
  let siblingSource = "";

  try {
    siblingSource = fs.readdirSync(directory, { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name !== "page.tsx" && /\.(?:ts|tsx)$/.test(entry.name))
      .slice(0, 12)
      .map((entry) => safeRead(path.join(directory, entry.name)))
      .join("\n");
  } catch {
    siblingSource = "";
  }

  return { pageSource, combinedSource: `${pageSource}\n${siblingSource}` };
};

const detectCapabilities = (source: string): string[] => {
  const rules: Array<[RegExp, string]> = [
    [/(AGGridTable|AgGridReact|ag-grid)/i, "جدول پیشرفته و داده‌محور"],
    [/(quickSearch|searchTerm|searchQuery|جستجو)/i, "جستجو"],
    [/(filterModel|setFilter|فیلتر)/i, "فیلتر و پالایش داده"],
    [/(handle(Create|Add)|onCreate|create[A-Z]|method\s*:\s*["']POST["'])/i, "ایجاد رکورد"],
    [/(handle(Edit|Update)|onEdit|update[A-Z]|method\s*:\s*["'](?:PUT|PATCH)["'])/i, "ویرایش رکورد"],
    [/(handle(Delete|Remove)|onDelete|delete[A-Z]|method\s*:\s*["']DELETE["'])/i, "حذف رکورد"],
    [/(XLSX|\.xlsx|Excel)/i, "Excel / ورود یا خروج داده"],
    [/(jsPDF|\.pdf|PDF)/i, "خروجی یا نمایش PDF"],
    [/(ImportModal|input[^>]+type=["']file["']|upload[A-Z]|بارگذاری)/i, "بارگذاری یا ورود فایل"],
    [/(WebSocket|EventSource|wss?:\/\/)/i, "داده یا وضعیت بلادرنگ"],
    [/(video|stream|RTSP|HLS|GPU)/i, "ویدئو / استریم"],
    [/(ag-charts|Chart|نمودار)/i, "نمودار و تحلیل بصری"],
    [/(pagination|pageSize|currentPage)/i, "صفحه‌بندی داده"],
    [/(Modal|Dialog)/i, "فرم یا پنجره عملیاتی"],
  ];

  return rules.filter(([pattern]) => pattern.test(source)).map(([, label]) => label).slice(0, 9);
};

const discoverRoutes = (): RouteInfo[] =>
  getPageFiles(APP_DIR)
    .map((filePath) => {
      const { pageSource, combinedSource } = readLocalRouteSource(filePath);
      const routePattern = fileToRoutePattern(filePath);
      const dynamic = /\[[^\]]+\]/.test(routePattern);
      const redirectTarget = pageSource.match(/\bredirect\(\s*["']([^"']+)["']\s*\)/)?.[1];
      const title = extractBestLiteral(combinedSource, [
        /<Layout[\s\S]{0,600}?\btitle\s*=\s*["']([^"']+)["']/i,
        /<h1[^>]*>\s*([^<{][^<]{1,120})<\/h1>/i,
        /<h2[^>]*>\s*([^<{][^<]{1,120})<\/h2>/i,
      ]) || (redirectTarget ? `مسیر انتقالی به ${redirectTarget}` : humanizeRoute(routePattern));
      const subtitle = extractBestLiteral(combinedSource, [
        /<Layout[\s\S]{0,700}?\bsubtitle\s*=\s*["']([^"']+)["']/i,
      ]);

      return {
        route: dynamic ? "" : routePattern,
        routePattern,
        filePath,
        title,
        subtitle: subtitle || (redirectTarget ? `این مسیر به ${redirectTarget} هدایت می‌شود.` : undefined),
        capabilities: redirectTarget ? ["هدایت خودکار به بخش مقصد"] : detectCapabilities(combinedSource),
        dynamic,
        redirectTarget,
      };
    })
    .sort((first, second) => first.routePattern.localeCompare(second.routePattern, "fa"));

const parseNavigation = (): NavigationItem[] => {
  const source = safeRead(SIDEBAR_FILE);
  if (!source) return [];

  const start = source.indexOf("const navGroups: NavGroup[]");
  const end = source.indexOf("const visibleNavGroups", start);
  const navSource = start >= 0 && end > start ? source.slice(start, end) : source;
  const items: NavigationItem[] = [];
  const seen = new Set<string>();

  const groupPattern = /\{\s*label:\s*["']([^"']+)["'][\s\S]*?subItems:\s*\[([\s\S]*?)\]\s*,?\s*\}/g;
  const itemPattern = /\{\s*path:\s*["']([^"']+)["']\s*,\s*label:\s*["']([^"']+)["'][\s\S]*?\}/g;

  for (const groupMatch of navSource.matchAll(groupPattern)) {
    const group = groupMatch[1].trim();
    const body = groupMatch[2];
    for (const itemMatch of body.matchAll(itemPattern)) {
      const itemSource = itemMatch[0];
      const requiredAny = parsePermissionArray(itemSource, "requiredAny");
      const requiredAll = parsePermissionArray(itemSource, "requiredAll");
      const navItem = { path: itemMatch[1], label: itemMatch[2], group, requiredAny, requiredAll };
      items.push(navItem);
      seen.add(navItem.path);
    }
  }

  const fallbackItemPattern = /\{\s*path:\s*["']([^"']+)["']\s*,\s*label:\s*["']([^"']+)["'][\s\S]*?\}/g;
  for (const itemMatch of navSource.matchAll(fallbackItemPattern)) {
    if (seen.has(itemMatch[1])) continue;
    const itemSource = itemMatch[0];
    const requiredAny = parsePermissionArray(itemSource, "requiredAny");
    const requiredAll = parsePermissionArray(itemSource, "requiredAll");
    items.push({ path: itemMatch[1], label: itemMatch[2], group: "منوی اصلی", requiredAny, requiredAll });
    seen.add(itemMatch[1]);
  }

  return items;
};

const routeId = (routePattern: string) => {
  if (routePattern === "/") return "home";
  return routePattern
    .replace(/^\//, "")
    .replace(/[\[\]]/g, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "") || "route";
};

const routeAccess = (item?: NavigationItem) =>
  item?.requiredAll?.length
    ? `نیازمند همه مجوزهای: ${item.requiredAll.join("، ")}`
    : item?.requiredAny?.length
      ? `نیازمند یکی از مجوزهای: ${item.requiredAny.join("، ")}`
      : "کاربر احراز هویت‌شده";

const createRouteArticle = (route: RouteInfo, navItem?: NavigationItem): HelpArticle => {
  const displayTitle = navItem?.label || route.title;
  const group = navItem?.group || "مسیر مستقیم یا وابسته";
  const routeText = route.dynamic ? route.routePattern : route.route;
  const capabilities = route.capabilities.length
    ? route.capabilities
    : ["نمایش محتوای اختصاصی این صفحه"];
  const routeKind = route.redirectTarget
    ? `مسیر انتقالی به ${route.redirectTarget}`
    : route.dynamic
      ? "مسیر پویا/جزئیات؛ با شناسه واقعی باز می‌شود."
      : "مسیر مستقیم و قابل بازشدن.";

  return {
    id: `live-${routeId(route.routePattern)}`,
    title: displayTitle,
    summary: route.subtitle || `راهنمای خودکار صفحه «${displayTitle}» بر اساس ساختار فعلی فرانت‌اند.`,
    keywords: [displayTitle, route.title, group, routeText, ...capabilities],
    route: route.dynamic ? undefined : route.route,
    routeLabel: navItem?.label || route.title,
    access: navItem ? routeAccess(navItem) : "بر اساس مسیر و سطح دسترسی صفحه",
    blocks: [
      {
        type: "paragraph",
        text: route.subtitle
          ? `این صفحه در نسخه فعلی سامانه با عنوان «${route.title}» و توضیح «${route.subtitle}» شناسایی شده است.`
          : `این صفحه از ساختار واقعی پروژه با عنوان «${route.title}» شناسایی شده است.`,
      },
      {
        type: "definitions",
        items: [
          { term: "مسیر", description: routeText },
          { term: "جایگاه", description: group },
          { term: "دسترسی", description: navItem ? routeAccess(navItem) : "این مسیر در منوی اصلی تعریف نشده و ممکن است وابسته به جریان کاری دیگری باشد." },
          { term: "نوع صفحه", description: routeKind },
        ],
      },
      {
        type: "list",
        title: "قابلیت‌های شناسایی‌شده در فرانت",
        items: capabilities,
      },
      {
        type: "callout",
        tone: "success",
        title: "همگام‌سازی خودکار",
        text: "این مطلب از فایل واقعی صفحه و ساختار منوی فرانت تولید می‌شود؛ با اضافه، حذف یا تغییر مسیر و قابلیت‌های صفحه، در build بعدی راهنما نیز به‌روز می‌شود.",
      },
    ],
  };
};

const createOverviewArticle = (routes: RouteInfo[], navigation: NavigationItem[]): HelpArticle => {
  const grouped = new Map<string, NavigationItem[]>();
  for (const item of navigation) {
    const current = grouped.get(item.group) ?? [];
    current.push(item);
    grouped.set(item.group, current);
  }

  const definitions = Array.from(grouped.entries()).map(([group, items]) => ({
    term: group,
    description: items.map((item) => item.label).join("، "),
  }));

  const directCount = routes.filter(
    (route) => route.routePattern !== "/help" && !navigation.some((item) => item.path === route.routePattern),
  ).length;

  return {
    id: "live-project-map",
    title: "نقشه زنده بخش‌های سامانه",
    summary: "نمای خودکار از صفحات واقعی پروژه، گروه‌های منو و مسیرهای مستقیم یا وابسته.",
    keywords: ["نقشه سامانه", "مسیرها", "منو", "داینامیک", "همگام سازی", "صفحات"],
    blocks: [
      {
        type: "paragraph",
        text: `راهنما در این نسخه ${routes.length} مسیر واقعی و ${navigation.length} مسیر موجود در منوی اصلی را شناسایی کرده است. ${directCount} مسیر نیز خارج از سایدبار و به‌صورت مستقیم یا وابسته به یک جریان کاری وجود دارد.`,
      },
      {
        type: "definitions",
        items: definitions.length ? definitions : [{ term: "منوی اصلی", description: "ساختار سایدبار قابل خواندن نبود؛ مسیرها مستقیماً از src/app استخراج شده‌اند." }],
      },
      {
        type: "callout",
        tone: "info",
        title: "بدون تغییر در بک‌اند",
        text: "ساختار راهنما از routeهای Next.js در src/app و عنوان/گروه/سطح دسترسی از Sidebar.tsx خوانده می‌شود. مجوزهای مؤثر کاربر از نشست احراز هویت موجود بررسی می‌شوند؛ بنابراین API یا تغییر جدیدی در بک‌اند لازم نیست.",
      },
    ],
  };
};

const syncCuratedCategories = (
  routes: RouteInfo[],
  navigation: NavigationItem[],
  permissions: readonly string[],
): HelpCategory[] => {
  const existingRoutes = new Set(routes.filter((route) => !route.dynamic).map((route) => route.route));
  const routeInfoByPath = new Map(routes.filter((route) => !route.dynamic).map((route) => [route.route, route]));
  const navByPath = new Map(navigation.map((item) => [item.path, item]));

  return curatedCategories
    .filter((category) => canViewRequirements(permissions, category.requiredAnyPermissions))
    .map((category) => ({
      ...category,
      articles: category.articles
        .filter((article) => canViewRequirements(permissions, article.requiredAnyPermissions))
        .filter((article) => !article.route || !article.route.startsWith("/") || existingRoutes.has(article.route))
        .filter((article) => {
          if (!article.route) return true;
          const navItem = navByPath.get(article.route);
          return !navItem || canViewRequirements(permissions, navItem.requiredAny, navItem.requiredAll);
        })
        .map((article) => {
          if (!article.route) return article;
          const routeInfo = routeInfoByPath.get(article.route);
          const navItem = navByPath.get(article.route);
          if (!routeInfo && !navItem) return article;
          return {
            ...article,
            routeLabel: navItem?.label || routeInfo?.title || article.routeLabel,
            keywords: Array.from(new Set([
              ...article.keywords,
              navItem?.label ?? "",
              navItem?.group ?? "",
              routeInfo?.title ?? "",
              ...(routeInfo?.capabilities ?? []),
            ].filter(Boolean))),
          };
        }),
    }))
    .filter((category) => category.articles.length > 0);
};

export const buildProjectHelp = (permissions: readonly string[] = []): BuildProjectHelpResult => {
  const routes = discoverRoutes();
  const navigation = parseNavigation();
  const visibleNavigation = navigation.filter((item) => canViewRequirements(permissions, item.requiredAny, item.requiredAll));
  const visibleRoutes = routes.filter((route) => canAccessRoute({ permissions }, route.routePattern));
  const routeByPath = new Map(routes.map((route) => [route.routePattern, route]));
  const navigationPaths = new Set(navigation.map((item) => item.path));

  const navigationArticles = visibleNavigation.flatMap((item) => {
    const route = routeByPath.get(item.path);
    return route ? [createRouteArticle(route, item)] : [];
  });

  const directRouteArticles = visibleRoutes
    .filter((route) => route.routePattern !== "/help")
    .filter((route) => !navigationPaths.has(route.routePattern))
    .map((route) => createRouteArticle(route));

  const liveCategory: HelpCategory = {
    id: "live-project-guide",
    title: "راهنمای زنده سامانه",
    description: "مستندات خودکار بر اساس routeها، سایدبار، مجوزهای کاربر فعلی و قابلیت‌های واقعی فرانت‌اند",
    icon: "dashboard",
    articles: [createOverviewArticle(visibleRoutes, visibleNavigation), ...navigationArticles],
  };

  const generatedCategories: HelpCategory[] = [liveCategory];
  if (directRouteArticles.length) {
    generatedCategories.push({
      id: "live-direct-routes",
      title: "صفحات مستقیم و وابسته",
      description: "صفحه‌های مجاز برای کاربر فعلی که route واقعی دارند اما مستقیماً در سایدبار اصلی نمایش داده نمی‌شوند",
      icon: "developer",
      articles: directRouteArticles,
    });
  }

  const syncedCurated = syncCuratedCategories(routes, navigation, permissions);
  const categories = [...generatedCategories, ...syncedCurated];
  const availableArticles = new Set(
    categories.flatMap((category) => category.articles.map((article) => `${category.id}:${article.id}`)),
  );

  const quickLinks: HelpQuickLink[] = [
    { categoryId: "live-project-guide", articleId: "live-project-map", label: "نقشه زنده سامانه" },
    ...curatedQuickLinks.filter((link) => availableArticles.has(`${link.categoryId}:${link.articleId}`)),
  ].slice(0, 7);

  const syncMeta: HelpSyncMeta = {
    totalRoutes: visibleRoutes.length,
    navigationRoutes: navigationArticles.length,
    directRoutes: directRouteArticles.length,
    generatedArticles: navigationArticles.length + directRouteArticles.length + 1,
  };

  return { categories, quickLinks, syncMeta };
};
