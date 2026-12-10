import type { DashboardState } from "@/store/types";
import type { DashboardModule } from "@/config/admin-navigation";
import type { EstablishmentRuntime } from "@/features/establishments/types";

export interface MonitoringMapProps {
  state: DashboardState;
  runtime: EstablishmentRuntime[];
  initialEstablishmentId?: string;
  onOpenIncident: (incidentId: string) => void;
  onAcknowledgeIncident: (incidentId: string) => void;
  onVerifyIncident: (incidentId: string, outcome: "confirmed" | "false-alarm") => void;
  onAssignResponders: (incidentId: string) => void;
  onNavigateModule: (module: DashboardModule) => void;
  onHeartbeatSweep: () => void;
}

export type MapLayer = "establishments" | "incidents";

export interface MapMarker {
  id: string;
  layer: MapLayer;
  entityId: string;
  incidentId: string | null;
  latitude: number;
  longitude: number;
  title: string;
  subtitle: string;
  tone: "normal" | "warning" | "critical" | "offline";
  label: string;
}

export const incidentFilterOptions = [
  "pending-verification",
  "confirmed",
  "acknowledged",
  "dispatched",
  "responding",
  "on-scene",
  "controlled",
] as const;

export type IncidentFilter = "all" | (typeof incidentFilterOptions)[number];
export type DeviceFilter = "all" | "online" | "offline" | "warning";
export type StatusFilter = "active-incidents" | "warning" | "normal";
