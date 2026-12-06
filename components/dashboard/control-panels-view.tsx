"use client";

import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  BatteryCharging,
  ChevronRight,
  CircleGauge,
  Droplets,
  Gauge,
  Power,
  Radio,
  RefreshCw,
  Router,
  Search,
  ShieldAlert,
  ShieldCheck,
  Signal,
  TriangleAlert,
  Wifi,
  WifiOff,
  X,
  Zap,
} from "lucide-react";
import type { DashboardModule, DashboardState } from "@/types/dashboard";
import type { DeviceHealthStatus, DeviceKind } from "@/types/device";
import {
  DEVICE_STATUS_LABELS,
  SPRINKLER_STATUS_LABELS,
  UPS_STATUS_LABELS,
  formatPhtDateTime,
  formatRelativeTime,
} from "@/lib/dashboard-utils";
import { getDeviceHealthSnapshot } from "@/services/dashboard.service";
import { getDeviceRows, getDeviceSummaryLabel } from "@/services/device.service";
import {
  EmptyState,
  PageHeading,
  Pagination,
  ProgressBar,
  SectionCard,
  StatusBadge,
} from "./dashboard-ui";
import type { DashboardActions } from "./actions";
import styles from "./dashboard.module.css";

const PAGE_SIZE = 12;

const STATUS_TONE: Record<DeviceHealthStatus, "success" | "warning" | "critical" | "offline" | "info"> = {
  online: "success",
  offline: "offline",
  warning: "warning",
  alert: "critical",
  maintenance: "info",
};

const KIND_LABELS: Record<DeviceKind, string> = {
  "control-panel": "Control panel",
  "smoke-detector": "Smoke detector",
  "heat-detector": "Heat detector",
  "sprinkler-controller": "Sprinkler controller",
};

function signalLabel(dbm: number | null) {
  if (dbm === null) return "Unavailable";
  if (dbm >= -55) return "Excellent";
  if (dbm >= -67) return "Good";
  if (dbm >= -75) return "Fair";
  return "Weak";
}

