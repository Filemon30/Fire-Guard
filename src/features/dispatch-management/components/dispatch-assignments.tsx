import type { DispatchAssignment } from "../types";
import { Clock3 } from "lucide-react";
import { INCIDENT_STATUS_LABELS, formatPhtDateTime } from "@/utils/admin-format";
import { getIncidentProgressAction } from "@/features/incidents-reports/services/incidents";
import { canAdvanceToStatus } from "@/features/fire-responders/services/permissions";
import { EmptyState, SectionCard, StatusBadge } from "@/components/ui/admin-ui";
import styles from "@/styles/admin.module.css";

import type { DashboardState } from "@/store/types";
import type { IncidentActions } from "@/features/incidents-reports/types";

export function DispatchAssignments({
  assignments,
  state,
  actions,
}: {
  assignments: DispatchAssignment[];
  state: DashboardState;
  actions: Pick<IncidentActions, "onOpenIncident" | "onAdvance">;
}) {
  return (
    <SectionCard
      title="Active dispatch assignments"
      subtitle="Responder assignments linked to active incident records. Advancing an incident updates every assigned responder."
      eyebrow="Response tracking"
      action={<StatusBadge tone="info" dot={false}>{assignments.length} active</StatusBadge>}
      bodyClassName={styles.tableCardBody}
    >
      {assignments.length === 0 ? (
        <EmptyState
          title="No active assignments"
          description="Dispatch responders from the queue above to begin response tracking."
        />
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.dataTable}>
            <thead>
              <tr>
                <th>Incident</th>
                <th>Responder</th>
                <th>Team</th>
                <th>Assigned</th>
                <th>Status</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {assignments.map((assignment) => {
                const incident = state.incidents.find(
                  (item) => item.id === assignment.incidentId,
                );
                const progress = incident ? getIncidentProgressAction(incident) : null;
                const canAdvance =
                  progress !== null &&
                  canAdvanceToStatus(state.profile.role, progress.status);
                return (
                  <tr key={assignment.id}>
                    <td>
                      <button
                        type="button"
                        className={styles.tableLink}
                        onClick={() => actions.onOpenIncident(assignment.incidentId)}
                      >
                        <strong>{assignment.incidentReference}</strong>
                        <span>{assignment.establishmentName}</span>
                      </button>
                    </td>
                    <td>{assignment.responderName}</td>
                    <td>{assignment.team}</td>
                    <td>
                      <span className={styles.cellMeta}>
                        <Clock3 size={10} /> {formatPhtDateTime(assignment.assignedAt)}
                      </span>
                    </td>
                    <td>
                      <StatusBadge tone="info" dot={false}>
                        {INCIDENT_STATUS_LABELS[assignment.status]}
                      </StatusBadge>
                    </td>
                    <td>
                      <div className={styles.rowActions}>
                        {progress && canAdvance ? (
                          <button
                            type="button"
                            className={styles.btnSmall}
                            onClick={() => actions.onAdvance(assignment.incidentId)}
                          >
                            {progress.label}
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </SectionCard>
  );
}
