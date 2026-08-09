export type HelpRequiredRole = "user" | "admin" | "superadmin";

export type HelpIconName =
  | "rocket"
  | "login"
  | "dashboard"
  | "video"
  | "logs"
  | "personnel"
  | "locations"
  | "camera"
  | "attendance"
  | "requests"
  | "users"
  | "settings"
  | "table"
  | "import"
  | "developer"
  | "troubleshooting"
  | "faq"
  | "glossary";

export type HelpBlock =
  | {
      type: "paragraph";
      text: string;
    }
  | {
      type: "list" | "steps";
      title?: string;
      items: string[];
    }
  | {
      type: "callout";
      tone: "info" | "success" | "warning";
      title: string;
      text: string;
    }
  | {
      type: "definitions";
      items: Array<{
        term: string;
        description: string;
      }>;
    };

export type HelpArticle = {
  id: string;
  requiredRole?: HelpRequiredRole;
  title: string;
  summary: string;
  keywords: string[];
  route?: string;
  routeLabel?: string;
  access?: string;
  blocks: HelpBlock[];
};

export type HelpCategory = {
  id: string;
  requiredRole?: HelpRequiredRole;
  title: string;
  description: string;
  icon: HelpIconName;
  articles: HelpArticle[];
};

export type HelpSearchResult = {
  category: HelpCategory;
  article: HelpArticle;
  score: number;
};

export type HelpQuickLink = {
  categoryId: string;
  articleId: string;
  label: string;
};

export type HelpSyncMeta = {
  totalRoutes: number;
  navigationRoutes: number;
  directRoutes: number;
  generatedArticles: number;
};
