"use client";

import { useAdminConsole } from "@/providers/admin-context";
import { useAnnualAnalytics } from "@/features/reports-analytics/hooks/use-annual-analytics";
import { useMemo } from "react";
import { getSummaryCards } from "./services/overview";
import { ArrowUpRight, Zap } from "lucide-react";
import { formatMinutes, formatPercent } from "@/utils/admin-format";
import { MonthlyIncidentsChart } from "@/components/charts/monthly-incidents-chart";
import { ResponseTimeChart } from "@/components/charts/response-time-chart";
import { MapPanel } from "@/features/live-monitoring-map/components/map-panel";
import { IncidentQueue } from "@/features/incidents-reports/components/incident-queue";
import { YearSelect } from "@/components/forms/form-controls";
import { MiniMetric, PageHeading, SectionCard } from "@/components/ui/admin-ui";
import { getIncidentProgressAction } from "@/features/incidents-reports/services/incidents";
import styles from "@/styles/admin.module.css";

import { SummaryCardButton } from "./components/summary-card-button";

export function OverviewView() {
  const {
    state, runtime, activeIncidents, responderOverview,
    reportingYear, setReportingYear: onYearChange, actions, navigate: onNavigate,
  } = useAdminConsole();
  const { onHeartbeatSweep } = actions;
  const cards = useMemo(
    () => getSummaryCards(
      { devices: state.devices, incidents: state.incidents },
      runtime,
      activeIncidents,
      responderOverview,
    ),
    [state.devices, state.incidents, runtime, activeIncidents, responderOverview],
  );
  const analytics = useAnnualAnalytics(state.incidents, state.connectivityHistory, reportingYear);
  const reportingYears = analytics.availableYears;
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

      <div className={styles.overviewMain}>
        <SectionCard
          className={styles.mapOverviewCard}
          title="Live operations map"
          subtitle="Establishments and active incidents across Valencia City."
          eyebrow="Geospatial monitoring"
          bodyClassName={styles.mapCardBody}
        >
          <MapPanel
            state={state}
            runtime={runtime}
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
    </div>
  );
}
