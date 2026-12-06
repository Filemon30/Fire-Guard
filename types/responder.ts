export type ResponderStatus =
  | "available"
  | "dispatched"
  | "responding"
  | "on-scene"
  | "on-duty"
  | "off-duty";

export interface Responder {
  id: string;
  name: string;
  rank: string;
  role: string;
  team: string;
  station: string;
  contactNumber: string;
  status: ResponderStatus;
  assignedIncidentId: string | null;
  latitude: number;
  longitude: number;
  shift: string;
}

export interface ResponderOverview {
  total: number;
  onDuty: number;
  available: number;
  dispatched: number;
  responding: number;
  onScene: number;
  offDuty: number;
  pendingBackupRequests: number;
}
