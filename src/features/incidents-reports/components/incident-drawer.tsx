import {
  incidentStatusTone,
  INCIDENT_STATUS_LABELS,
  formatDurationBetween,
  formatPhtDate,
  formatPhtDateTime,
  formatPhtTime,
  formatRelativeTime,
} from "@/utils/admin-format";
import {
  CheckCircle2,
  Flame,
  MapPin,
  TriangleAlert,
  UserPlus,
  X,
} from "lucide-react";
import type { DashboardState } from "@/store/types";
import { type Incident, isIncidentActive } from "@/features/incidents-reports/types";

import {
  canAcknowledgeIncident,
  canAssignResponders,
  canVerifyIncident,
  getIncidentProgressAction,
} from "@/features/incidents-reports/services/incidents";
import {
  canAdvanceToStatus,
  canRequestBackup,
  isFireResponderTeamLeader,
} from "@/features/fire-responders/services/permissions";
import { canManageEstablishments } from "@/features/establishments/services/registration-inventory";
import { FloorPlanPreview } from "@/features/establishments/components/building/floor-plan-preview";
import { resolveRegisteredDetection } from "../services/registered-detection";
import { StatusBadge } from "@/components/ui/admin-ui";
import styles from "@/styles/admin.module.css";

import type { IncidentActions } from "../types";
import { severityTone } from "../utils/incident-display";

const TIMELINE_FIELDS: Array<{
  key: keyof Pick<
    Incident,
    | "detectedAt"
    | "acknowledgedAt"
    | "verifiedAt"
    | "dispatchAt"
    | "arrivalAt"
    | "controlledAt"
    | "resolvedAt"
  >;
  label: string;
  hint: string;
}> = [
  { key: "detectedAt", label: "Detected", hint: "Alert received from the monitoring network" },
  { key: "acknowledgedAt", label: "Acknowledged", hint: "Opened by the administrator on duty" },
  { key: "verifiedAt", label: "Verified", hint: "Activation confirmed or dismissed" },
  { key: "dispatchAt", label: "Dispatched", hint: "Responder team assigned" },
  { key: "arrivalAt", label: "On scene", hint: "Responders arrived at the establishment" },
  { key: "controlledAt", label: "Controlled", hint: "Fire reported controlled by responders" },
  { key: "resolvedAt", label: "Resolved", hint: "Incident closed after inspection" },
];

