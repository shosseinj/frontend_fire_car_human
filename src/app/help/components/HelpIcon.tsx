import {
  BookOpen,
  Bug,
  Camera,
  CircleHelp,
  Code2,
  FileSpreadsheet,
  Gauge,
  KeyRound,
  LayoutDashboard,
  ListChecks,
  MapPinned,
  MonitorPlay,
  Rocket,
  Settings2,
  TableProperties,
  Users,
  UserRoundCog,
  Video,
} from "lucide-react";
import type { HelpIconName } from "../types";

type HelpIconProps = {
  name: HelpIconName;
  size?: number;
  strokeWidth?: number;
};

export default function HelpIcon({
  name,
  size = 20,
  strokeWidth = 1.8,
}: HelpIconProps) {
  const props = { size, strokeWidth, "aria-hidden": true } as const;

  switch (name) {
    case "rocket":
      return <Rocket {...props} />;
    case "login":
      return <KeyRound {...props} />;
    case "dashboard":
      return <LayoutDashboard {...props} />;
    case "video":
      return <Video {...props} />;
    case "logs":
      return <ListChecks {...props} />;
    case "personnel":
      return <Users {...props} />;
    case "locations":
      return <MapPinned {...props} />;
    case "camera":
      return <Camera {...props} />;
    case "attendance":
      return <Gauge {...props} />;
    case "requests":
      return <FileSpreadsheet {...props} />;
    case "users":
      return <UserRoundCog {...props} />;
    case "settings":
      return <Settings2 {...props} />;
    case "table":
      return <TableProperties {...props} />;
    case "import":
      return <FileSpreadsheet {...props} />;
    case "developer":
      return <Code2 {...props} />;
    case "troubleshooting":
      return <Bug {...props} />;
    case "faq":
      return <CircleHelp {...props} />;
    case "glossary":
      return <BookOpen {...props} />;
    default:
      return <MonitorPlay {...props} />;
  }
}
