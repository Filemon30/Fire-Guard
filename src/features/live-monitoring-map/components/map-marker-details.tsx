import Link from "next/link";
import {
  Building2,
  Radio,
  Search,
  TriangleAlert,
  UserRound,
  X,
} from "lucide-react";
import {
  canAcknowledgeIncident,
  canAssignResponders,
  canVerifyIncident,
} from "@/features/incidents-reports/services/incidents";
import { getEstablishmentRecordPath } from "@/features/establishment-owners/navigation";
import {
  INCIDENT_STATUS_LABELS,
  formatDurationBetween,
  formatPhtDateTime,
  formatPhtTime,
  formatRelativeTime,
} from "@/utils/admin-format";
import type { MapMarker, MonitoringMapProps } from "../types";
import { useNow } from "@/hooks/use-now";
import styles from "./monitoring-map.module.css";


export function MapMarkerDetails({
  selectedMarker,
  state,
  runtime,
  onOpenIncident,
  onAcknowledgeIncident,
  onVerifyIncident,
  onAssignResponders,
  onNavigateModule,
  onClose,
}: Pick<MonitoringMapProps,
  "state" | "runtime" | "onOpenIncident" | "onAcknowledgeIncident" | "onVerifyIncident" |
  "onAssignResponders" | "onNavigateModule"
> & {
  selectedMarker: MapMarker;
  onClose: () => void;
}) {
  const now = useNow(15_000);
  const activeIncidentMarker = selectedMarker.layer === "incidents";
  const selectedEstablishment =
    (selectedMarker.layer === "establishments" || activeIncidentMarker)
      ? runtime.find((item) => item.id === selectedMarker.entityId) ?? null
      : null;
  const selectedIncident = selectedMarker?.incidentId
    ? state.incidents.find((incident) => incident.id === selectedMarker.incidentId) ?? null
    : null;
  const selectedPanel = selectedEstablishment
    ? state.devices.find(
        (device) =>
          device.kind === "control-panel" &&
          device.establishmentId === selectedEstablishment.id,
      ) ?? null
    : null;
  const selectedSprinkler = selectedEstablishment
    ? state.devices.find(
        (device) =>
          device.kind === "sprinkler-controller" &&
          device.establishmentId === selectedEstablishment.id,
      ) ?? null
    : null;

  return (
    <aside className={styles.detailCard} aria-live="polite">
      <div className={styles.detailTop}>
        <div>
          <div className={styles.detailKind}>
            <i className={styles.legendDot} data-tone={selectedMarker.tone} />
            {selectedMarker.layer === "establishments"
              ? "Establishment"
              : selectedMarker.layer === "incidents"
                ? "Active incident"
                : selectedMarker.label}
          </div>
          <h3>{selectedMarker.title}</h3>
          <address>{selectedMarker.subtitle}</address>
        </div>
        <button
          type="button"
          className={styles.iconOnly}
          onClick={onClose}
          aria-label="Close map details"
        >
          <X size={13} />
        </button>
      </div>
      <div className={styles.detailBody}>
        {selectedEstablishment ? (
          <>
            <div className={styles.detailGrid}>
              <div className={styles.detailField} data-wide="true">
                <span>Owner</span>
                <strong>{selectedEstablishment.owner}</strong>
              </div>
              <div className={styles.detailField} data-wide="true">
                <span>Address</span>
                <strong>{selectedEstablishment.address}, {selectedEstablishment.barangay}</strong>
              </div>
              <div className={styles.detailField}>
                <span>Coordinates</span>
                <strong>
                  {selectedEstablishment.latitude.toFixed(5)},{" "}
                  {selectedEstablishment.longitude.toFixed(5)}
                </strong>
              </div>
              <div className={styles.detailField}>
                <span>Floors</span>
                <strong>{selectedEstablishment.floors.length}</strong>
              </div>
              <div className={styles.detailField}>
                <span>Control panels</span>
                <strong>{selectedEstablishment.panels}</strong>
              </div>
              <div className={styles.detailField}>
                <span>Smoke / heat</span>
                <strong>
                  {selectedEstablishment.smokeDetectors} / {selectedEstablishment.heatDetectors}
                </strong>
              </div>
              <div className={styles.detailField}>
                <span>Monitoring status</span>
                <strong>{selectedEstablishment.statusNote}</strong>
              </div>
              <div className={styles.detailField}>
                <span>Last heartbeat</span>
                <strong>
                  {selectedEstablishment.lastHeartbeat
                    ? `${formatRelativeTime(selectedEstablishment.lastHeartbeat, now)} · ${formatPhtTime(selectedEstablishment.lastHeartbeat)}`
                    : "Unavailable"}
                </strong>
              </div>
              <div className={styles.detailField} data-wide="true">
                <span>Current incident status</span>
                <strong>
                  {selectedIncident
                    ? `${selectedIncident.reference} · ${INCIDENT_STATUS_LABELS[selectedIncident.status]}`
                    : "No active incident"}
                </strong>
              </div>
            </div>
            <p className={styles.detailNote}>
              <Radio size={11} aria-hidden="true" />
              {selectedPanel?.status === "offline"
                ? "Panel is offline. Local alarms operate independently of this dashboard."
                : "Device information is simulated and does not control physical hardware."}
            </p>
            {!activeIncidentMarker && <div className={styles.detailActions}>
              <Link
                className={styles.btnSmall}
                href={getEstablishmentRecordPath(selectedEstablishment.id)}
              >
                <Building2 size={11} /> View establishment
              </Link>
              {selectedMarker.tone === "offline" && (
                <button
                  type="button"
                  className={styles.btnSmall}
                  onClick={() => onNavigateModule("control-panels")}
                >
                  <Radio size={11} /> View devices
                </button>
              )}
            </div>}
          </>
        ) : null}

        {selectedIncident ? (
          <>
            <div className={styles.detailGrid}>
              <div className={styles.detailField}>
                <span>Reference</span>
                <strong>{selectedIncident.reference}</strong>
              </div>
              <div className={styles.detailField}>
                <span>Status</span>
                <strong>{INCIDENT_STATUS_LABELS[selectedIncident.status]}</strong>
              </div>
              <div className={styles.detailField} data-wide="true">
                <span>Location</span>
                <strong>
                  {selectedIncident.floor} · Room {selectedIncident.room} · {selectedIncident.zone}
                </strong>
              </div>
              <div className={styles.detailField} data-wide="true">
                <span>Triggered detector</span>
                <strong>{selectedIncident.detectorLabel}</strong>
              </div>
              <div className={styles.detailField}>
                <span>Detected</span>
                <strong>{formatPhtDateTime(selectedIncident.detectedAt)}</strong>
              </div>
              <div className={styles.detailField}>
                <span>Duration</span>
                <strong>{formatDurationBetween(selectedIncident.detectedAt, now)}</strong>
              </div>
              <div className={styles.detailField}>
                <span>Verification</span>
                <strong>
                  {selectedIncident.verifiedAt
                    ? formatPhtTime(selectedIncident.verifiedAt)
                    : "Pending"}
                </strong>
              </div>
              <div className={styles.detailField}>
                <span>Response</span>
                <strong>
                  {selectedIncident.assignedResponderIds.length > 0
                    ? INCIDENT_STATUS_LABELS[selectedIncident.status]
                    : "Unassigned"}
                </strong>
              </div>
              <div className={styles.detailField} data-wide="true">
                <span>Sprinkler activation</span>
                <strong>
                  {selectedSprinkler?.sprinkler?.status === "activated"
                    ? `Activated · ${selectedSprinkler.sprinkler.zone ?? "zone unavailable"}`
                    : selectedSprinkler?.sprinkler?.status === "unavailable"
                      ? "Telemetry unavailable"
                      : selectedSprinkler?.sprinkler?.status ?? "Unavailable"}
                </strong>
              </div>
            </div>
            <p className={styles.detailNote}>
              <TriangleAlert size={11} aria-hidden="true" />
              Simulated emergency workflow. No alarm or sprinkler controls are available, and no responder is actually dispatched.
            </p>
            <div className={styles.detailActions}>
              {!activeIncidentMarker && <button
                type="button"
                className={styles.btnSmall}
                data-variant="primary"
                onClick={() => onOpenIncident(selectedIncident.id)}
              >
                <Search size={11} /> View incident
              </button>}
              {canVerifyIncident(selectedIncident) ? (
                <>
                  <button
                    type="button"
                    className={styles.btnSmall}
                    onClick={() => onVerifyIncident(selectedIncident.id, "confirmed")}
                  >
                    <TriangleAlert size={11} /> Verify
                  </button>
                  <button
                    type="button"
                    className={styles.btnSmall}
                    onClick={() => onVerifyIncident(selectedIncident.id, "false-alarm")}
                  >
                    False alarm
                  </button>
                </>
              ) : null}
              {canAcknowledgeIncident(selectedIncident) ? (
                <button
                  type="button"
                  className={styles.btnSmall}
                  onClick={() => onAcknowledgeIncident(selectedIncident.id)}
                >
                  Acknowledge
                </button>
              ) : null}
              {canAssignResponders(selectedIncident) ? (
                <button
                  type="button"
                  className={styles.btnSmall}
                  onClick={() => onAssignResponders(selectedIncident.id)}
                >
                  <UserRound size={11} /> Assign responders
                </button>
              ) : null}
            </div>
          </>
        ) : null}
      </div>
    </aside>
  );
}
