import type { ActivityEvent } from "./activity";
import type { Device } from "./device";
import type { Establishment } from "./establishment";
import type { Incident } from "./incident";
import type { DashboardNotification } from "./notification";
import type { Responder } from "./responder";

export type DashboardModule =
  | "dashboard"
  | "live-monitoring"
  | "dispatch"
  | "establishments"
  | "control-panels"
  | "responders"
  | "incidents"
  | "reports"
  | "audit-logs"
  | "settings"
  | "profile";

export type ConnectionStatus =
  | "online"
  | "connecting"
  | "reconnecting"
  | "disconnected"
  | "not-connected";

export interface AdminProfile {
  name: string;
  email: string;
  phone: string;
  role: string;
  station: string;
  badgeNumber: string;
  shift: string;
}

export interface DashboardSettings {
  notifyIncidents: boolean;
  notifyDevices: boolean;
  notifyPower: boolean;
  notifyDispatch: boolean;
  browserNotifications: boolean;
  compactTables: boolean;
  showMapClusters: boolean;
  autoRefreshSeconds: number;
  responseTimeTargetMinutes: number;
}

export interface DashboardState {
  version: number;
  initializedAt: string;
  establishments: Establishment[];
  devices: Device[];
  responders: Responder[];
  incidents: Incident[];
  notifications: DashboardNotification[];
  activities: ActivityEvent[];
  profile: AdminProfile;
  settings: DashboardSettings;
  connectionStatus: ConnectionStatus;
  connectivityHistory: import("./analytics").MonthlyConnectivityPoint[];
}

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

export interface DashboardToast {
  id: number;
  message: string;
  tone: "success" | "info" | "warning" | "critical";
}
