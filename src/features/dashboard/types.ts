import type { DashboardModule } from "@/config/admin-navigation";

export interface SummaryCard {
  id: string;
  label: string;
  value: number;
  support: string;
  tone: "blue" | "violet" | "cyan" | "red" | "green" | "gray" | "amber" | "teal";
  statusLabel: string;
  targetModule: DashboardModule;
  icon:
    | "building"
    | "panel"
    | "detector"
    | "incident"
    | "online"
    | "offline"
    | "responder"
    | "resolved";
}
