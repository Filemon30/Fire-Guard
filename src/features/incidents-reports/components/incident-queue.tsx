import {
  incidentStatusTone,
  INCIDENT_STATUS_LABELS,
  formatDurationBetween,
} from "@/utils/admin-format";
import {
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Flame,
  MapPin,
  Radio,
  TriangleAlert,
  UserPlus,
  UsersRound,
} from "lucide-react";
import type { DashboardState } from "@/store/types";
import type { Incident } from "@/features/incidents-reports/types";

import {
  canAcknowledgeIncident,
  canAssignResponders,
  canVerifyIncident,
  getIncidentProgressAction,
} from "@/features/incidents-reports/services/incidents";
import { canAdvanceToStatus } from "@/features/fire-responders/services/permissions";
import { StatusBadge } from "@/components/ui/admin-ui";
import styles from "@/styles/admin.module.css";

import type { IncidentActions } from "../types";
import { severityTone } from "../utils/incident-display";

export function IncidentQueue({
  incidents,
  state,
  actions,
  emptyTitle = "No active incidents",
  emptyDescription = "The monitoring area currently has no open fire incidents.",
  onOpenModule,
}: {
  incidents: Incident[];
  state: DashboardState;
  actions: IncidentActions;
  emptyTitle?: string;
  emptyDescription?: string;
  onOpenModule?: () => void;
}) {
  if (incidents.length === 0) {
    return (
      <div className={styles.queueEmpty}>
        <span className={styles.queueEmptyIcon}>
          <CheckCircle2 size={20} />
        </span>
        <strong>{emptyTitle}</strong>
        <p>{emptyDescription}</p>
        {onOpenModule ? (
          <button type="button" className={styles.textButton} onClick={onOpenModule}>
            Review incident history <ArrowUpRight size={12} />
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div className={styles.incidentQueue}>
      {incidents.map((incident) => {
        const assigned = incident.assignedResponderIds
          .map((id) => state.responders.find((responder) => responder.id === id))
          .filter((responder): responder is NonNullable<typeof responder> =>
            Boolean(responder),
          );
        const progress = getIncidentProgressAction(incident);
        const canAdvance =
          progress !== null &&
          canAdvanceToStatus(state.profile.role, progress.status);
        return (
          <article
            className={styles.incidentCard}
            key={incident.id}
            data-severity={incident.severity}
          >
            <div className={styles.incidentTop}>
              <span className={styles.incidentReference}>
                <Flame size={12} aria-hidden="true" />
                {incident.reference}
              </span>
              <StatusBadge
                tone={incidentStatusTone(incident.status)}
                pulse={incident.status === "pending-verification"}
              >
                {INCIDENT_STATUS_LABELS[incident.status]}
              </StatusBadge>
            </div>
            <div className={styles.incidentHeading}>
              <div>
                <h3>{incident.establishmentName}</h3>
                <p>
                  <MapPin size={11} aria-hidden="true" />
                  {incident.barangay} · {incident.floor} · Room {incident.room}
                </p>
              </div>
              <StatusBadge tone={severityTone(incident.severity)} dot={false}>
                {incident.severity} severity
              </StatusBadge>
            </div>
            <div className={styles.incidentMeta}>
              <span>
                <Clock3 size={11} aria-hidden="true" />
                {formatDurationBetween(incident.detectedAt, new Date())} elapsed
              </span>
              <span>
                <UsersRound size={11} aria-hidden="true" />
                {assigned.length > 0
                  ? assigned.map((responder) => responder.rank).join(" · ")
                  : "No responders assigned"}
              </span>
              <span>
                <Radio size={11} aria-hidden="true" />
                {incident.detectorType === "heat" ? "Heat" : "Smoke"} detector
              </span>
            </div>
            {assigned.length > 0 ? (
              <p className={styles.incidentResponders}>
                {assigned.map((responder) => `${responder.name} (${responder.team})`).join(" · ")}
              </p>
            ) : null}
            <div className={styles.incidentActions}>
              <button
                type="button"
                className={styles.btnSmall}
                data-variant="primary"
                onClick={() => actions.onOpenIncident(incident.id)}
              >
                Details <ChevronRight size={11} />
              </button>
              {canVerifyIncident(incident) ? (
                <>
                  <button
                    type="button"
                    className={styles.btnSmall}
                    onClick={() => actions.onVerify(incident.id, "confirmed")}
                  >
                    <TriangleAlert size={11} /> Verify fire
                  </button>
                  <button
                    type="button"
                    className={styles.btnSmall}
                    onClick={() => actions.onVerify(incident.id, "false-alarm")}
                  >
                    False alarm
                  </button>
                </>
              ) : null}
              {canAcknowledgeIncident(incident) ? (
                <button
                  type="button"
                  className={styles.btnSmall}
                  onClick={() => actions.onAcknowledge(incident.id)}
                >
                  Acknowledge
                </button>
              ) : null}
              {canAssignResponders(incident) ? (
                <button
                  type="button"
                  className={styles.btnSmall}
                  onClick={() => actions.onAssign(incident.id)}
                >
                  <UserPlus size={11} /> Assign
                </button>
              ) : null}
              {progress && canAdvance ? (
                <button
                  type="button"
                  className={styles.btnSmall}
                  onClick={() => actions.onAdvance(incident.id)}
                >
                  {progress.label}
                </button>
              ) : null}
            </div>
          </article>
        );
      })}
    </div>
  );
}
