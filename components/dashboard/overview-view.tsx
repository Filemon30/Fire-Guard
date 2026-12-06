"use client";

import {
  Activity,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  CircleGauge,
  Flame,
  Radio,
  ShieldAlert,
  Siren,
  UsersRound,
  Wifi,
  WifiOff,
  Zap,
} from "lucide-react";
import type { AnnualAnalytics } from "@/types/analytics";
import type { DashboardModule, DashboardState, SummaryCard } from "@/types/dashboard";
import type { DeviceHealthSnapshot } from "@/types/device";
import type { EstablishmentRuntime } from "@/types/establishment";
import type { Incident } from "@/types/incident";
import type { ResponderOverview } from "@/types/responder";
import {
  formatMinutes,
  formatNumber,
  formatPercent,
  formatPhtTime,
  formatRelativeTime,
} from "@/lib/dashboard-utils";
import { DeviceHealthChart } from "@/components/charts/device-health-chart";
import { MonthlyIncidentsChart } from "@/components/charts/monthly-incidents-chart";
import { ResponseTimeChart } from "@/components/charts/response-time-chart";
import { MapPanel } from "./map-panel";
import { IncidentQueue, type IncidentActions } from "./incident-view";
import {
  MiniMetric,
  PageHeading,
  ProgressBar,
  SectionCard,
  StatusBadge,
  YearSelect,
} from "./dashboard-ui";
import {
  getIncidentProgressAction,
} from "@/services/incident.service";
import type { MapRouteRequest } from "@/components/maps/monitoring-map";
import styles from "./dashboard.module.css";

const SUMMARY_ICONS = {
  building: Building2,
  panel: Radio,
  detector: CircleGauge,
  incident: Flame,
  online: Wifi,
  offline: WifiOff,
  responder: UsersRound,
  resolved: CheckCircle2,
} as const;

function SummaryCardButton({
  card,
  onNavigate,
}: {
  card: SummaryCard;
  onNavigate: (module: DashboardModule) => void;
}) {
  const Icon = SUMMARY_ICONS[card.icon];
  return (
    <button
      type="button"
      className={styles.summaryCard}
      data-tone={card.tone}
      onClick={() => onNavigate(card.targetModule)}
      aria-label={`${card.label}: ${card.value}. Open ${card.targetModule}`}
    >
      <span className={styles.summaryIcon}>
        <Icon size={16} />
      </span>
      <span className={styles.summaryLabel}>{card.label}</span>
      <strong className={styles.summaryValue}>{formatNumber(card.value)}</strong>
      <span className={styles.summarySupport}>{card.support}</span>
      <span className={styles.summaryFoot}>
        <i />
        {card.statusLabel}
        <ArrowUpRight size={11} />
      </span>
    </button>
  );
}

