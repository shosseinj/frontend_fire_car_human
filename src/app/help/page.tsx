import HelpCenterClient from "./HelpCenterClient";
import { getCurrentHelpRole } from "./data/access.server";
import { buildProjectHelp } from "./data/projectGuide.server";

export default async function HelpPage() {
  const role = await getCurrentHelpRole();
  const { categories, quickLinks, syncMeta } = buildProjectHelp(role);

  return (
    <HelpCenterClient
      categories={categories}
      quickLinks={quickLinks}
      syncMeta={syncMeta}
    />
  );
}
