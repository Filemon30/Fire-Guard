"use client";

import { useSearchParams } from "next/navigation";
import { useAdminConsole } from "@/providers/admin-context";
import {
  ArrowUpRight,
  Flame,
  MapPinned,
  Radio,
  ShieldAlert,
  Siren,
  TriangleAlert,
  UsersRound,
} from "lucide-react";
import { formatNumber, formatPhtTime, formatRelativeTime } from "@/utils/admin-format";
import { MapPanel } from "@/features/live-monitoring-map/components/map-panel";
import { IncidentQueue } from "@/features/incidents-reports/components/incident-queue";
import { PageHeading, SectionCard, StatusBadge } from "@/components/ui/admin-ui";
import styles from "@/styles/admin.module.css";

export function LiveMonitoringView() {
  const {
    state, runtime, activeIncidents, snapshot, responderOverview,
    actions, navigate: onNavigate,
  } = useAdminConsole();
  const requestedEstablishment = useSearchParams().get("establishment");
  const initialEstablishmentId = runtime.find((site) => site.id === requestedEstablishment)?.id;
  const { onHeartbeatSweep } = actions;
  const pending = activeIncidents.filter(
    (incident) => incident.status === "pending-verification",
  ).length;
  const latestActivity = state.activities[0];

  return (
    <div className={styles.viewStack}>
      <PageHeading
        eyebrow="Live monitoring"
        title="Valencia City operations map"
        description="View establishments and active incidents across Valencia City."
        actions={
          <>
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={() => actions.onOpenIncident(activeIncidents[0]?.id ?? "")}
              disabled={activeIncidents.length === 0}
            >
              <Flame size={13} /> Latest incident
            </button>
          </>
        }
      />

      <div className={styles.monitorStats}>
        <div>
          <span className={styles.monitorStatIcon} data-tone="critical">
            <Flame size={15} />
          </span>
          <span>
            <small>Active incidents</small>
            <strong>{activeIncidents.length}</strong>
          </span>
          <StatusBadge tone={activeIncidents.length > 0 ? "critical" : "success"} dot={false}>
            {pending} pending
          </StatusBadge>
        </div>
        <div>
          <span className={styles.monitorStatIcon} data-tone="info">
            <UsersRound size={15} />
          </span>
          <span>
            <small>Responders on duty</small>
            <strong>{responderOverview.onDuty}</strong>
          </span>
          <StatusBadge tone="info" dot={false}>
            {responderOverview.available} available
          </StatusBadge>
        </div>
        <div>
          <span className={styles.monitorStatIcon} data-tone="warning">
            <Radio size={15} />
          </span>
          <span>
            <small>Panels offline</small>
            <strong>{snapshot.panelsOffline}</strong>
          </span>
          <StatusBadge tone={snapshot.panelsOffline > 0 ? "warning" : "success"} dot={false}>
            {snapshot.wifiConnectedPanels} on Wi-Fi
          </StatusBadge>
        </div>
        <div>
          <span className={styles.monitorStatIcon} data-tone="success">
            <MapPinned size={15} />
          </span>
          <span>
            <small>Mapped establishments</small>
            <strong>{formatNumber(state.establishments.length)}</strong>
          </span>
          <StatusBadge tone="neutral" dot={false}>
            10 barangays
          </StatusBadge>
        </div>
      </div>

      <div className={styles.monitorLayout}>
        <SectionCard
          className={styles.monitorMapCard}
          title="Operational map"
          subtitle="Use the marker status filters above the map to show or hide active incident, warning, and normal markers."
          eyebrow="MapLibre · Valencia City"
          action={
            <span className={styles.mapUpdated}>
              <MapPinned size={12} /> Center 7.9064° N, 125.0942° E
            </span>
          }
          bodyClassName={styles.mapFullCardBody}
        >
          <MapPanel
            key={initialEstablishmentId}
            state={state}
            runtime={runtime}
            initialEstablishmentId={initialEstablishmentId}
            onOpenIncident={actions.onOpenIncident}
            onAcknowledgeIncident={actions.onAcknowledge}
            onVerifyIncident={actions.onVerify}
            onAssignResponders={actions.onAssign}
            onNavigateModule={onNavigate}
            onHeartbeatSweep={onHeartbeatSweep}
          />
        </SectionCard>

        <div className={styles.monitorSide}>
          <SectionCard
            title="Active incident queue"
            subtitle={`${activeIncidents.length} open records sorted by detection time.`}
            eyebrow="Response"
            action={
              <button
                type="button"
                className={styles.iconGhost}
                onClick={() => actions.onOpenIncident(activeIncidents[0]?.id ?? "")}
                aria-label="Open latest active incident"
              >
                <ArrowUpRight size={14} />
              </button>
            }
          >
            <IncidentQueue incidents={activeIncidents} state={state} actions={actions} />
          </SectionCard>

          <SectionCard
            title="Monitoring status"
            subtitle="Latest simulated heartbeat and event activity."
            eyebrow="Telemetry"
          >
            <div className={styles.monitorStatusRows}>
              <div>
                <span>
                  <Radio size={12} /> Latest heartbeat
                </span>
                <strong>
                  {snapshot.latestHeartbeat
                    ? `${formatRelativeTime(snapshot.latestHeartbeat)} · ${formatPhtTime(snapshot.latestHeartbeat)}`
                    : "Unavailable"}
                </strong>
              </div>
              <div>
                <span>
                  <Siren size={12} /> Next response action
                </span>
                <strong>
                  {activeIncidents.find((incident) =>
                    ["confirmed", "acknowledged"].includes(incident.status),
                  )?.reference ?? "No dispatch pending"}
                </strong>
              </div>
              <div>
                <span>
                  <TriangleAlert size={12} /> Latest activity
                </span>
                <strong>{latestActivity?.title ?? "No activity recorded"}</strong>
              </div>
            </div>
            <p className={styles.inlineNotice}>
              <ShieldAlert size={12} />
              Local alarms and sprinkler systems remain independent. This map cannot
              silence, reset, or control physical devices.
            </p>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
