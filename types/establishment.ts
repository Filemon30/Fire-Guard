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

export interface Room {
  id: string;
  floorId: string;
  number: string;
  name: string;
  zone: string;
}

export interface Floor {
  id: string;
  level: number;
  label: string;
  rooms: Room[];
}

export interface Establishment {
  id: string;
  name: string;
  owner: string;
  contactNumber: string;
  address: string;
  barangay: Barangay;
  city: "Valencia City";
  province: "Bukidnon";
  latitude: number;
  longitude: number;
  floors: Floor[];
  registeredAt: string;
  type:
    | "Commercial"
    | "Residential"
    | "Industrial"
    | "Institutional"
    | "Hospitality"
    | "Public";
}

export interface EstablishmentRuntime extends Establishment {
  monitoringStatus: EstablishmentMonitoringStatus;
  panelId: string | null;
  panels: number;
  smokeDetectors: number;
  heatDetectors: number;
  activeIncidentId: string | null;
  pendingIncidentId: string | null;
  lastHeartbeat: string | null;
  statusNote: string;
}

export interface BfpStation {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  contactNumber: string;
}
