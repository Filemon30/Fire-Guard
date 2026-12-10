import type { EstablishmentRuntime } from "@/features/establishments/types";
import type { DashboardState } from "@/store/types";
import { INSTALLATION_LABELS } from "@/features/establishments/registration-options";

import type { MapMarker } from "../types";

export function buildMapMarkers(
  state: Pick<DashboardState, "incidents">,
  runtime: EstablishmentRuntime[],
): MapMarker[] {
  const markers: MapMarker[] = [];
  const confirmedByEstablishment = new Map<string, string>();

  runtime.forEach((establishment) => {
    if (establishment.activeIncidentId) {
      confirmedByEstablishment.set(establishment.id, establishment.activeIncidentId);
    }
  });

  runtime.forEach((establishment) => {
    if (confirmedByEstablishment.has(establishment.id)) return;
    const tone =
      establishment.monitoringStatus === "offline"
        ? "offline"
        : establishment.monitoringStatus === "warning"
          ? "warning"
          : "normal";
    markers.push({
      id: `est-marker-${establishment.id}`,
      layer: "establishments",
      entityId: establishment.id,
      incidentId: establishment.pendingIncidentId,
      latitude: establishment.latitude,
      longitude: establishment.longitude,
      title: establishment.name,
      subtitle: `${establishment.barangay} · ${establishment.statusNote}`,
      tone,
      label: establishment.registration && !establishment.pendingIncidentId
        ? INSTALLATION_LABELS[establishment.installationStatus]
        : tone === "offline"
          ? "Offline panel"
          : tone === "warning"
            ? "Pending verification"
            : "Normal",
    });
  });

  state.incidents
    .filter(
      (incident) =>
        !["resolved", "false-alarm", "cancelled", "pending-verification"].includes(
          incident.status,
        ),
    )
    .forEach((incident) => {
      const establishment = runtime.find(
        (item) => item.id === incident.establishmentId,
      );
      if (!establishment) return;
      markers.push({
        id: `incident-marker-${incident.id}`,
        layer: "incidents",
        entityId: establishment.id,
        incidentId: incident.id,
        latitude: establishment.latitude,
        longitude: establishment.longitude,
        title: incident.establishmentName,
        subtitle: `${incident.reference} · ${incident.floor}`,
        tone: "critical",
        label: "Active fire incident",
      });
    });

  return markers;
}
