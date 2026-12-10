import type { IncidentStatus } from "@/features/incidents-reports/types";

export interface DispatchAssignment {
  id: string;
  incidentId: string;
  incidentReference: string;
  establishmentName: string;
  responderId: string;
  responderName: string;
  team: string;
  assignedAt: string;
  status: IncidentStatus;
}
