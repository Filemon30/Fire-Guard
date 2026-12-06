import type { DashboardModule } from "@/types/dashboard";

export const MODULE_LABELS: Record<DashboardModule, string> = {
  dashboard: "Dashboard",
  "live-monitoring": "Live Monitoring & Map",
  dispatch: "Dispatch Management",
  establishments: "Establishments",
  "control-panels": "Control Panels",
  responders: "Fire Responders & Officers",
  incidents: "Incidents & Reports",
  reports: "Reports & Analytics",
  "audit-logs": "Audit Logs",
  settings: "Settings",
  profile: "My Profile",
};

export const MODULE_BREADCRUMBS: Record<DashboardModule, string> = {
  dashboard: "Operations overview",
  "live-monitoring": "Live monitoring and map",
  dispatch: "Dispatch management",
  establishments: "Establishment registry",
  "control-panels": "Connected hardware",
  responders: "Responder roster",
  incidents: "Incident records",
  reports: "Reports and analytics",
  "audit-logs": "System activity",
  settings: "Console settings",
  profile: "Administrator profile",
};

export const MODULE_DESCRIPTIONS: Record<DashboardModule, string> = {
  dashboard:
    "City-wide fire monitoring, active incident response, and connected device health for Valencia City, Bukidnon.",
  "live-monitoring":
    "Operational map of establishments, active incidents, responders, and the BFP Valencia City station.",
  dispatch:
    "Assign available responders, track response progress, and review active dispatch assignments.",
  establishments:
    "Registered establishments, floor inventory, monitoring state, and connected hardware.",
  "control-panels":
    "Control panels, detectors, Wi-Fi telemetry, backup power, and sprinkler controller status.",
  responders:
    "Fire responders and officers, shift availability, current assignments, and dispatch readiness.",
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
};
