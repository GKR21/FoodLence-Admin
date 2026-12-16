import {
  LayoutDashboard,
  Users,
  Activity,
  ChartNoAxesCombined,
} from "lucide-react";
export const pages = {
  overview: {
    title: "Overview",
    icon: LayoutDashboard,
    description: "Account and scan performance at a glance.",
  },
  users: {
    title: "Users",
    icon: Users,
    description: "Search registered accounts and check access status.",
  },
  scans: {
    title: "Scan activity",
    icon: Activity,
    description: "Explore scan volume and safety results by day.",
  },
  quality: {
    title: "Model quality",
    icon: ChartNoAxesCombined,
    description: "Internal OCR benchmark \u00b7 Saved evaluation",
  },
};
