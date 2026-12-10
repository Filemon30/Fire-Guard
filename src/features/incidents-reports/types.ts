export type IncidentStatus =
  | "pending-verification"
  | "confirmed"
  | "acknowledged"
  | "dispatched"
  | "responding"
  | "on-scene"
  | "controlled"
  | "resolved"
  | "false-alarm"
  | "cancelled";

export type IncidentOutcome =
  | "pending"
  | "confirmed"
  | "false-alarm"
  | "cancelled";

export type DetectorType = "smoke" | "heat";

export interface Incident {
  id: string;
  reference: string;
  establishmentId: string;
  establishmentName: string;
  address: string;
  barangay: string;
  floor: string;
  room: string;
  zone: string;
  detectorId: string;
  detectorType: DetectorType;
  detectorLabel: string;
  detectedAt: string;
  acknowledgedAt: string | null;
  verifiedAt: string | null;
  dispatchAt: string | null;
  arrivalAt: string | null;
  controlledAt: string | null;
  resolvedAt: string | null;
  status: IncidentStatus;
  outcome: IncidentOutcome;
  severity: "moderate" | "high" | "critical";
  assignedResponderIds: string[];
  sprinklerActivated: boolean;
  notes: string;
}

export const ACTIVE_INCIDENT_STATUSES: IncidentStatus[] = [
  "pending-verification",
  "confirmed",
  "acknowledged",
  "dispatched",
  "responding",
  "on-scene",
  "controlled",
];

export function isIncidentActive(status: IncidentStatus) {
  return ACTIVE_INCIDENT_STATUSES.includes(status);
}

export interface IncidentActions {
  onOpenIncident: (incidentId: string) => void;
  onAcknowledge: (incidentId: string) => void;
  onVerify: (incidentId: string, outcome: "confirmed" | "false-alarm") => void;
  onAssign: (incidentId: string) => void;
  onAdvance: (incidentId: string) => void;
  onResolve: (incidentId: string) => void;
  onRequestBackup: (incidentId: string) => void;
}
