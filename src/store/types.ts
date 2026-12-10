import type { DashboardSettings } from "@/features/settings/types";
import type { AdminProfile } from "@/features/profile/types";
import type { ActivityEvent } from "@/features/audit-logs/types";
import type { Device } from "@/features/control-panels/types";
import type { Establishment } from "@/features/establishments/types";
import type { InstallationRecord } from "@/features/establishments/types";
import type { RegisteredOwner } from "@/features/establishments/registration-types";
import type { Incident } from "@/features/incidents-reports/types";
import type { DashboardNotification } from "@/features/notifications/types";
import type { Responder } from "@/features/fire-responders/types";

export type ConnectionStatus =
  | "online"
  | "connecting"
  | "reconnecting"
  | "disconnected"
  | "not-connected";

export interface DashboardState {
  version: number;
  initializedAt: string;
  establishments: Establishment[];
  owners?: RegisteredOwner[];
  installationRecords?: InstallationRecord[];
  spareDevices?: Device[];
  devices: Device[];
  responders: Responder[];
  incidents: Incident[];
  notifications: DashboardNotification[];
  activities: ActivityEvent[];
  profile: AdminProfile;
  settings: DashboardSettings;
  connectionStatus: ConnectionStatus;
  connectivityHistory: import("@/features/reports-analytics/types").MonthlyConnectivityPoint[];
}

export interface DashboardToast {
  id: number;
  message: string;
  tone: "success" | "info" | "warning" | "critical";
}
