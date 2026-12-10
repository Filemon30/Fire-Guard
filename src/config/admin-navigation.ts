export type DashboardModule =
  | "dashboard"
  | "live-monitoring"
  | "dispatch"
  | "establishments"
  | "control-panels"
  | "incidents"
  | "reports"
  | "audit-logs"
  | "settings"
  | "profile"
  | "notifications";

export const MODULE_LABELS: Record<DashboardModule, string> = {
  dashboard: "Dashboard",
  "live-monitoring": "Live Monitoring & Map",
  dispatch: "Dispatch Management",
  establishments: "Establishment Owners",
  "control-panels": "Control Panels",
  incidents: "Incidents & Reports",
  reports: "Reports & Analytics",
  "audit-logs": "Audit Logs",
  settings: "Settings",
  profile: "My Profile",
  notifications: "Notifications",
};

export const MODULE_BREADCRUMBS: Record<DashboardModule, string> = {
  dashboard: "Operations overview",
  "live-monitoring": "Live monitoring and map",
  dispatch: "Dispatch management",
  establishments: "Establishment owners",
  "control-panels": "Connected hardware",
  incidents: "Incident records",
  reports: "Reports and analytics",
  "audit-logs": "System activity",
  settings: "Console settings",
  profile: "Administrator profile",
  notifications: "Console notifications",
};

export const MODULE_DESCRIPTIONS: Record<DashboardModule, string> = {
  dashboard:
    "City-wide fire monitoring, active incident response, and connected device health for Valencia City, Bukidnon.",
  "live-monitoring":
    "Operational map of establishments and active incidents across Valencia City.",
  dispatch:
    "Assign available responders, track response progress, and review active dispatch assignments.",
  establishments: "Manage establishment owners and their registered establishments.",
  "control-panels":
    "Control panels, detectors, Wi-Fi telemetry, backup power, and sprinkler controller status.",
  incidents:
    "Active fire incidents and historical records with verification, dispatch, and resolution details.",
  reports:
    "January–December analytics for incidents, response performance, connectivity, and device health.",
  "audit-logs":
    "Chronological record of simulated alerts, dispatch actions, device events, and monitoring changes.",
  settings:
    "Console preferences, notification behavior, map defaults, and simulation controls.",
  profile:
    "Administrator account details and duty information used across the monitoring console.",
  notifications: "Operational alerts and dispatch activity for the monitoring console.",
};

export const MODULE_PATHS: Record<DashboardModule, string> = {
  "dashboard": "/administrator/dashboard",
  "live-monitoring": "/administrator/live-monitoring-map",
  "dispatch": "/administrator/dispatch-management",
  "establishments": "/administrator/establishment-owners",
  "control-panels": "/administrator/control-panels",
  "incidents": "/administrator/incidents-reports",
  "reports": "/administrator/reports-analytics",
  "audit-logs": "/administrator/audit-logs",
  "settings": "/administrator/settings",
  "profile": "/administrator/profile",
  "notifications": "/administrator/notifications",
};

export const LEGACY_ESTABLISHMENTS_PATH = "/administrator/establishments";

const modulesByPath = new Map(
  (Object.keys(MODULE_PATHS) as DashboardModule[]).map((module) => [MODULE_PATHS[module], module]),
);
modulesByPath.set(LEGACY_ESTABLISHMENTS_PATH, "establishments");

export function getAdminModule(pathname: string): DashboardModule {
  const path = pathname.replace(/\/$/, "");
  const exact = modulesByPath.get(path);
  if (exact) return exact;
  for (const [parent, module] of modulesByPath) {
    if (path.startsWith(`${parent}/`)) return module;
  }
  return "dashboard";
}