function DeviceDetailDrawer({
  state,
  deviceId,
  onClose,
  onNavigate,
}: {
  state: DashboardState;
  deviceId: string;
  onClose: () => void;
  onNavigate: (module: DashboardModule) => void;
}) {
  const device = state.devices.find((item) => item.id === deviceId) ?? null;
  if (!device) return null;
  const establishment = state.establishments.find(
    (item) => item.id === device.establishmentId,
  );
  const parentPanel = device.panelId
    ? state.devices.find((item) => item.id === device.panelId) ?? null
    : null;
  const tone = STATUS_TONE[device.status];

  return (
    <div className={styles.drawerOverlay} role="presentation" onMouseDown={onClose}>
      <aside
        className={styles.drawer}
        role="dialog"
        aria-modal="true"
        aria-labelledby="device-drawer-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className={styles.drawerHeader}>
          <div>
            <span className={styles.drawerEyebrow}>
              <Radio size={12} /> Connected device
            </span>
            <h2 id="device-drawer-title">{device.label}</h2>
            <p>{establishment?.name ?? "Unknown establishment"}</p>
          </div>
          <button
            type="button"
            className={styles.iconButton}
            onClick={onClose}
            aria-label="Close device details"
          >
            <X size={16} />
          </button>
        </header>
        <div className={styles.drawerScroll}>
          <div className={styles.drawerBadgeRow}>
            <StatusBadge tone={tone} pulse={device.status === "alert"}>
              {DEVICE_STATUS_LABELS[device.status]}
            </StatusBadge>
            <StatusBadge tone="neutral" dot={false}>
              {getDeviceSummaryLabel(device)}
            </StatusBadge>
            <StatusBadge tone="info" dot={false}>
              {device.zone}
            </StatusBadge>
          </div>

          <section className={styles.drawerSection}>
            <h3>Hardware record</h3>
            <div className={styles.detailGrid}>
              <div>
                <span>Device ID</span>
                <strong className={styles.mono}>{device.id}</strong>
              </div>
              <div>
                <span>Model</span>
                <strong>{device.model}</strong>
              </div>
              <div>
                <span>Firmware</span>
                <strong>{device.firmware}</strong>
              </div>
              <div>
                <span>Zone</span>
                <strong>{device.zone}</strong>
              </div>
              <div>
                <span>Parent panel</span>
                <strong>{parentPanel?.label ?? "None"}</strong>
              </div>
              <div>
                <span>Last heartbeat</span>
                <strong>
                  {formatRelativeTime(device.lastHeartbeat)} · {formatPhtDateTime(device.lastHeartbeat)}
                </strong>
              </div>
              <div className={styles.detailWide}>
                <span>Establishment</span>
                <strong>
                  {establishment?.name} · {establishment?.barangay}
                </strong>
              </div>
            </div>
          </section>

          {device.wifi ? (
            <section className={styles.drawerSection}>
              <h3>Wi-Fi telemetry</h3>
              <div className={styles.telemetryBlock}>
                <div className={styles.telemetryHead}>
                  <span className={styles.telemetryIcon}>
                    {device.wifi.connected ? <Wifi size={14} /> : <WifiOff size={14} />}
                  </span>
                  <div>
                    <strong>{device.wifi.connected ? "Connected" : "Disconnected"}</strong>
                    <span>{device.wifi.ssid}</span>
                  </div>
                  <StatusBadge tone={device.wifi.connected ? "success" : "offline"} dot={false}>
                    {signalLabel(device.wifi.signalDbm)}
                  </StatusBadge>
                </div>
                <div className={styles.signalRow}>
                  <Signal size={13} />
                  <strong>
                    {device.wifi.signalDbm === null
                      ? "Signal unavailable"
                      : `${device.wifi.signalDbm} dBm`}
                  </strong>
                  <ProgressBar
                    value={
                      device.wifi.signalDbm === null
                        ? 0
                        : Math.max(6, Math.min(100, ((device.wifi.signalDbm + 90) / 55) * 100))
                    }
                    tone={device.wifi.connected ? "success" : "offline"}
                  />
                </div>
              </div>
            </section>
          ) : null}

          {device.ups ? (
            <section className={styles.drawerSection}>
              <h3>Power and UPS</h3>
              <div className={styles.telemetryGrid}>
                <div>
                  <span>
                    <Power size={11} /> Main power
                  </span>
                  <strong>{device.ups.mainPower.replaceAll("-", " ")}</strong>
                </div>
                <div>
                  <span>
                    <BatteryCharging size={11} /> Backup power
                  </span>
                  <strong>{device.ups.backupPower.replaceAll("-", " ")}</strong>
                </div>
                <div>
                  <span>
                    <Zap size={11} /> UPS status
                  </span>
                  <strong>{UPS_STATUS_LABELS[device.ups.status]}</strong>
                </div>
                <div>
                  <span>
                    <Gauge size={11} /> Battery
                  </span>
                  <strong>
                    {device.ups.batteryPercent === null
                      ? "Unavailable"
                      : `${device.ups.batteryPercent}%`}
                  </strong>
                </div>
              </div>
              <ProgressBar
                value={device.ups.batteryPercent ?? 0}
                tone={
                  device.ups.status === "fault"
                    ? "critical"
                    : device.ups.status === "on-battery"
                      ? "warning"
                      : "success"
                }
                label="UPS battery level"
              />
            </section>
          ) : null}

          {device.sprinkler ? (
            <section className={styles.drawerSection}>
              <h3>Sprinkler controller</h3>
              <div className={styles.telemetryBlock}>
                <div className={styles.telemetryHead}>
                  <span className={styles.telemetryIcon}>
                    <Droplets size={14} />
                  </span>
                  <div>
                    <strong>{SPRINKLER_STATUS_LABELS[device.sprinkler.status]}</strong>
                    <span>{device.sprinkler.zone ?? "Zone unavailable"}</span>
                  </div>
                  <StatusBadge
                    tone={
                      device.sprinkler.status === "fault"
                        ? "critical"
                        : device.sprinkler.status === "activated"
                          ? "warning"
                          : device.sprinkler.status === "ready"
                            ? "success"
                            : "offline"
                    }
                    dot={false}
                  >
                    Pump {device.sprinkler.pumpStatus}
                  </StatusBadge>
                </div>
                <div className={styles.telemetryGrid}>
                  <div>
                    <span>Last activated</span>
                    <strong>
                      {device.sprinkler.lastActivatedAt
                        ? formatPhtDateTime(device.sprinkler.lastActivatedAt)
                        : "No activation"}
                    </strong>
                  </div>
                  <div>
                    <span>Control mode</span>
                    <strong>Telemetry only</strong>
                  </div>
                </div>
              </div>
            </section>
          ) : null}

          <p className={styles.simulationNotice}>
            <ShieldAlert size={13} />
            <span>
              Device controls are not exposed. Status and telemetry are simulated for
              monitoring only; no physical panel, detector, or sprinkler can be
              operated from this dashboard.
            </span>
          </p>
        </div>
        <footer className={styles.drawerFooter}>
          <button
            type="button"
            className={styles.btnPrimary}
            onClick={() => onNavigate("control-panels")}
          >
            <Radio size={13} /> Device inventory
          </button>
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={() => onNavigate("establishments")}
          >
            <ArrowUpRight size={13} /> Open establishment
          </button>
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={() => onNavigate("live-monitoring")}
          >
            <Router size={13} /> Show on map
          </button>
        </footer>
      </aside>
    </div>
  );
}