export function IncidentDrawer({
  incident,
  state,
  actions,
  onClose,
}: {
  incident: Incident | null;
  state: DashboardState;
  actions: IncidentActions;
  onClose: () => void;
}) {
  if (!incident) return null;
  const establishment = state.establishments.find(
    (item) => item.id === incident.establishmentId,
  );
  const assigned = incident.assignedResponderIds
    .map((id) => state.responders.find((responder) => responder.id === id))
    .filter((responder): responder is NonNullable<typeof responder> => Boolean(responder));
  const progress = getIncidentProgressAction(incident);
  const active = isIncidentActive(incident.status);
  const canAdvance =
    progress !== null && canAdvanceToStatus(state.profile.role, progress.status);
  const canRequestFieldBackup = canRequestBackup(state.profile.role);
  const registeredLocation = active ? resolveRegisteredDetection(state, {
    sensorId: incident.detectorId, detectionType: incident.detectorType, detectedAt: incident.detectedAt,
  }) : null;
  const responderPlans = canManageEstablishments(state.profile) || isFireResponderTeamLeader(state.profile.role)
    ? establishment?.floors.filter((floor) => floor.plan) ?? []
    : [];

  return (
    <div className={styles.drawerOverlay} role="presentation" onMouseDown={onClose}>
      <aside
        className={styles.drawer}
        role="dialog"
        aria-modal="true"
        aria-labelledby="incident-drawer-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className={styles.drawerHeader}>
          <div>
            <span className={styles.drawerEyebrow}>
              <Flame size={12} /> Incident record
            </span>
            <h2 id="incident-drawer-title">{incident.reference}</h2>
            <p>{incident.establishmentName}</p>
          </div>
          <button
            type="button"
            className={styles.iconButton}
            onClick={onClose}
            aria-label="Close incident details"
          >
            <X size={16} />
          </button>
        </header>

        <div className={styles.drawerScroll}>
          <div className={styles.drawerBadgeRow}>
            <StatusBadge tone={incidentStatusTone(incident.status)} pulse={active}>
              {INCIDENT_STATUS_LABELS[incident.status]}
            </StatusBadge>
            <StatusBadge tone={severityTone(incident.severity)} dot={false}>
              {incident.severity} severity
            </StatusBadge>
          </div>

          <div className={styles.incidentLocation}>
            <MapPin size={14} aria-hidden="true" />
            <div>
              <strong>
                {incident.floor} · Room {incident.room}
              </strong>
              <span>
                {incident.address} · {incident.barangay}
              </span>
            </div>
          </div>

          {registeredLocation && (
            <section className={styles.drawerSection}>
              <h3>Registered detector location</h3>
              <div className={styles.detailGrid}>
                <div><span>Floor and room</span><strong>{registeredLocation.floor.label} · {registeredLocation.room.name}</strong></div>
                <div><span>Control panel and channel</span><strong>{registeredLocation.panelId} · {registeredLocation.channel ?? "—"}</strong></div>
                <div><span>Coordinates</span><strong>{registeredLocation.latitude.toFixed(5)}, {registeredLocation.longitude.toFixed(5)}</strong></div>
              </div>
              <p className={styles.inlineNotice}>This position identifies the installed detector. The point of ignition may be elsewhere.</p>
            </section>
          )}
          {responderPlans.length > 0 && (
            <section className={styles.drawerSection}>
              <h3>Floor plans for response</h3>
              {responderPlans.map((floor) => floor.plan && (
                <details key={floor.id}>
                  <summary>{floor.label}</summary>
                  <FloorPlanPreview plan={floor.plan} />
                </details>
              ))}
            </section>
          )}

          <section className={styles.drawerSection}>
            <h3>Incident details</h3>
            <div className={styles.detailGrid}>
              <div>
                <span>Detected</span>
                <strong>{formatPhtDateTime(incident.detectedAt)}</strong>
              </div>
              <div>
                <span>Elapsed</span>
                <strong>{formatDurationBetween(incident.detectedAt, new Date())}</strong>
              </div>
              <div>
                <span>Zone</span>
                <strong>{incident.zone}</strong>
              </div>
              <div>
                <span>Detector</span>
                <strong>{incident.detectorLabel}</strong>
              </div>
              <div>
                <span>Detector ID</span>
                <strong className={styles.mono}>{incident.detectorId}</strong>
              </div>
              <div>
                <span>Outcome</span>
                <strong>{incident.outcome.replaceAll("-", " ")}</strong>
              </div>
              <div>
                <span>Owner</span>
                <strong>{establishment?.owner ?? "—"}</strong>
              </div>
              <div>
                <span>Contact</span>
                <strong>{establishment?.contactNumber ?? "—"}</strong>
              </div>
            </div>
          </section>

          <section className={styles.drawerSection}>
            <h3>Response timeline</h3>
            <ol className={styles.timeline}>
              {TIMELINE_FIELDS.map((field) => {
                const value = incident[field.key];
                const complete = Boolean(value);
                return (
                  <li key={field.key} data-complete={complete}>
                    <span className={styles.timelineMark}>{complete ? <CheckCircle2 size={12} /> : null}</span>
                    <div>
                      <strong>{field.label}</strong>
                      <span>{field.hint}</span>
                      <small>
                        {value
                          ? `${formatPhtDate(value)} · ${formatPhtTime(value)}`
                          : "Not recorded"}
                      </small>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          <section className={styles.drawerSection}>
            <h3>Responders</h3>
            {assigned.length > 0 ? (
              <div className={styles.responderList}>
                {assigned.map((responder) => (
                  <div className={styles.responderRow} key={responder.id}>
                    <span className={styles.responderAvatar}>
                      {responder.rank.slice(0, 2)}
                    </span>
                    <div>
                      <strong>{responder.name}</strong>
                      <span>
                        {responder.rank} · {responder.team}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className={styles.drawerMuted}>
                No responders are assigned. Use the dispatch action below when the
                incident is verified and acknowledged.
              </p>
            )}
          </section>

          <section className={styles.drawerSection}>
            <h3>Monitoring notes</h3>
            <p className={styles.drawerNote}>{incident.notes}</p>
          </section>

          <div className={styles.drawerLastUpdated}>
            Last update {formatRelativeTime(
              incident.resolvedAt ??
                incident.controlledAt ??
                incident.arrivalAt ??
                incident.dispatchAt ??
                incident.verifiedAt ??
                incident.acknowledgedAt ??
                incident.detectedAt,
            )}
          </div>
        </div>

        <footer className={styles.drawerFooter}>
          {canVerifyIncident(incident) ? (
            <>
              <button
                type="button"
                className={styles.btnPrimary}
                onClick={() => actions.onVerify(incident.id, "confirmed")}
              >
                <TriangleAlert size={13} /> Verify fire
              </button>
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={() => actions.onVerify(incident.id, "false-alarm")}
              >
                Mark false alarm
              </button>
            </>
          ) : null}
          {canAcknowledgeIncident(incident) && !canVerifyIncident(incident) ? (
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={() => actions.onAcknowledge(incident.id)}
            >
              Acknowledge alert
            </button>
          ) : null}
          {canAssignResponders(incident) ? (
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={() => actions.onAssign(incident.id)}
            >
              <UserPlus size={13} /> Assign responders
            </button>
          ) : null}
          {progress && canAdvance ? (
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={() =>
                progress.status === "resolved"
                  ? actions.onResolve(incident.id)
                  : actions.onAdvance(incident.id)
              }
            >
              {progress.label}
            </button>
          ) : null}
          {active && canRequestFieldBackup ? (
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={() => actions.onRequestBackup(incident.id)}
            >
              Request backup
            </button>
          ) : null}
          {active && !canRequestFieldBackup ? (
            <span className={styles.fieldRoleNote}>
              Field status updates and backup requests are limited to the Fire
              Responder Team Leader duty role.
            </span>
          ) : null}
        </footer>
      </aside>
    </div>
  );
}
