import type { DeviceHealthSnapshot } from "@/features/control-panels/types";
import { formatPhtTime, formatRelativeTime } from "@/utils/admin-format";
import { MiniMetric, ProgressBar } from "@/components/ui/admin-ui";
import styles from "@/styles/admin.module.css";

export function InfrastructureHealth({ snapshot }: { snapshot: DeviceHealthSnapshot }) {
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
