"use client";

import {
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  Route,
  Siren,
  TriangleAlert,
  UserPlus,
  UsersRound,
} from "lucide-react";
import type { DashboardState } from "@/types/dashboard";
import type { Incident } from "@/types/incident";
import {
  INCIDENT_STATUS_LABELS,
  formatPhtDateTime,
  formatRelativeTime,
} from "@/lib/dashboard-utils";
import { getDispatchAssignments, getResponderOverview } from "@/services/dashboard.service";
import { getIncidentProgressAction } from "@/services/incident.service";
import { canAdvanceToStatus } from "@/lib/permissions";
import { IncidentQueue } from "./incident-view";
import {
  EmptyState,
  PageHeading,
  SectionCard,
  StatusBadge,
} from "./dashboard-ui";
import type { DashboardActions } from "./actions";
import styles from "./dashboard.module.css";

export function DispatchView({
  state,
  activeIncidents,
  actions,
}: {
  state: DashboardState;
  activeIncidents: Incident[];
  actions: DashboardActions;
}) {
  const assignments = getDispatchAssignments(state);
  const overview = getResponderOverview(state);
  const needsAssignment = activeIncidents.filter((incident) =>
    ["confirmed", "acknowledged"].includes(incident.status),
  );
  const pendingVerification = activeIncidents.filter(
    (incident) => incident.status === "pending-verification",
  );
  const available = state.responders.filter(
    (responder) => responder.status === "available" || responder.status === "on-duty",
  );

  return (
    <div className={styles.viewStack}>
      <PageHeading
        eyebrow="Dispatch management"
        title="Responder assignment and response tracking"
        description="Assign available responders, monitor active assignments, and advance simulated response stages. No real unit is notified."
        actions={
          <StatusBadge tone={pendingVerification.length > 0 ? "warning" : "success"} dot pulse={pendingVerification.length > 0}>
            {pendingVerification.length} pending verification
          </StatusBadge>
        }
      />

      <div className={styles.statStrip}>
        <div>
          <span>Awaiting assignment</span>
          <strong>{needsAssignment.length}</strong>
          <small>Confirmed or acknowledged</small>
        </div>
        <div>
          <span>Active assignments</span>
          <strong>{assignments.length}</strong>
          <small>Responder-level records</small>
        </div>
        <div>
          <span>Available responders</span>
          <strong>{overview.available}</strong>
          <small>{overview.onDuty} total on duty</small>
        </div>
        <div>
          <span>Backup requests</span>
          <strong>{overview.pendingBackupRequests}</strong>
          <small>Unread requests</small>
        </div>
      </div>

      <div className={styles.twoColumn}>
        <SectionCard
          title="Incidents requiring assignment"
          subtitle="Verified incidents that are ready for responder dispatch."
          eyebrow="Dispatch queue"
          action={<StatusBadge tone={needsAssignment.length > 0 ? "warning" : "success"}>{needsAssignment.length} waiting</StatusBadge>}
        >
          {needsAssignment.length === 0 ? (
            <EmptyState
              title="No incidents need assignment"
              description="Verified incidents with assigned responders will move into the active assignment table."
            />
          ) : (
            <IncidentQueue incidents={needsAssignment} state={state} actions={actions} />
          )}
          {pendingVerification.length > 0 ? (
            <div className={styles.queueNotice}>
              <TriangleAlert size={13} />
              <span>
                {pendingVerification.length} alert
                {pendingVerification.length === 1 ? " is" : "s are"} awaiting
                verification before dispatch.
              </span>
              <button
                type="button"
                className={styles.textButton}
                onClick={() => actions.onOpenIncident(pendingVerification[0].id)}
              >
                Review alert <ArrowUpRight size={11} />
              </button>
            </div>
          ) : null}
        </SectionCard>

        <SectionCard
          title="Available responders"
          subtitle="Personnel ready for a simulated dispatch assignment."
          eyebrow="Roster"
          action={
            <span className={styles.cardCounter}>
              <UsersRound size={12} /> {available.length}
            </span>
          }
        >
          {available.length === 0 ? (
            <EmptyState
              title="No responders available"
              description="All on-duty responders are already assigned or on scene."
            />
          ) : (
            <div className={styles.compactResponders}>
              {available.map((responder) => (
                <div key={responder.id}>
                  <span className={styles.responderAvatar}>{responder.rank.slice(0, 2)}</span>
                  <span>
                    <strong>{responder.name}</strong>
                    <small>{responder.team} · {responder.role}</small>
                  </span>
                  <StatusBadge tone={responder.status === "available" ? "success" : "info"} dot={false}>
                    {responder.status === "available" ? "Available" : "On duty"}
                  </StatusBadge>
                </div>
              ))}
            </div>
          )}
          <div className={styles.cardFooterRow}>
            <button
              type="button"
              className={styles.textButton}
              onClick={() => actions.onOpenIncident(needsAssignment[0]?.id ?? "")}
              disabled={needsAssignment.length === 0}
            >
              <UserPlus size={12} /> Assign a responder
            </button>
          </div>
        </SectionCard>
      </div>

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
                          <button
                            type="button"
                            className={styles.btnIcon}
                            onClick={() => actions.onRoute(assignment.incidentId)}
                            aria-label={`Route to ${assignment.establishmentName}`}
                          >
                            <Route size={12} />
                          </button>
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

      <div className={styles.overviewSplit}>
        <SectionCard
          title="Pending verification"
          subtitle="Unverified alerts are not dispatchable until confirmed."
          eyebrow="Verification queue"
        >
          {pendingVerification.length === 0 ? (
            <div className={styles.verificationClear}>
              <CheckCircle2 size={17} />
              <div>
                <strong>No unverified activations</strong>
                <span>All current alerts have been reviewed.</span>
              </div>
            </div>
          ) : (
            <div className={styles.verificationList}>
              {pendingVerification.map((incident) => (
                <button
                  type="button"
                  key={incident.id}
                  onClick={() => actions.onOpenIncident(incident.id)}
                >
                  <span className={styles.verificationIcon}>
                    <Siren size={13} />
                  </span>
                  <span>
                    <strong>{incident.reference}</strong>
                    <small>{incident.establishmentName}</small>
                  </span>
                  <small>{formatRelativeTime(incident.detectedAt)}</small>
                  <ArrowUpRight size={12} />
                </button>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Dispatch guidance"
          subtitle="Simulation boundaries for responder actions."
          eyebrow="Operational note"
        >
          <div className={styles.guidanceBlock}>
            <p>
              Acceptable dashboard actions include acknowledging alerts, verifying
              activations, assigning responders, advancing progress, requesting
              backup, and resolving incidents.
            </p>
            <p>
              Alarm activation, alarm silence, sprinkler control, and physical
              dispatch remain outside this console and are not simulated as
              controllable hardware.
            </p>
            <div className={styles.disclaimerInline}>
              <TriangleAlert size={13} />
              <span>Use real emergency services for an actual fire.</span>
            </div>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
