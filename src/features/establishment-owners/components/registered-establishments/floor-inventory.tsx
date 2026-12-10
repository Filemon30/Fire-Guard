import { useRef, useState } from "react";
import { ChevronDown, FileText, Layers3, Maximize, Minimize, Minus, Plus, RotateCcw, X } from "lucide-react";
import { SectionCard, StatusBadge } from "@/components/ui/admin-ui";
import { FloorPlanPreview } from "@/features/establishments/components/building/floor-plan-preview";
import type { FloorPlan, InstallationStatus } from "@/features/establishments/registration-types";
import type { Floor } from "@/features/establishments/types";
import type { Device } from "@/features/control-panels/types";
import { useFullscreen } from "@/hooks/use-fullscreen";
import admin from "@/styles/admin.module.css";
import type { EstablishmentDetails } from "../../services/establishment-details";
import styles from "../../establishment-owners.module.css";
import { IconAction } from "../owner-ui";

export function FloorInventory({ floors, details, installationStatus }: {
  floors: Floor[];
  details: EstablishmentDetails;
  installationStatus: InstallationStatus;
}) {
  return (
    <SectionCard title="Floors and Rooms">
      {floors.length ? <div className={styles.floorList}>
        {floors.map((floor) => {
          const detectors = details.detectors.filter((device) => details.locations.get(device.id)?.floor?.id === floor.id);
          return (
            <details key={floor.id} className={styles.floor}>
              <summary>
                <span className={styles.floorName}><Layers3 size={16} aria-hidden="true" /> {floor.label}</span>
                <span className={styles.floorMeta}>
                  <span>{floor.rooms.length} {floor.rooms.length === 1 ? "room" : "rooms"}</span>
                  <span>{detectors.length} {detectors.length === 1 ? "detector" : "detectors"}</span>
                  <span>{floor.plan ? "Floor plan available" : "No floor plan"}</span>
                </span>
                <ChevronDown size={16} className={styles.chevron} aria-hidden="true" />
              </summary>
              <div className={styles.floorBody}>
                {floor.description && <p>{floor.description}</p>}
                {floor.plan ? <FloorPlanDisclosure plan={floor.plan} /> : <p className={styles.muted}>No floor plan available.</p>}
                {floor.rooms.length ? <div className={admin.tableWrap} tabIndex={0} role="region" aria-label={`${floor.label} room table`}>
                  <table className={admin.dataTable} aria-label={`Monitored rooms on ${floor.label}`}>
                    <thead><tr><th scope="col">Room ID</th><th scope="col">Room Name</th><th scope="col">Room Type</th><th scope="col">Assigned Detectors</th><th scope="col">Monitoring Status</th></tr></thead>
                    <tbody>{floor.rooms.map((room) => {
                      const roomDetectors = detectors.filter((device) => details.locations.get(device.id)?.room?.id === room.id);
                      return <tr key={room.id}>
                        <td><span className={styles.reference}>{room.number || room.id}</span></td>
                        <td><strong className={styles.name}>{room.name}</strong></td>
                        <td>{room.type || "Unavailable"}</td>
                        <td>{roomDetectors.length}</td>
                        <td><RoomMonitoring detectors={roomDetectors} installationStatus={installationStatus} /></td>
                      </tr>;
                    })}</tbody>
                  </table>
                </div> : <p className={styles.muted}>No monitored rooms on this floor.</p>}
              </div>
            </details>
          );
        })}
      </div> : <p className={styles.muted}>No configured floors.</p>}
    </SectionCard>
  );
}

function RoomMonitoring({ detectors, installationStatus }: { detectors: Device[]; installationStatus: InstallationStatus }) {
  if (!detectors.length) return <StatusBadge tone="neutral">No assigned detectors</StatusBadge>;
  if (installationStatus === "under-maintenance") return <StatusBadge tone="warning">Under Maintenance</StatusBadge>;
  if (installationStatus === "pending-activation") return <StatusBadge tone="info">Pending Activation</StatusBadge>;
  const available = detectors.filter((device) => device.status !== "offline" && device.status !== "maintenance");
  if (!available.length) return detectors.every((device) => device.status === "maintenance")
    ? <StatusBadge tone="warning">Under Maintenance</StatusBadge>
    : <StatusBadge tone="offline">Offline</StatusBadge>;
  if (available.length !== detectors.length) return <StatusBadge tone="warning">Partially Offline</StatusBadge>;
  if (available.some((device) => device.status === "warning")) return <StatusBadge tone="warning">Needs Attention</StatusBadge>;
  return <StatusBadge tone="success">Monitoring</StatusBadge>;
}

function FloorPlanDisclosure({ plan }: { plan: FloorPlan }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <IconAction showLabel icon={open ? X : FileText} expanded={open}
        label={open ? "Hide Floor Plan" : "View Floor Plan"} onClick={() => setOpen(!open)} />
      {open && <FloorPlanViewer plan={plan} />}
    </div>
  );
}

function FloorPlanViewer({ plan }: { plan: FloorPlan }) {
  const target = useRef<HTMLDivElement>(null);
  const fullscreen = useFullscreen(target);
  const [zoom, setZoom] = useState(100);
  return (
    <div className={styles.planViewer} ref={target} aria-label={`Floor plan viewer for ${plan.name}`}>
      <div className={styles.planToolbar}>
        <button type="button" className={`${admin.btnSecondary} ${styles.iconAction}`} aria-label="Zoom out" title="Zoom out" disabled={zoom <= 50}
          onClick={() => setZoom(Math.max(50, zoom - 25))}><Minus size={16} aria-hidden="true" /></button>
        <span className={styles.reference} role="status">{zoom}%</span>
        <button type="button" className={`${admin.btnSecondary} ${styles.iconAction}`} aria-label="Zoom in" title="Zoom in" disabled={zoom >= 250}
          onClick={() => setZoom(Math.min(250, zoom + 25))}><Plus size={16} aria-hidden="true" /></button>
        <IconAction icon={RotateCcw} label="Reset Zoom" onClick={() => setZoom(100)} />
        <IconAction icon={fullscreen.active ? Minimize : Maximize} label={fullscreen.active ? "Exit Full Screen" : "Full-Screen View"}
          onClick={() => void fullscreen.toggle()} />
      </div>
      <div className={styles.planViewport} tabIndex={0} role="region" aria-label="Scrollable floor plan">
        <div className={styles.planScale} style={{ width: `${zoom}%`, ["--plan-zoom" as string]: zoom / 100 }}>
          <FloorPlanPreview plan={plan} />
        </div>
      </div>
    </div>
  );
}
