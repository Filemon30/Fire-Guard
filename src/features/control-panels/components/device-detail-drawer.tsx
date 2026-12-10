import {
  ArrowUpRight,
  BatteryCharging,
  Droplets,
  Gauge,
  Power,
  Radio,
  Router,
  ShieldAlert,
  Signal,
  Wifi,
  WifiOff,
  X,
  Zap,
} from "lucide-react";
import type { DashboardState } from "@/store/types";
import type { DashboardModule } from "@/config/admin-navigation";
import type { ReactNode } from "react";
import { DetailModal } from "@/components/modals/detail-modal";
import {
  DEVICE_STATUS_LABELS,
  SPRINKLER_STATUS_LABELS,
  UPS_STATUS_LABELS,
  formatPhtDateTime,
  formatRelativeTime,
} from "@/utils/admin-format";
import { getDeviceSummaryLabel } from "@/features/control-panels/services/devices";
import { ProgressBar, StatusBadge } from "@/components/ui/admin-ui";
import styles from "@/styles/admin.module.css";

import { signalLabel, STATUS_TONE } from "../utils/device-display";
import { RegistryMonitoringControls } from "@/features/establishments/components/registry-monitoring-controls";

export function DeviceDetailDrawer({
  state,
  deviceId,
  onClose,
  onNavigate,
  onManage,
  presentation = "drawer",
  connectedSensors,
}: {
  state: DashboardState;
  deviceId: string;
  onClose: () => void;
  onNavigate: (module: DashboardModule) => void;
  onManage?: (id: string) => void;
  presentation?: "drawer" | "modal";
  connectedSensors?: ReactNode;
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
  const linkedDetectors = device.kind === "control-panel" ? state.devices.filter((item) =>
    item.panelId === device.id && (item.kind === "smoke-detector" || item.kind === "heat-detector"),
  ) : [];
  const modal = presentation === "modal";

  return (
    <DeviceDetailSurface modal={modal} onClose={onClose}>
        <header className={styles.drawerHeader}>
          <div>
            <span className={styles.drawerEyebrow}>
              <Radio size={12} /> {modal ? "Control Panel" : "Connected device"}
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
              {!modal && <>
                <div>
                  <span>Model</span>
                  <strong>{device.model}</strong>
                </div>
                <div>
                  <span>Firmware</span>
                  <strong>{device.firmware}</strong>
                </div>
              </>}
              <div>
                <span>Zone</span>
                <strong>{device.zone}</strong>
              </div>
              {!modal && <>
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
              </>}
              <div className={styles.detailWide}>
                <span>Establishment</span>
                <strong>
                  {establishment?.name} · {establishment?.barangay}
                </strong>
              </div>
            </div>
          </section>

          {modal && connectedSensors && (
            <section className={styles.drawerSection}>
              <h3>Connected Sensors</h3>
              {connectedSensors}
            </section>
          )}

          {!modal && device.wifi ? (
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

          {!modal && device.ups ? (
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

          {establishment?.registration && (
            <section className={styles.drawerSection}>
              <h3>Registration and placement</h3>
              <p>{device.zone}{device.installationDescription ? ` · ${device.installationDescription}` : ""}</p>
              {device.channel && <p>Channel {device.channel}</p>}
              {device.serialNumber && <p>Serial number {device.serialNumber}</p>}
              {!modal && linkedDetectors.length > 0 && <ul>{linkedDetectors.map((sensor) => (
                <li key={sensor.id}>{sensor.id} · Channel {sensor.channel ?? "—"} · {sensor.zone}</li>
              ))}</ul>}
            </section>
          )}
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
          {establishment && onManage && <button type="button" className={styles.btnSecondary} onClick={() => onManage(establishment.id)}>
            <Radio size={13} /> Manage assignments
          </button>}
          {establishment && <RegistryMonitoringControls establishment={establishment} allowMaintenanceStart={!modal} />}
          {!modal && <>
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
          </>}
        </footer>
    </DeviceDetailSurface>
  );
}

function DeviceDetailSurface({ modal, onClose, children }: { modal: boolean; onClose: () => void; children: ReactNode }) {
  if (modal) return <DetailModal labelledBy="device-drawer-title" onClose={onClose}>{children}</DetailModal>;

  return (
    <div className={styles.drawerOverlay} role="presentation" onMouseDown={onClose}>
      <aside className={styles.drawer} role="dialog" aria-modal="true" aria-labelledby="device-drawer-title"
        onMouseDown={(event) => event.stopPropagation()}>
        {children}
      </aside>
    </div>
  );
}