export function ControlPanelsView({
  state,
  onNavigate,
  actions,
}: {
  state: DashboardState;
  onNavigate: (module: DashboardModule) => void;
  actions: DashboardActions;
}) {
  const rows = useMemo(() => getDeviceRows(state), [state]);
  const snapshot = getDeviceHealthSnapshot(state);
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<"all" | DeviceKind>("all");
  const [status, setStatus] = useState<"all" | DeviceHealthStatus>("all");
  const [page, setPage] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return rows.filter((device) => {
      if (kind !== "all" && device.kind !== kind) return false;
      if (status !== "all" && device.status !== status) return false;
      if (!term) return true;
      return [
        device.label,
        device.establishmentName,
        device.barangay,
        device.zone,
        device.model,
        device.status,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term);
    });
  }, [kind, query, rows, status]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const visible = filtered.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);
  const canDisconnect = state.devices.some(
    (device) => device.kind === "control-panel" && device.status !== "offline",
  );
  const canRestore = state.devices.some(
    (device) => device.kind === "control-panel" && device.status === "offline",
  );

  return (
    <div className={styles.viewStack}>
      <PageHeading
        eyebrow="Connected hardware"
        title="Control panels and detector health"
        description="Every panel, smoke detector, heat detector, and sprinkler controller in the monitored network, with heartbeat, Wi-Fi, UPS, and power telemetry."
        actions={
          <>
            <StatusBadge tone="warning" dot pulse>
              Simulated telemetry
            </StatusBadge>
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={() => actions.onSimulateDevice("heartbeat")}
            >
              <RefreshCw size={13} /> Heartbeat sweep
            </button>
          </>
        }
      />

      <div className={styles.statStrip}>
        <div>
          <span>Total devices</span>
          <strong>{snapshot.totalDevices}</strong>
          <small>{snapshot.totalDetectors} detectors</small>
        </div>
        <div>
          <span>Online</span>
          <strong>{snapshot.statusCounts.online}</strong>
          <small>{snapshot.statusCounts.offline} offline endpoints</small>
        </div>
        <div>
          <span>Panels online</span>
          <strong>
            {snapshot.panelsOnline}/{snapshot.panelsTotal}
          </strong>
          <small>{snapshot.wifiConnectedPanels} on Wi-Fi</small>
        </div>
        <div>
          <span>Needs attention</span>
          <strong>
            {snapshot.statusCounts.warning +
              snapshot.statusCounts.alert +
              snapshot.statusCounts.maintenance}
          </strong>
          <small>
            {snapshot.statusCounts.alert} alert · {snapshot.statusCounts.maintenance} maintenance
          </small>
        </div>
      </div>

      <SectionCard
        title="Simulated device events"
        subtitle="These controls only change local mock telemetry. No hardware command is sent."
        eyebrow="Simulation controls"
        className={styles.simulationCard}
      >
        <div className={styles.simulationActions}>
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={() => actions.onSimulateDevice("heartbeat")}
          >
            <RefreshCw size={13} /> Heartbeat sweep
          </button>
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={() => actions.onSimulateDevice("disconnect")}
            disabled={!canDisconnect}
          >
            <WifiOff size={13} /> Disconnect a panel
          </button>
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={() => actions.onSimulateDevice("restore")}
            disabled={!canRestore}
          >
            <Wifi size={13} /> Restore offline panel
          </button>
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={() => actions.onSimulateDevice("power")}
          >
            <Zap size={13} /> Simulate power event
          </button>
          <span className={styles.simulationTag}>
            <ShieldCheck size={12} /> Frontend simulation only
          </span>
        </div>
      </SectionCard>

      <SectionCard
        title="Device inventory"
        subtitle={`${filtered.length} of ${rows.length} devices match the current filters.`}
        eyebrow="Hardware registry"
        bodyClassName={styles.tableCardBody}
        action={
          <span className={styles.cardCounter}>
            <CircleGauge size={12} /> {snapshot.statusCounts.online} online
          </span>
        }
      >
        <div className={styles.tableToolbar}>
          <label className={styles.searchControl}>
            <Search size={13} />
            <input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(0);
              }}
              placeholder="Search devices, establishments, zones…"
              aria-label="Search devices"
            />
            {query ? (
              <button type="button" onClick={() => setQuery("")} aria-label="Clear search">
                <X size={11} />
              </button>
            ) : null}
          </label>
          <label className={styles.selectControl}>
            <span>Kind</span>
            <select
              value={kind}
              onChange={(event) => {
                setKind(event.target.value as "all" | DeviceKind);
                setPage(0);
              }}
            >
              <option value="all">All device kinds</option>
              {(Object.keys(KIND_LABELS) as DeviceKind[]).map((item) => (
                <option key={item} value={item}>
                  {KIND_LABELS[item]}
                </option>
              ))}
            </select>
          </label>
          <label className={styles.selectControl}>
            <span>Status</span>
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as "all" | DeviceHealthStatus);
                setPage(0);
              }}
            >
              <option value="all">All statuses</option>
              {(Object.keys(DEVICE_STATUS_LABELS) as DeviceHealthStatus[]).map((item) => (
                <option key={item} value={item}>
                  {DEVICE_STATUS_LABELS[item]}
                </option>
              ))}
            </select>
          </label>
        </div>

        {visible.length === 0 ? (
          <EmptyState
            title="No devices found"
            description="No hardware records match the selected search, kind, and status filters."
          />
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.dataTable}>
              <thead>
                <tr>
                  <th>Device</th>
                  <th>Establishment</th>
                  <th>Kind</th>
                  <th>Zone</th>
                  <th>Status</th>
                  <th>Heartbeat</th>
                  <th aria-label="Open" />
                </tr>
              </thead>
              <tbody>
                {visible.map((device) => (
                  <tr key={device.id}>
                    <td>
                      <button
                        type="button"
                        className={styles.tableEntity}
                        onClick={() => setSelectedId(device.id)}
                      >
                        <span className={styles.entityIcon}>
                          <Radio size={14} />
                        </span>
                        <span>
                          <strong>{device.label}</strong>
                          <small>{device.model} · {device.firmware}</small>
                        </span>
                      </button>
                    </td>
                    <td>{device.establishmentName}</td>
                    <td>{getDeviceSummaryLabel(device)}</td>
                    <td>{device.zone}</td>
                    <td>
                      <StatusBadge tone={STATUS_TONE[device.status]} pulse={device.status === "alert"}>
                        {DEVICE_STATUS_LABELS[device.status]}
                      </StatusBadge>
                    </td>
                    <td>
                      <span className={styles.cellMeta}>
                        {formatRelativeTime(device.lastHeartbeat)}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={styles.btnIcon}
                        onClick={() => setSelectedId(device.id)}
                        aria-label={`Open ${device.label}`}
                      >
                        <ChevronRight size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          page={currentPage}
          pageCount={pageCount}
          onChange={setPage}
          total={filtered.length}
          pageSize={PAGE_SIZE}
        />
      </SectionCard>

      <div className={styles.overviewSplit}>
        <SectionCard
          title="Power and connectivity"
          subtitle="Current summary across all control panels."
          eyebrow="Infrastructure"
        >
          <div className={styles.healthGrid}>
            <div className={styles.plainMetric}>
              <span>Wi-Fi connected</span>
              <strong>{snapshot.wifiConnectedPanels}/{snapshot.panelsTotal}</strong>
              <small>
                {snapshot.averageSignalDbm === null
                  ? "Signal unavailable"
                  : `Average ${snapshot.averageSignalDbm.toFixed(0)} dBm`}
              </small>
            </div>
            <div className={styles.plainMetric}>
              <span>UPS normal</span>
              <strong>{snapshot.upsNormal}</strong>
              <small>{snapshot.upsOnBattery} on battery</small>
            </div>
            <div className={styles.plainMetric}>
              <span>Main power</span>
              <strong>{snapshot.mainPowerOutages === 0 ? "Grid normal" : "Outage detected"}</strong>
              <small>{snapshot.backupPowerActive} backup active</small>
            </div>
            <div className={styles.plainMetric}>
              <span>Sprinklers</span>
              <strong>
                {snapshot.sprinklerCounts.ready} ready
              </strong>
              <small>
                {snapshot.sprinklerCounts.activated} activated ·{" "}
                {snapshot.sprinklerCounts.fault} fault
              </small>
            </div>
            <div className={styles.plainMetric}>
              <span>Smoke detectors</span>
              <strong>{snapshot.smokeDetectorsOperational}</strong>
              <small>Operational</small>
            </div>
            <div className={styles.plainMetric}>
              <span>Heat detectors</span>
              <strong>{snapshot.heatDetectorsOperational}</strong>
              <small>Operational</small>
            </div>
          </div>
        </SectionCard>

        <SectionCard
          title="Telemetry boundaries"
          subtitle="What this console can and cannot show."
          eyebrow="Data policy"
        >
          <div className={styles.guidanceBlock}>
            <p>
              Device health is derived from the current mock inventory. Status counts
              are mutually exclusive: online, offline, warning, alert, or maintenance.
            </p>
            <p>
              Wi-Fi, heartbeat, UPS, main power, backup power, and sprinkler data are
              display-only. Alarm triggering, silencing, reset, and physical sprinkler
              activation are intentionally unavailable.
            </p>
            <div className={styles.disclaimerInline}>
              <TriangleAlert size={13} />
              <span>
                Use real emergency services and qualified personnel for a live fire
                or hardware fault.
              </span>
            </div>
          </div>
        </SectionCard>
      </div>

      {selectedId ? (
        <DeviceDetailDrawer
          state={state}
          deviceId={selectedId}
          onClose={() => setSelectedId(null)}
          onNavigate={onNavigate}
        />
      ) : null}
    </div>
  );
}
