import type { DispatchAssignment } from "../types";
import type { DashboardState } from "@/store/types";

export function getDispatchAssignments(state: Pick<DashboardState, "incidents" | "responders">): DispatchAssignment[] {
  const activeAssignments: DispatchAssignment[] = [];
  state.incidents
    .filter((incident) =>
      ["dispatched", "responding", "on-scene", "controlled"].includes(incident.status),
    )
    .forEach((incident) => {
      incident.assignedResponderIds.forEach((responderId) => {
        const responder = state.responders.find((item) => item.id === responderId);
        if (!responder) return;
        activeAssignments.push({
          id: `${incident.id}-${responder.id}`,
          incidentId: incident.id,
          incidentReference: incident.reference,
          establishmentName: incident.establishmentName,
          responderId: responder.id,
          responderName: responder.name,
          team: responder.team,
          assignedAt: incident.dispatchAt ?? incident.detectedAt,
          status: incident.status,
        });
      });
    });
  return activeAssignments.sort(
    (a, b) => new Date(b.assignedAt).getTime() - new Date(a.assignedAt).getTime(),
  );
}
