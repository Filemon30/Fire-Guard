import type { ResponderOverview } from "@/features/fire-responders/types";
import type { Incident } from "@/features/incidents-reports/types";
import type { EstablishmentRuntime } from "@/features/establishments/types";
import type { DashboardState } from "@/store/types";
import type { SummaryCard } from "@/features/dashboard/types";
import { currentPhtParts, phtParts } from "@/utils/admin-format";

export function getSummaryCards(
  state: Pick<DashboardState, "devices" | "incidents">,
  runtime: EstablishmentRuntime[],
  activeIncidents: Incident[],
  responderOverview: ResponderOverview,
): SummaryCard[] {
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
      value: runtime.length,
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
      value: responderOverview.available,
      support: `${responderOverview.onDuty} on duty · ${responderOverview.dispatched + responderOverview.responding} deployed`,
      tone: "amber",
      statusLabel: "Dispatch ready",
      targetModule: "dispatch",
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
