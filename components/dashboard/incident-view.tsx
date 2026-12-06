"use client";

import {
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Flame,
  MapPin,
  Radio,
  Route,
  Siren,
  TriangleAlert,
  UserPlus,
  UsersRound,
  X,
} from "lucide-react";
import type { DashboardState } from "@/types/dashboard";
import type { Incident } from "@/types/incident";
import { isIncidentActive } from "@/types/incident";
import {
  INCIDENT_STATUS_LABELS,
  RESPONDER_STATUS_LABELS,
  formatDurationBetween,
  formatPhtDate,
  formatPhtDateTime,
  formatPhtTime,
  formatRelativeTime,
  incidentStatusTone,
} from "@/lib/dashboard-utils";
import {
  canAcknowledgeIncident,
  canAssignResponders,
  canVerifyIncident,
  getIncidentProgressAction,
} from "@/services/incident.service";
import { canAdvanceToStatus, canRequestBackup } from "@/lib/permissions";
import { StatusBadge } from "./dashboard-ui";
import type { Tone } from "./tone";
import styles from "./dashboard.module.css";

export interface IncidentActions {
  onOpenIncident: (incidentId: string) => void;
  onAcknowledge: (incidentId: string) => void;
  onVerify: (incidentId: string, outcome: "confirmed" | "false-alarm") => void;
  onAssign: (incidentId: string) => void;
  onAdvance: (incidentId: string) => void;
  onResolve: (incidentId: string) => void;
  onRequestBackup: (incidentId: string) => void;
  onRoute: (incidentId: string) => void;
}

function toneForStatus(status: Incident["status"]): Tone {
  const tone = incidentStatusTone(status);
  if (tone === "success") return "success";
  if (tone === "neutral") return "neutral";
  if (tone === "warning") return "warning";
  if (tone === "info") return "info";
  return "critical";
}

function severityTone(severity: Incident["severity"]): Tone {
  if (severity === "critical") return "critical";
  if (severity === "high") return "warning";
  return "info";
}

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
                tone={toneForStatus(incident.status)}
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
              <button
                type="button"
                className={styles.btnIcon}
                onClick={() => actions.onRoute(incident.id)}
                aria-label={`Show route to ${incident.establishmentName}`}
                title="Show recommended route"
              >
                <Route size={12} />
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}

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
  const sprinkler = state.devices.find(
    (device) =>
      device.kind === "sprinkler-controller" &&
      device.establishmentId === incident.establishmentId,
  );
  const assigned = incident.assignedResponderIds
    .map((id) => state.responders.find((responder) => responder.id === id))
    .filter((responder): responder is NonNullable<typeof responder> => Boolean(responder));
  const progress = getIncidentProgressAction(incident);
  const active = isIncidentActive(incident.status);
  const canAdvance =
    progress !== null && canAdvanceToStatus(state.profile.role, progress.status);
  const canRequestFieldBackup = canRequestBackup(state.profile.role);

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
            <StatusBadge tone={toneForStatus(incident.status)} pulse={active}>
              {INCIDENT_STATUS_LABELS[incident.status]}
            </StatusBadge>
            <StatusBadge tone={severityTone(incident.severity)} dot={false}>
              {incident.severity} severity
            </StatusBadge>
            <StatusBadge tone={incident.sprinklerActivated ? "warning" : "neutral"} dot={false}>
              Sprinkler {incident.sprinklerActivated ? "activated" : "not activated"}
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
              <div className={styles.detailWide}>
                <span>Sprinkler telemetry</span>
                <strong>
                  {sprinkler?.sprinkler?.status === "activated"
                    ? `Activated · ${sprinkler.sprinkler.zone ?? "zone unavailable"} · last activated ${formatPhtTime(sprinkler.sprinkler.lastActivatedAt)}`
                    : sprinkler?.sprinkler?.status === "ready"
                      ? "Ready · no activation reported"
                      : sprinkler?.sprinkler?.status ?? "Unavailable"}
                </strong>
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
            <h3>Assigned responders</h3>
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
                    <StatusBadge
                      tone={
                        responder.status === "on-scene"
                          ? "warning"
                          : responder.status === "available"
                            ? "success"
                            : "info"
                      }
                      dot={false}
                    >
                      {RESPONDER_STATUS_LABELS[responder.status]}
                    </StatusBadge>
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

          <p className={styles.simulationNotice}>
            <Siren size={13} aria-hidden="true" />
            <span>
              This is a simulated workflow. Actions update the local dashboard only.
              No physical alarm, sprinkler, or responder dispatch system is
              connected.
            </span>
          </p>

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
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={() => actions.onRoute(incident.id)}
          >
            <Route size={13} /> Route
          </button>
        </footer>
      </aside>
    </div>
  );
}
