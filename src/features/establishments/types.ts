import type { FloorPlan, InstallationStatus, RegistrationRecord } from "./registration-types";

export type Barangay =
  | "Poblacion"
  | "Bagontaas"
  | "Batangan"
  | "Lumbo"
  | "Mailag"
  | "Sinayawan"
  | "Sugod"
  | "Lurugan"
  | "San Carlos"
  | "Tongantongan";

export type EstablishmentMonitoringStatus =
  | "normal"
  | "warning"
  | "critical"
  | "offline";

export type EstablishmentLayoutStatus =
  | "not-configured"
  | "incomplete"
  | "configured";

/**
 * Installation completion is independent from the operational health of the
 * assigned hardware. A panel can be installed and still be offline.
 */
export type InstallationCompletionStatus =
  | "installed"
  | "partially-installed"
  | "not-installed";

export interface Room {
  id: string;
  floorId: string;
  number: string;
  name: string;
  zone: string;
  type?: string;
  description?: string;
}

export interface Floor {
  id: string;
  /** Sequential level used for sorting and device placement. */
  level: number;
  /** Floor number or identifier entered by the administrator. */
  number?: string;
  label: string;
  rooms: Room[];
  description?: string;
  plan?: FloorPlan;
}

export interface Establishment {
  id: string;
  name: string;
  owner: string;
  contactNumber: string;
  address: string;
  barangay: string;
  city: string;
  province: string;
  latitude: number;
  longitude: number;
  floors: Floor[];
  registeredAt: string;
  registration?: RegistrationRecord;
  /** Last time floors, rooms, or floor plans changed, when available. */
  layoutUpdatedAt?: string;
  description?: string;
  type:
    | "Commercial"
    | "Residential"
    | "Industrial"
    | "Institutional"
    | "Hospitality"
    | "Public"
    | "Other";
}

export interface EstablishmentRuntime extends Establishment {
  monitoringStatus: EstablishmentMonitoringStatus;
  installationStatus: InstallationStatus;
  installationState: InstallationCompletionStatus;
  layoutStatus: EstablishmentLayoutStatus;
  layoutUpdatedAt?: string;
  panelId: string | null;
  panels: number;
  smokeDetectors: number;
  heatDetectors: number;
  activeIncidentId: string | null;
  pendingIncidentId: string | null;
  lastHeartbeat: string | null;
  statusNote: string;
}

/**
 * Physical installation progress is recorded separately from device
 * registration and from operational health.
 */
export interface InstallationRecord {
  id: string;
  establishmentId: string;
  panelInstalled: boolean;
  sensorsRequired: number;
  sensorsInstalled: number;
  updatedAt: string;
}