function InfrastructureHealth({ snapshot }: { snapshot: DeviceHealthSnapshot }) {
  const detectorTotal = snapshot.totalDetectors;
  const detectorOnline =
    snapshot.smokeDetectorsOperational + snapshot.heatDetectorsOperational;
  const panelPercent =
    snapshot.panelsTotal > 0 ? (snapshot.panelsOnline / snapshot.panelsTotal) * 100 : 0;
  const detectorPercent =
    detectorTotal > 0 ? (detectorOnline / detectorTotal) * 100 : 0;
  const wifiPercent =
    snapshot.panelsTotal > 0
      ? (snapshot.wifiConnectedPanels / snapshot.panelsTotal) * 100
      : 0;

  return (
    <div className={styles.healthMetrics}>
      <div className={styles.healthRow}>
        <div>
          <span>Control panels</span>
          <strong>
            {snapshot.panelsOnline}
            <small> / {snapshot.panelsTotal} online</small>
          </strong>
        </div>
        <ProgressBar
          value={panelPercent}
          tone={snapshot.panelsOffline > 0 ? "warning" : "success"}
          label={`${snapshot.panelsOffline} offline`}
        />
      </div>
      <div className={styles.healthRow}>
        <div>
          <span>Detectors operational</span>
          <strong>
            {detectorOnline}
            <small> / {detectorTotal} reporting</small>
          </strong>
        </div>
        <ProgressBar
          value={detectorPercent}
          tone={detectorPercent < 95 ? "warning" : "success"}
          label={`${snapshot.maintenanceCount} maintenance`}
        />
      </div>
      <div className={styles.healthGrid}>
        <MiniMetric
          label="Wi-Fi connected"
          value={`${snapshot.wifiConnectedPanels}/${snapshot.panelsTotal}`}
          meta={
            snapshot.averageSignalDbm === null
              ? "Signal unavailable"
              : `Avg ${snapshot.averageSignalDbm.toFixed(0)} dBm`
          }
          tone={wifiPercent >= 90 ? "success" : "warning"}
        />
        <MiniMetric
          label="Latest heartbeat"
          value={
            snapshot.latestHeartbeat
              ? formatRelativeTime(snapshot.latestHeartbeat)
              : "Unavailable"
          }
          meta={snapshot.latestHeartbeat ? formatPhtTime(snapshot.latestHeartbeat) : "No reports"}
          tone={snapshot.latestHeartbeat ? "success" : "offline"}
        />
        <MiniMetric
          label="UPS normal"
          value={`${snapshot.upsNormal}/${snapshot.panelsTotal}`}
          meta={`${snapshot.upsOnBattery} on battery · ${snapshot.upsFault} fault`}
          tone={snapshot.upsOnBattery > 0 || snapshot.upsFault > 0 ? "warning" : "success"}
        />
        <MiniMetric
          label="Power"
          value={snapshot.mainPowerOutages > 0 ? "Outage detected" : "Grid normal"}
          meta={`${snapshot.backupPowerActive} backup active`}
          tone={snapshot.mainPowerOutages > 0 ? "warning" : "success"}
        />
        <MiniMetric
          label="Sprinklers ready"
          value={snapshot.sprinklerCounts.ready}
          meta={`${snapshot.sprinklerCounts.activated} activated · ${snapshot.sprinklerCounts.fault} fault`}
          tone={snapshot.sprinklerCounts.fault > 0 ? "critical" : "success"}
        />
        <MiniMetric
          label="Offline endpoints"
          value={snapshot.statusCounts.offline}
          meta={`${snapshot.statusCounts.alert} alert · ${snapshot.statusCounts.warning} warning`}
          tone={snapshot.statusCounts.offline > 0 ? "warning" : "success"}
        />
      </div>
    </div>
  );
}

function ResponderSummary({
  overview,
  state,
  onNavigate,
}: {
  overview: ResponderOverview;
  state: DashboardState;
  onNavigate: (module: DashboardModule) => void;
}) {
  const available = state.responders
    .filter((responder) => responder.status === "available" || responder.status === "on-duty")
    .slice(0, 5);
  return (
    <div className={styles.responderSummary}>
      <div className={styles.responderHero}>
        <span className={styles.responderHeroIcon}>
          <UsersRound size={20} />
        </span>
        <div>
          <strong>{overview.available}</strong>
          <span>available for dispatch</span>
        </div>
        <StatusBadge tone={overview.available > 0 ? "success" : "warning"} dot={false}>
          {overview.onDuty} on duty
        </StatusBadge>
      </div>
      <div className={styles.responderGrid}>
        <div>
          <span>Dispatched</span>
          <strong>{overview.dispatched}</strong>
        </div>
        <div>
          <span>Responding</span>
          <strong>{overview.responding}</strong>
        </div>
        <div>
          <span>On scene</span>
          <strong>{overview.onScene}</strong>
        </div>
        <div>
          <span>Off duty</span>
          <strong>{overview.offDuty}</strong>
        </div>
      </div>
      <div className={styles.availableList}>
        {available.map((responder) => (
          <div key={responder.id}>
            <span className={styles.responderAvatar}>{responder.rank.slice(0, 2)}</span>
            <span>
              <strong>{responder.name}</strong>
              <small>
                {responder.team} · {responder.rank}
              </small>
            </span>
            <StatusBadge
              tone={responder.status === "available" ? "success" : "info"}
              dot={false}
            >
              {responder.status === "available" ? "Ready" : "On duty"}
            </StatusBadge>
          </div>
        ))}
      </div>
      <div className={styles.cardFooterRow}>
        <button
          type="button"
          className={styles.textButton}
          onClick={() => onNavigate("responders")}
        >
          Open responder roster <ArrowUpRight size={12} />
        </button>
        {overview.pendingBackupRequests > 0 ? (
          <StatusBadge tone="warning" dot={false}>
            {overview.pendingBackupRequests} backup request
            {overview.pendingBackupRequests === 1 ? "" : "s"}
          </StatusBadge>
        ) : null}
      </div>
    </div>
  );
}

