"use client";

import { useAdminConsole } from "@/providers/admin-context";
import { useAnnualAnalytics } from "@/features/reports-analytics/hooks/use-annual-analytics";
import {
  ArrowUpRight,
  BarChart3,
  CalendarRange,
  CheckCircle2,
  CircleGauge,
  Flame,
  Radio,
  ShieldAlert,
  TriangleAlert,
  Wifi,
} from "lucide-react";
import {
  formatMinutes,
  formatNumber,
  formatPercent,
  formatPhtDateTime,
  MONTHS,
} from "@/utils/admin-format";
import {
  DeviceConnectivityChart,
} from "@/features/reports-analytics/components/device-connectivity-chart";
import { DeviceHealthChart } from "@/components/charts/device-health-chart";
import {
  IncidentComparisonChart,
} from "@/features/reports-analytics/components/incident-comparison-chart";
import {
  IncidentStatusChart,
} from "@/features/reports-analytics/components/incident-status-chart";
import { MonthlyIncidentsChart } from "@/components/charts/monthly-incidents-chart";
import { ResponseTimeChart } from "@/components/charts/response-time-chart";
import { YearSelect } from "@/components/forms/form-controls";
import { MiniMetric, PageHeading, SectionCard, StatusBadge } from "@/components/ui/admin-ui";
import styles from "@/styles/admin.module.css";

