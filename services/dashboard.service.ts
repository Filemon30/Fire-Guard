import type {
  Device,
  DeviceHealthSnapshot,
  DeviceHealthStatus,
  SprinklerStatus,
} from "@/types/device";
import type {
  Establishment,
  EstablishmentMonitoringStatus,
  EstablishmentRuntime,
} from "@/types/establishment";
import type { DispatchAssignment, Incident } from "@/types/incident";
import { isIncidentActive } from "@/types/incident";
import type { DashboardState, SummaryCard } from "@/types/dashboard";
import type { ResponderOverview } from "@/types/responder";
import { currentPhtParts, DEVICE_STATUS_LABELS, phtParts } from "@/lib/dashboard-utils";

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
): EstablishmentRuntime[] {
  return establishments.map((establishment) => {
    const establishmentDevices = devices.filter(
      (device) => device.establishmentId === establishment.id,
    );
    const panels = establishmentDevices.filter((device) => device.kind === "control-panel");
    const panel = panels[0] ?? null;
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

export function getActiveIncidents(state: DashboardState) {
  return [...state.incidents]
    .filter(
      (incident) =>
        isIncidentActive(incident.status) || incident.status === "pending-verification",
    )
    .sort(
      (a, b) => new Date(b.detectedAt).getTime() - new Date(a.detectedAt).getTime(),
    );
}

export function getDeviceHealthSnapshot(state: DashboardState): DeviceHealthSnapshot {
  const statusCounts = {
    online: 0,
    offline: 0,
    warning: 0,
    alert: 0,
    maintenance: 0,
  } satisfies Record<DeviceHealthStatus, number>;

  state.devices.forEach((device) => {
    statusCounts[device.status] += 1;
  });

  const panels = state.devices.filter((device) => device.kind === "control-panel");
  const sprinklers = state.devices.filter((device) => device.kind === "sprinkler-controller");
  const sprinklerCounts = {
    ready: 0,
    activated: 0,
    offline: 0,
    fault: 0,
    unavailable: 0,
  } satisfies Record<SprinklerStatus, number>;
  sprinklers.forEach((device) => {
    const status = device.sprinkler?.status ?? "unavailable";
    sprinklerCounts[status] += 1;
  });

  const signalValues = panels
    .map((panel) => panel.wifi?.signalDbm ?? null)
    .filter((value): value is number => value !== null);
  const heartbeatValues = state.devices
    .map((device) => device.lastHeartbeat)
    .sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

  const detectorDevices = state.devices.filter(
    (device) => device.kind === "smoke-detector" || device.kind === "heat-detector",
  );

  return {
    totalDevices: state.devices.length,
    totalDetectors: detectorDevices.length,
    statusCounts,
    panelsTotal: panels.length,
    panelsOnline: panels.filter((panel) => panel.status !== "offline").length,
    panelsOffline: panels.filter((panel) => panel.status === "offline").length,
    smokeDetectorsOperational: state.devices.filter(
      (device) =>
        device.kind === "smoke-detector" &&
        device.status !== "offline" &&
        device.status !== "maintenance",
    ).length,
    heatDetectorsOperational: state.devices.filter(
      (device) =>
        device.kind === "heat-detector" &&
        device.status !== "offline" &&
        device.status !== "maintenance",
    ).length,
    maintenanceCount: statusCounts.maintenance,
    wifiConnectedPanels: panels.filter((panel) => panel.wifi?.connected).length,
    averageSignalDbm:
      signalValues.length > 0
        ? signalValues.reduce((sum, value) => sum + value, 0) / signalValues.length
        : null,
    latestHeartbeat: heartbeatValues[0] ?? null,
    upsNormal: panels.filter((panel) => panel.ups?.status === "normal").length,
    upsOnBattery: panels.filter((panel) => panel.ups?.status === "on-battery").length,
    upsFault: panels.filter((panel) => panel.ups?.status === "fault").length,
    mainPowerOutages: panels.filter((panel) => panel.ups?.mainPower === "outage").length,
    backupPowerActive: panels.filter((panel) => panel.ups?.backupPower === "active").length,
    sprinklerCounts,
    sprinklers: sprinklers.map((device) => ({
      id: device.id,
      establishmentId: device.establishmentId,
      establishmentName:
        state.establishments.find((item) => item.id === device.establishmentId)?.name ??
        "Unknown establishment",
      zone: device.sprinkler?.zone ?? null,
      status: device.sprinkler?.status ?? "unavailable",
      lastActivatedAt: device.sprinkler?.lastActivatedAt ?? null,
    })),
  };
}

export function getResponderOverview(state: DashboardState): ResponderOverview {
  const responders = state.responders;
  return {
    total: responders.length,
    onDuty: responders.filter((responder) => responder.status !== "off-duty").length,
    available: responders.filter((responder) => responder.status === "available").length,
    dispatched: responders.filter((responder) => responder.status === "dispatched").length,
    responding: responders.filter((responder) => responder.status === "responding").length,
    onScene: responders.filter((responder) => responder.status === "on-scene").length,
    offDuty: responders.filter((responder) => responder.status === "off-duty").length,
    pendingBackupRequests: state.notifications.filter(
      (notification) => notification.category === "backup" && !notification.read,
    ).length,
  };
}

export function getDispatchAssignments(state: DashboardState): DispatchAssignment[] {
  const activeAssignments: DispatchAssignment[] = [];
  state.incidents
    .filter((incident) =>
      ["dispatched", "responding", "on-scene", "controlled"].includes(incident.status),
    )
    .forEach((incident) => {
      incident.assignedResponderIds.forEach((responderId) => {
        const responder = state.responders.find((item) => item.id === responderId);
        if (!responder) return;
        activeAssignments.push({
          id: `${incident.id}-${responder.id}`,
          incidentId: incident.id,
          incidentReference: incident.reference,
          establishmentName: incident.establishmentName,
          responderId: responder.id,
          responderName: responder.name,
          team: responder.team,
          assignedAt: incident.dispatchAt ?? incident.detectedAt,
          status: incident.status,
        });
      });
    });
  return activeAssignments.sort(
    (a, b) => new Date(b.assignedAt).getTime() - new Date(a.assignedAt).getTime(),
  );
}

export function getSummaryCards(state: DashboardState): SummaryCard[] {
  const runtime = getEstablishmentRuntime(
    state.establishments,
    state.devices,
    state.incidents,
  );
  const activeIncidents = getActiveIncidents(state);
  const pendingIncidents = activeIncidents.filter(
    (incident) => incident.status === "pending-verification",
  );
  const panels = state.devices.filter((device) => device.kind === "control-panel");
  const offlinePanels = panels.filter((panel) => panel.status === "offline");
  const detectors = state.devices.filter(
    (device) => device.kind === "smoke-detector" || device.kind === "heat-detector",
  );
  const onlineDevices = state.devices.filter((device) => device.status !== "offline");
  const offlineDevices = state.devices.filter((device) => device.status === "offline");
  const availableResponders = state.responders.filter(
    (responder) => responder.status === "available",
  );
  const resolvedIncidents = state.incidents.filter(
    (incident) => incident.status === "resolved",
  );
  const currentYear = currentPhtParts().year;
  const resolvedThisYear = resolvedIncidents.filter(
    (incident) => phtParts(incident.detectedAt).year === currentYear,
  );
  const normalEstablishments = runtime.filter(
    (establishment) => establishment.monitoringStatus === "normal",
  );

  return [
    {
      id: "establishments",
      label: "Registered establishments",
      value: state.establishments.length,
      support: `${normalEstablishments.length} normal · ${runtime.filter((item) => item.monitoringStatus === "critical").length} incident`,
      tone: "blue",
      statusLabel: "Registry current",
      targetModule: "establishments",
      icon: "building",
    },
    {
      id: "panels",
      label: "Control panels",
      value: panels.length,
      support: `${panels.length - offlinePanels.length} online · ${offlinePanels.length} offline`,
      tone: "violet",
      statusLabel: offlinePanels.length > 0 ? "Attention needed" : "All reporting",
      targetModule: "control-panels",
      icon: "panel",
    },
    {
      id: "detectors",
      label: "Connected detectors",
      value: detectors.length,
      support: `${detectors.filter((detector) => detector.status !== "offline").length} reporting · ${detectors.filter((detector) => detector.kind === "heat-detector").length} heat`,
      tone: "cyan",
      statusLabel: "Sensor network",
      targetModule: "control-panels",
      icon: "detector",
    },
    {
      id: "active-incidents",
      label: "Active fire incidents",
      value: activeIncidents.length,
      support: `${pendingIncidents.length} awaiting verification · ${activeIncidents.filter((incident) => incident.status === "on-scene").length} on scene`,
      tone: "red",
      statusLabel: activeIncidents.length > 0 ? "Response active" : "No active fires",
      targetModule: "incidents",
      icon: "incident",
    },
    {
      id: "online-devices",
      label: "Online devices",
      value: onlineDevices.length,
      support: `${offlineDevices.length} offline · ${state.devices.length} registered`,
      tone: "green",
      statusLabel: "Connectivity nominal",
      targetModule: "control-panels",
      icon: "online",
    },
    {
      id: "offline-devices",
      label: "Offline devices",
      value: offlineDevices.length,
      support: `${offlinePanels.length} panel · ${offlineDevices.filter((device) => device.kind !== "control-panel").length} endpoints`,
      tone: "gray",
      statusLabel: offlineDevices.length > 0 ? "Needs attention" : "All connected",
      targetModule: "control-panels",
      icon: "offline",
    },
    {
      id: "available-responders",
      label: "Available responders",
      value: availableResponders.length,
      support: `${getResponderOverview(state).onDuty} on duty · ${getResponderOverview(state).dispatched + getResponderOverview(state).responding} deployed`,
      tone: "amber",
      statusLabel: "Dispatch ready",
      targetModule: "responders",
      icon: "responder",
    },
    {
      id: "resolved-incidents",
      label: "Resolved incidents",
      value: resolvedIncidents.length,
      support: `${resolvedThisYear.length} resolved in ${currentYear}`,
      tone: "teal",
      statusLabel: "Historical record",
      targetModule: "incidents",
      icon: "resolved",
    },
  ];
}

export function getDeviceStatusSummary(state: DashboardState) {
  const snapshot = getDeviceHealthSnapshot(state);
  return {
    ...snapshot,
    labels: DEVICE_STATUS_LABELS,
  };
}
