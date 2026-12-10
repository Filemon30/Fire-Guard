"use client";

import { useAdminConsole } from "@/providers/admin-context";
import { useMemo, useState } from "react";
import {
  ChevronRight,
  CircleGauge,
  Radio,
  RefreshCw,
  Search,
  ShieldCheck,
  TriangleAlert,
  Wifi,
  WifiOff,
  X,
  Zap,
} from "lucide-react";
import type { DeviceHealthStatus, DeviceKind } from "./types";
import { DEVICE_STATUS_LABELS, formatRelativeTime } from "@/utils/admin-format";
import { getDeviceRows, getDeviceSummaryLabel } from "@/features/control-panels/services/devices";
import { Pagination } from "@/components/tables/pagination";
import { EmptyState, PageHeading, SectionCard, StatusBadge } from "@/components/ui/admin-ui";
import styles from "@/styles/admin.module.css";

const PAGE_SIZE = 12;

import { KIND_LABELS, STATUS_TONE } from "./utils/device-display";

import { DeviceDetailDrawer } from "./components/device-detail-drawer";

export function ControlPanelsView() {
  const { state, snapshot, navigate: onNavigate, actions } = useAdminConsole();
  const rows = useMemo(
    () => getDeviceRows({ devices: state.devices, establishments: state.establishments }),
    [state.devices, state.establishments],
  );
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
            <p>
              Device registration, pairing, and assignment records are read-only in
              this administrator console. The future Establishment Owner account will
              register and pair control panels and sensors.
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
