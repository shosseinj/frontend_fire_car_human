import HelpCenterClient from "./HelpCenterClient";
import { getCurrentHelpPermissions } from "./data/access.server";
import { buildProjectHelp } from "./data/projectGuide.server";

export default async function HelpPage() {
  const permissions = await getCurrentHelpPermissions();
  const { categories, quickLinks, syncMeta } = buildProjectHelp(permissions);

  return (
    <HelpCenterClient
      categories={categories}
      quickLinks={quickLinks}
      syncMeta={syncMeta}
    />
  );
}