export function AnalyticsView() {
  const { state, snapshot, reportingYear, setReportingYear: onYearChange, navigate: onNavigate } = useAdminConsole();
  const analytics = useAnnualAnalytics(state.incidents, state.connectivityHistory, reportingYear);
  const reportingYears = analytics.availableYears;
  const availableMonths = analytics.incidents.filter((point) => point.available).length;
  const unavailableMonths = analytics.incidents.filter((point) => !point.available).length;
  const partialMonth = analytics.incidents.find((point) => point.partial) ?? null;
  const latestActivity = state.activities[0] ?? null;

  return (
    <div className={styles.viewStack}>
      <PageHeading
        eyebrow="Reports & analytics"
        title="Annual incident and response analytics"
        description="January–December reporting for incidents, responder performance, connectivity, and device health. Figures are derived only from simulated dashboard records."
        actions={
          <>
            <StatusBadge tone="info" dot={false}>
              <BarChart3 size={12} /> Simulation records
            </StatusBadge>
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={() => onNavigate("live-monitoring")}
            >
              <ArrowUpRight size={13} /> Open live map
            </button>
          </>
        }
      />

      <SectionCard
        title="Reporting period"
        subtitle="One reporting year is shared by every incident and response chart on this page."
        eyebrow="Coverage"
        action={
          <YearSelect
            years={reportingYears}
            value={analytics.year}
            onChange={onYearChange}
          />
        }
      >
        <div className={styles.reportCoverage}>
          <div>
            <span>
              <CalendarRange size={12} /> Reporting year
            </span>
            <strong>{analytics.year}</strong>
            <small>January–December only</small>
          </div>
          <div>
            <span>
              <CheckCircle2 size={12} /> Months available
            </span>
            <strong>{availableMonths}</strong>
            <small>{unavailableMonths} future months unavailable</small>
          </div>
          <div>
            <span>
              <Flame size={12} /> Total alerts
            </span>
            <strong>{formatNumber(analytics.summary.totalAlerts)}</strong>
            <small>{formatNumber(analytics.summary.totalConfirmed)} confirmed fire</small>
          </div>
          <div>
            <span>
              <Radio size={12} /> Partial period
            </span>
            <strong>{partialMonth?.label ?? "None"}</strong>
            <small>
              {partialMonth
                ? "Current month is still in progress"
                : "All recorded months are complete"}
            </small>
          </div>
        </div>
        <p className={styles.inlineNotice}>
          <TriangleAlert size={12} />
          Months after the current PHT month are not recorded as zero. They are marked
          unavailable and excluded from chart lines and period totals.
        </p>
      </SectionCard>

      <div className={styles.statStrip}>
        <div>
          <span>Detected alerts</span>
          <strong>{formatNumber(analytics.summary.totalAlerts)}</strong>
          <small>{MONTHS[0]}–December records</small>
        </div>
        <div>
          <span>Confirmed fire</span>
          <strong>{formatNumber(analytics.summary.totalConfirmed)}</strong>
          <small>{formatNumber(analytics.summary.totalFalseAlarms)} false alarms</small>
        </div>
        <div>
          <span>Resolved</span>
          <strong>{formatNumber(analytics.summary.totalResolved)}</strong>
          <small>{formatPercent(analytics.summary.resolutionRate)} resolution rate</small>
        </div>
        <div>
          <span>Average response</span>
          <strong>{formatMinutes(analytics.summary.averageResponseMinutes)}</strong>
          <small>Verified to arrival time</small>
        </div>
      </div>

      <div className={styles.analyticsGrid}>
        <MonthlyIncidentsChart
          data={analytics.incidents}
          year={analytics.year}
        />
        <IncidentComparisonChart
          data={analytics.incidents}
          year={analytics.year}
        />
      </div>

      <div className={styles.analyticsGrid}>
        <ResponseTimeChart
          data={analytics.responseTimes}
          year={analytics.year}
          targetMinutes={state.settings.responseTimeTargetMinutes}
        />
        <DeviceConnectivityChart
          data={analytics.connectivity}
          year={analytics.year}
        />
      </div>

      <div className={styles.analyticsGrid}>
        <IncidentStatusChart
          distribution={analytics.statusDistribution}
          year={analytics.year}
        />
        <DeviceHealthChart
          snapshot={snapshot}
          footer={
            <div className={styles.healthGrid}>
              <MiniMetric
                label="Wi-Fi connected"
                value={`${snapshot.wifiConnectedPanels}/${snapshot.panelsTotal}`}
                meta={
                  snapshot.averageSignalDbm === null
                    ? "Signal unavailable"
                    : `Average ${snapshot.averageSignalDbm.toFixed(0)} dBm`
                }
                tone={snapshot.panelsOffline > 0 ? "warning" : "success"}
              />
              <MiniMetric
                label="UPS normal"
                value={snapshot.upsNormal}
                meta={`${snapshot.upsOnBattery} on battery · ${snapshot.upsFault} fault`}
                tone={snapshot.upsFault > 0 ? "critical" : "success"}
              />
              <MiniMetric
                label="Main power"
                value={snapshot.mainPowerOutages > 0 ? "Outage" : "Grid normal"}
                meta={`${snapshot.backupPowerActive} backup active`}
                tone={snapshot.mainPowerOutages > 0 ? "warning" : "success"}
              />
              <MiniMetric
                label="Sprinklers ready"
                value={snapshot.sprinklerCounts.ready}
                meta={`${snapshot.sprinklerCounts.activated} activated · ${snapshot.sprinklerCounts.fault} fault`}
                tone={snapshot.sprinklerCounts.fault > 0 ? "critical" : "success"}
              />
            </div>
          }
        />
      </div>

      <div className={styles.overviewSplit}>
        <SectionCard
          title="Annual summary"
          subtitle="Period totals from the selected reporting year."
          eyebrow="Performance"
        >
          <div className={styles.healthGrid}>
            <MiniMetric
              label="Highest alert month"
              value={analytics.summary.highestMonthLabel ?? "Unavailable"}
              meta={
                analytics.summary.highestMonthAlerts === null
                  ? "No alert-volume peak recorded"
                  : `${analytics.summary.highestMonthAlerts} detected alerts`
              }
              tone="info"
            />
            <MiniMetric
              label="False alarm share"
              value={
                analytics.summary.totalAlerts === 0
                  ? "Unavailable"
                  : formatPercent(
                      analytics.summary.totalFalseAlarms /
                        analytics.summary.totalAlerts,
                    )
              }
              meta={`${analytics.summary.totalFalseAlarms} of ${analytics.summary.totalAlerts} alerts`}
              tone="warning"
            />
            <MiniMetric
              label="Resolution rate"
              value={formatPercent(analytics.summary.resolutionRate)}
              meta={`${analytics.summary.totalResolved} resolved of ${analytics.summary.totalConfirmed} confirmed`}
              tone="success"
            />
            <MiniMetric
              label="Response target"
              value={`${state.settings.responseTimeTargetMinutes} min`}
              meta="Configured in console settings"
              tone="info"
            />
          </div>
          <p className={styles.inlineNotice}>
            <ShieldAlert size={12} />
            Values are historical mock records only. No forecasts, predictions, or
            automated recommendations are generated.
          </p>
        </SectionCard>

        <SectionCard
          title="Data interpretation"
          subtitle="How the reporting figures are assembled."
          eyebrow="Reporting notes"
        >
          <div className={styles.guidanceBlock}>
            <p>
              Incidents are grouped by detected timestamp in Philippine Standard Time.
              Chart series reflect recorded status and outcomes, not live-fire
              statistics.
            </p>
            <p>
              The current PHT month is partial. Future months are unavailable rather
              than zero so monthly averages are not distorted. Device connectivity is
              derived from the simulated monthly connectivity history.
            </p>
            <div className={styles.disclaimerInline}>
              <Wifi size={13} />
              <span>
                Last dashboard record update{" "}
                {latestActivity
                  ? formatPhtDateTime(latestActivity.createdAt)
                  : "unavailable"}
              </span>
            </div>
          </div>
        </SectionCard>
      </div>

      <div className={styles.infoStrip}>
        <CircleGauge size={14} />
        <span>
          Device health counts are mutually exclusive: online, offline, warning, alert,
          and maintenance. Every endpoint appears in exactly one category.
        </span>
        <span className={styles.infoStripMeta}>
          <BarChart3 size={12} /> {analytics.year} reporting year
        </span>
      </div>

      <div className={styles.disclaimerBar}>
        <ShieldAlert size={14} />
        <span>
          <strong>Simulation analytics.</strong> These charts document simulated
          monitoring activity only and must not be used as official emergency-service
          reporting.
        </span>
        <button
          type="button"
          className={styles.textButton}
          onClick={() => onNavigate("settings")}
        >
          Reporting settings
        </button>
      </div>
    </div>
  );
}