function ActivityFeed({
  state,
  onNavigate,
}: {
  state: DashboardState;
  onNavigate: (module: DashboardModule) => void;
}) {
  const items = state.activities.slice(0, 8);
  return (
    <div className={styles.activityFeed}>
      {items.map((activity) => (
        <div className={styles.activityItem} data-tone={activity.tone} key={activity.id}>
          <span className={styles.activityIcon}>
            {activity.tone === "critical" ? (
              <Flame size={13} />
            ) : activity.tone === "warning" ? (
              <ShieldAlert size={13} />
            ) : activity.tone === "success" ? (
              <CheckCircle2 size={13} />
            ) : activity.tone === "info" ? (
              <Siren size={13} />
            ) : (
              <Activity size={13} />
            )}
          </span>
          <div>
            <strong>{activity.title}</strong>
            <p>{activity.description}</p>
            <span>
              {activity.establishmentName ? `${activity.establishmentName} · ` : ""}
              {formatRelativeTime(activity.createdAt)}
            </span>
          </div>
        </div>
      ))}
      <div className={styles.cardFooterRow}>
        <button
          type="button"
          className={styles.textButton}
          onClick={() => onNavigate("audit-logs")}
        >
          Open audit logs <ArrowUpRight size={12} />
        </button>
      </div>
    </div>
  );
}

