"use client";

import { useMemo } from "react";
import { useAdminConsole } from "@/providers/admin-context";
import {
  ArrowUpRight,
  CheckCircle2,
  Siren,
  TriangleAlert,
  UserPlus,
  UsersRound,
} from "lucide-react";
import { formatRelativeTime } from "@/utils/admin-format";
import { getDispatchAssignments } from "@/features/dispatch-management/services/dispatch";
import { IncidentQueue } from "@/features/incidents-reports/components/incident-queue";
import { EmptyState, PageHeading, SectionCard, StatusBadge } from "@/components/ui/admin-ui";
import styles from "@/styles/admin.module.css";

import { DispatchAssignments } from "./components/dispatch-assignments";

export function DispatchView() {
  const { state, activeIncidents, responderOverview: overview, actions } = useAdminConsole();
  const assignments = useMemo(
    () => getDispatchAssignments({ incidents: state.incidents, responders: state.responders }),
    [state.incidents, state.responders],
  );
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

      <DispatchAssignments assignments={assignments} state={state} actions={actions} />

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
