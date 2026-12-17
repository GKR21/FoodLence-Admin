import {
  LayoutDashboard,
  Leaf,
  ShieldCheck,
  FlaskConical,
  History,
  Users,
  Activity,
  ScanSearch,
  MessageSquareWarning,
  ChartNoAxesCombined,
} from "lucide-react";
export const pages = {
  overview: {
    title: "Overview",
    icon: LayoutDashboard,
    description: "Current accounts and completed scans for the selected UTC dates.",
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
  predictions: {
    title: "Prediction monitor",
    icon: ScanSearch,
    description: "Saved scan signals and unmatched ingredients.",
  },
  feedback: {
    title: "User feedback",
    icon: MessageSquareWarning,
    description: "Review user-reported ingredient predictions.",
  },
  ingredients: {
    kb: true,
    title: "Ingredients",
    icon: Leaf,
    description: "Manage ingredient records, aliases and allergen links.",
  },
  allergens: {
    kb: true,
    title: "Allergens",
    icon: ShieldCheck,
    description: "Manage allergen groups and inspect their linked ingredients.",
  },
  additives: {
    kb: true,
    title: "Additives",
    icon: FlaskConical,
    description: "Manage E-numbers, categories and concern levels.",
  },
  history: {
    kb: true,
    title: "Change history",
    icon: History,
    description: "Review knowledge base changes and their authors.",
  },
  quality: {
    title: "Model quality",
    icon: ChartNoAxesCombined,
    description: "Internal OCR benchmark \u00b7 Saved evaluation",
  },
};
