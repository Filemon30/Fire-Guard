import {
  isIncidentActive,
  type Incident,
  type IncidentStatus,
} from "@/features/incidents-reports/types";
import type { DashboardState } from "@/store/types";


export function getIncidentById(incidents: Incident[], id: string | null) {
  if (!id) return null;
  return incidents.find((incident) => incident.id === id) ?? null;
}

export function getIncidentProgressAction(incident: Incident): {
  status: IncidentStatus;
  label: string;
} | null {
  switch (incident.status) {
    case "dispatched":
      return { status: "responding", label: "Mark responding" };
    case "responding":
      return { status: "on-scene", label: "Mark on scene" };
    case "on-scene":
      return { status: "controlled", label: "Mark fire controlled" };
    case "controlled":
      return { status: "resolved", label: "Resolve incident" };
    default:
      return null;
  }
}

export function canAcknowledgeIncident(incident: Incident) {
  return incident.status === "pending-verification" || incident.status === "confirmed";
}

export function canVerifyIncident(incident: Incident) {
  return incident.status === "pending-verification";
}

export function canAssignResponders(incident: Incident) {
  return incident.status === "confirmed" || incident.status === "acknowledged";
}

export function canAdvanceIncident(incident: Incident) {
  return Boolean(getIncidentProgressAction(incident));
}

export function canResolveIncident(incident: Incident) {
  return incident.status === "on-scene" || incident.status === "controlled";
}

export function getIncidentResponseSummary(incident: Incident) {
  if (incident.status === "pending-verification") return "Awaiting establishment verification";
  if (incident.status === "confirmed") return "Confirmed · responder assignment required";
  if (incident.status === "acknowledged") return "Acknowledged · dispatch pending";
  if (incident.status === "dispatched") return "Responders dispatched";
  if (incident.status === "responding") return "Responders en route";
  if (incident.status === "on-scene") return "Responders on scene";
  if (incident.status === "controlled") return "Fire controlled · overhaul in progress";
  if (incident.status === "resolved") return "Incident resolved";
  if (incident.status === "false-alarm") return "Verified false alarm";
  return "Alert cancelled";
}

export function getActiveIncidents(state: Pick<DashboardState, "incidents">) {
  return [...state.incidents]
    .filter(
      (incident) =>
        isIncidentActive(incident.status) || incident.status === "pending-verification",
    )
    .sort(
      (a, b) => new Date(b.detectedAt).getTime() - new Date(a.detectedAt).getTime(),
    );
}