export function OverviewView({
  state,
  runtime,
  cards,
  activeIncidents,
  snapshot,
  responderOverview,
  analytics,
  reportingYears,
  onYearChange,
  actions,
  onNavigate,
  routeRequest,
  onHeartbeatSweep,
}: {
  state: DashboardState;
  runtime: EstablishmentRuntime[];
  cards: SummaryCard[];
  activeIncidents: Incident[];
  snapshot: DeviceHealthSnapshot;
  responderOverview: ResponderOverview;
  analytics: AnnualAnalytics;
  reportingYears: number[];
  onYearChange: (year: number) => void;
  actions: IncidentActions;
  onNavigate: (module: DashboardModule) => void;
  routeRequest: MapRouteRequest | null;
  onHeartbeatSweep: () => void;
}) {
  const pendingDispatch = activeIncidents.filter((incident) =>
    ["confirmed", "acknowledged"].includes(incident.status),
  ).length;
  const pendingVerification = activeIncidents.filter(
    (incident) => incident.status === "pending-verification",
  ).length;
  const nextAction = activeIncidents
    .map((incident) => ({ incident, action: getIncidentProgressAction(incident) }))
    .find((entry) => entry.action);

  return (
    <div className={styles.viewStack}>
      <PageHeading
        eyebrow="Valencia City, Bukidnon"
        title="Emergency monitoring overview"
        description="City-wide fire monitoring, active incident response, and connected device health. Every record and action in this console is simulated."
      />

      <div className={styles.summaryGrid}>
        {cards.map((card) => (
          <SummaryCardButton card={card} key={card.id} onNavigate={onNavigate} />
        ))}
      </div>

      <div className={styles.overviewMain}>
        <SectionCard
          className={styles.mapOverviewCard}
          title="Live operations map"
          subtitle="Establishments, active incidents, responders, and the BFP station across Valencia City."
          eyebrow="Geospatial monitoring"
          action={
            <button
              type="button"
              className={styles.textButton}
              onClick={() => onNavigate("live-monitoring")}
            >
              Full map <ArrowUpRight size={12} />
            </button>
          }
          bodyClassName={styles.mapCardBody}
        >
          <MapPanel
            state={state}
            runtime={runtime}
            routeRequest={routeRequest}
            onOpenIncident={actions.onOpenIncident}
            onAcknowledgeIncident={actions.onAcknowledge}
            onVerifyIncident={actions.onVerify}
            onAssignResponders={actions.onAssign}
            onNavigateModule={onNavigate}
            onHeartbeatSweep={onHeartbeatSweep}
          />
        </SectionCard>

        <SectionCard
          className={styles.incidentOverviewCard}
          title="Active incidents"
          subtitle={`${activeIncidents.length} open records · ${pendingVerification} awaiting verification · ${pendingDispatch} awaiting dispatch`}
          eyebrow="Response queue"
          action={
            <button
              type="button"
              className={styles.textButton}
              onClick={() => onNavigate("incidents")}
            >
              All incidents <ArrowUpRight size={12} />
            </button>
          }
        >
          <IncidentQueue
            incidents={activeIncidents}
            state={state}
            actions={actions}
            onOpenModule={() => onNavigate("incidents")}
          />
        </SectionCard>
      </div>

      <div className={styles.overviewTriple}>
        <DeviceHealthChart
          snapshot={snapshot}
          footer={<InfrastructureHealth snapshot={snapshot} />}
        />
        <SectionCard
          className={styles.overviewStackCard}
          bodyClassName={styles.overviewStackBody}
          title="Responder readiness"
          subtitle="Current BFP Valencia City availability and deployment state."
          eyebrow="Response overview"
          action={
            <button
              type="button"
              className={styles.iconGhost}
              onClick={() => onNavigate("responders")}
              aria-label="Open responder roster"
            >
              <ArrowUpRight size={14} />
            </button>
          }
        >
          <ResponderSummary
            overview={responderOverview}
            state={state}
            onNavigate={onNavigate}
          />
        </SectionCard>

        <SectionCard
          className={`${styles.activityOverviewCard} ${styles.overviewStackCard}`}
          bodyClassName={styles.overviewStackBody}
          title="Activity stream"
          subtitle="Latest simulated monitoring, dispatch, and device events."
          eyebrow="Live audit trail"
          action={
            <button
              type="button"
              className={styles.textButton}
              onClick={() => onNavigate("audit-logs")}
            >
              View all <ArrowUpRight size={12} />
            </button>
          }
        >
          <ActivityFeed state={state} onNavigate={onNavigate} />
        </SectionCard>
      </div>

      <div className={styles.analyticsPreviewHead}>
        <div>
          <span className={styles.pageEyebrow}>Analytics preview</span>
          <h2>Incident and response performance</h2>
          <p>
            January–December reporting for {analytics.year}. Future months remain
            unavailable rather than zero.
          </p>
        </div>
        <div className={styles.analyticsPreviewActions}>
          <YearSelect
            years={reportingYears}
            value={analytics.year}
            onChange={onYearChange}
          />
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={() => onNavigate("reports")}
          >
            Full analytics <ArrowUpRight size={12} />
          </button>
        </div>
      </div>

      <div className={styles.analyticsGrid}>
        <MonthlyIncidentsChart data={analytics.incidents} year={analytics.year} />
        <ResponseTimeChart
          data={analytics.responseTimes}
          year={analytics.year}
          targetMinutes={state.settings.responseTimeTargetMinutes}
        />
      </div>

      <div className={styles.insightStrip}>
        <div>
          <span className={styles.insightIcon}>
            <Zap size={16} />
          </span>
          <div>
            <strong>
              {analytics.summary.averageResponseMinutes === null
                ? "Response average unavailable"
                : `${formatMinutes(analytics.summary.averageResponseMinutes)} average response`}
            </strong>
            <p>
              {analytics.summary.highestMonthLabel
                ? `${analytics.summary.highestMonthLabel} recorded the highest alert volume (${analytics.summary.highestMonthAlerts}).`
                : "No alert-volume peak is available for this reporting year."}
            </p>
          </div>
        </div>
        <div className={styles.insightMetrics}>
          <MiniMetric
            label="Resolution rate"
            value={formatPercent(analytics.summary.resolutionRate)}
            meta={`${analytics.summary.totalResolved} of ${analytics.summary.totalConfirmed} confirmed`}
            tone="success"
          />
          <MiniMetric
            label="False alarms"
            value={analytics.summary.totalFalseAlarms}
            meta={`${analytics.summary.totalAlerts} total alerts`}
            tone="warning"
          />
          <MiniMetric
            label="Next response step"
            value={nextAction?.action?.label ?? "No pending action"}
            meta={
              nextAction
                ? `${nextAction.incident.reference} · ${nextAction.incident.establishmentName}`
                : "All active records are stable"
            }
            tone={nextAction ? "info" : "success"}
          />
        </div>
      </div>

      <div className={styles.disclaimerBar}>
        <ShieldAlert size={14} />
        <span>
          <strong>Simulation only.</strong> This console does not trigger alarms,
          silence sounders, activate sprinklers, or dispatch real responders. Use
          emergency services for an actual fire.
        </span>
        <button
          type="button"
          className={styles.textButton}
          onClick={() => onNavigate("settings")}
        >
          Simulation settings
        </button>
      </div>
    </div>
  );
}
