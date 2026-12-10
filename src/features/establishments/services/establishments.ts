import type { Device } from "@/features/control-panels/types";
import type {
  Establishment,
  EstablishmentMonitoringStatus,
  EstablishmentRuntime,
  InstallationRecord,
} from "@/features/establishments/types";
import { type Incident, isIncidentActive } from "@/features/incidents-reports/types";
import { INSTALLATION_LABELS } from "../registration-options";
import { getInstallationStatus } from "./monitoring-status";
import { getInstallationCompletionStatus } from "./installation-status";
import { getEstablishmentLayoutStatus } from "./layout-status";


const ACTIVE_FIRE_STATUSES = new Set([
  "confirmed",
  "acknowledged",
  "dispatched",
  "responding",
  "on-scene",
  "controlled",
]);

export function getEstablishmentRuntime(
  establishments: Establishment[],
  devices: Device[],
  incidents: Incident[],
  installationRecords: InstallationRecord[] = [],
): EstablishmentRuntime[] {
  return establishments.map((establishment) => {
    const establishmentDevices = devices.filter(
      (device) => device.establishmentId === establishment.id,
    );
    const panels = establishmentDevices.filter((device) => device.kind === "control-panel");
    const panel = panels[0] ?? null;
    const installationStatus = getInstallationStatus(establishment, establishmentDevices);
    const installationRecord = installationRecords.find(
      (record) => record.establishmentId === establishment.id,
    );
    const activeIncidents = incidents.filter(
      (incident) =>
        incident.establishmentId === establishment.id &&
        (isIncidentActive(incident.status) || incident.status === "pending-verification"),
    );
    const pendingIncident = activeIncidents.find(
      (incident) => incident.status === "pending-verification",
    );
    const confirmedIncident = activeIncidents.find((incident) =>
      ACTIVE_FIRE_STATUSES.has(incident.status),
    );

    const hasWarningDevice = establishmentDevices.some(
      (device) => device.status === "warning" || device.status === "maintenance",
    );
    const hasDetectorAlert = establishmentDevices.some(
      (device) =>
        device.kind !== "control-panel" &&
        device.kind !== "sprinkler-controller" &&
        device.status === "alert",
    );

    let monitoringStatus: EstablishmentMonitoringStatus = "normal";
    let statusNote = "All monitored devices reporting normally.";

    if (confirmedIncident || hasDetectorAlert) {
      monitoringStatus = "critical";
      statusNote = confirmedIncident
        ? "Confirmed incident is active at this establishment."
        : "Detector alert is active at this establishment.";
    } else if (pendingIncident) {
      monitoringStatus = "warning";
      statusNote = "Detector activation is awaiting owner verification.";
    } else if (establishment.registration && !establishment.registration.legacyHardware &&
        installationStatus !== "active-monitoring") {
      monitoringStatus = installationStatus === "offline" ? "offline" : "warning";
      statusNote = INSTALLATION_LABELS[installationStatus];
    } else if (panel?.status === "offline") {
      monitoringStatus = "offline";
      statusNote = "Control panel is offline and not reporting heartbeats.";
    } else if (panel?.status === "warning" || panel?.ups?.status === "on-battery") {
      monitoringStatus = "warning";
      statusNote = "Control panel reports a power or connectivity warning.";
    } else if (hasWarningDevice) {
      monitoringStatus = "warning";
      statusNote = "One or more devices require maintenance or attention.";
    }

    const latestHeartbeat = establishmentDevices
      .map((device) => device.lastHeartbeat)
      .filter(Boolean)
      .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())[0] ?? null;

    return {
      ...establishment,
      monitoringStatus,
      installationStatus,
      installationState: getInstallationCompletionStatus(installationRecord),
      layoutStatus: getEstablishmentLayoutStatus(establishment),
      layoutUpdatedAt: establishment.layoutUpdatedAt ?? establishment.registration?.updatedAt ?? establishment.registeredAt,
      panelId: panel?.id ?? null,
      panels: panels.length,
      smokeDetectors: establishmentDevices.filter((device) => device.kind === "smoke-detector")
        .length,
      heatDetectors: establishmentDevices.filter((device) => device.kind === "heat-detector")
        .length,
      activeIncidentId: confirmedIncident?.id ?? null,
      pendingIncidentId: pendingIncident?.id ?? null,
      lastHeartbeat: latestHeartbeat,
      statusNote,
    };
  });
}
