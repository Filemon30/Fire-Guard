import { useState } from "react";
import { Eye } from "lucide-react";
import { EmptyState, SectionCard, StatusBadge } from "@/components/ui/admin-ui";
import { DeviceDetailDrawer } from "@/features/control-panels/components/device-detail-drawer";
import type { Device } from "@/features/control-panels/types";
import { STATUS_TONE } from "@/features/control-panels/utils/device-display";
import { useAdminConsole } from "@/providers/admin-context";
import { DEVICE_STATUS_LABELS, formatPhtDateTime } from "@/utils/admin-format";
import admin from "@/styles/admin.module.css";
import type { EstablishmentDetails } from "../../services/establishment-details";
import styles from "../../establishment-owners.module.css";
import { IconAction } from "../owner-ui";

const detectorConditions: Record<Device["status"], string> = {
  online: "Normal",
  offline: "Offline",
  alert: "Alarm Active",
  warning: "Warning",
  maintenance: "Maintenance",
};

function ConnectedSensors({ panelId, sensors, locations }: {
  panelId: string; sensors: Device[]; locations: EstablishmentDetails["locations"];
}) {
  if (!sensors.length) return <span className={styles.muted}>No connected sensors</span>;

  return (
    <ul className={styles.connectedSensors} aria-label={`Connected sensors for ${panelId}`}
      tabIndex={sensors.length > 3 ? 0 : undefined}>
      {sensors.map((sensor) => {
        const location = locations.get(sensor.id);
        const placement = [location?.floor?.label, location?.room?.name].filter(Boolean).join(" · ");
        const heat = sensor.kind === "heat-detector";
        const condition = sensor.status === "alert"
          ? heat ? "Heat Detected" : "Smoke Detected"
          : detectorConditions[sensor.status];

        return <li key={sensor.id}>
          <div className={styles.sensorHeading}>
            <strong className={`${styles.reference} ${styles.name}`}>{sensor.id}</strong>
            <StatusBadge tone={STATUS_TONE[sensor.status]}>{condition}</StatusBadge>
          </div>
          <span>{heat ? "Heat Detector" : "Photoelectric Smoke Detector"}{placement && ` · ${placement}`}</span>
          {sensor.lastHeartbeat && <time dateTime={sensor.lastHeartbeat}>{formatPhtDateTime(sensor.lastHeartbeat)}</time>}
        </li>;
      })}
    </ul>
  );
}

export function EstablishmentEquipment({ details }: { details: EstablishmentDetails }) {
  const { state, navigate } = useAdminConsole();
  const [panelId, setPanelId] = useState<string | null>(null);
  const panel = details.panels.find((device) => device.id === panelId);
  const sensorsByPanel = new Map<string, Device[]>();
  for (const sensor of details.detectors) {
    if (!sensor.panelId) continue;
    const sensors = sensorsByPanel.get(sensor.panelId);
    if (sensors) sensors.push(sensor);
    else sensorsByPanel.set(sensor.panelId, [sensor]);
  }
  return (
    <>
      <SectionCard title="Control Panels" bodyClassName={admin.tableCardBody}>
        {details.panels.length ? <div className={admin.tableWrap} tabIndex={0} role="region" aria-label="Control panel table">
          <table className={admin.dataTable} aria-label="Control panels">
            <thead><tr><th scope="col">Device Name</th><th scope="col">Assigned Floor / Area</th>
              <th scope="col">Connection Status</th><th scope="col">Connected Sensors</th><th scope="col">Actions</th></tr></thead>
            <tbody>{details.panels.map((device) => (
              <tr key={device.id}>
                <td><strong className={styles.name}>{device.label}</strong></td>
                <td>{details.locations.get(device.id)?.floor?.label || device.zone || "Unavailable"}</td>
                <td><StatusBadge tone={device.status === "alert" ? "success" : STATUS_TONE[device.status]}>
                  {device.status === "alert" ? "Online" : DEVICE_STATUS_LABELS[device.status]}
                </StatusBadge></td>
                <td>{sensorsByPanel.get(device.id)?.length ?? 0}</td>
                <td><IconAction icon={Eye} label={`View Control Panel ${device.label}`} onClick={() => setPanelId(device.id)} /></td>
              </tr>
            ))}</tbody>
          </table>
        </div> : <EmptyState title="No assigned control panels" description="Assigned panels will appear here when devices are configured." />}
      </SectionCard>
      {panel && <DeviceDetailDrawer presentation="modal" state={state} deviceId={panel.id}
        connectedSensors={<ConnectedSensors panelId={panel.id} sensors={sensorsByPanel.get(panel.id) ?? []} locations={details.locations} />}
        onNavigate={navigate} onClose={() => setPanelId(null)} />}
    </>
  );
}
