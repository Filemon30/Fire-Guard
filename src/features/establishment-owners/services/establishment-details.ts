import type { Device } from "@/features/control-panels/types";
import type { EstablishmentRuntime, Floor, Room } from "@/features/establishments/types";
import { isIncidentActive, type Incident } from "@/features/incidents-reports/types";
import { sortByDateDesc } from "@/utils/admin-format";

export function getEstablishmentDetails(site: EstablishmentRuntime, devices: Device[], incidents: Incident[]) {
  const assigned = devices.filter((device) => device.establishmentId === site.id);
  const panels = assigned.filter((device) => device.kind === "control-panel");
  const detectors = assigned.filter((device) => device.kind === "smoke-detector" || device.kind === "heat-detector");
  const history = sortByDateDesc(incidents.filter((incident) => incident.establishmentId === site.id), (incident) => incident.detectedAt);
  return {
    panels,
    detectors,
    history,
    currentIncident: history.find((incident) => incident.id === site.activeIncidentId) ??
      history.find((incident) => isIncidentActive(incident.status)),
    locations: new Map(assigned.map((device) => [device.id, getInstallationLocation(site.floors, device)])),
    rooms: site.floors.reduce((total, floor) => total + floor.rooms.length, 0),
    plans: site.floors.filter((floor) => floor.plan).length,
    online: assigned.filter(({ status }) => status === "online" || status === "warning" || status === "alert").length,
    offline: assigned.filter(({ status }) => status === "offline").length,
  };
}

function getInstallationLocation(floors: Floor[], device: Device): { floor?: Floor; room?: Room } {
  const floor = floors.find((candidate) => candidate.id === device.floorId ||
    (!device.floorId && device.id === `${candidate.id}-smoke`));
  if (device.roomId) {
    const roomFloor = floor ?? (device.floorId ? undefined : floors.find((candidate) =>
      candidate.rooms.some((room) => room.id === device.roomId),
    ));
    return { floor: roomFloor, room: roomFloor?.rooms.find((room) => room.id === device.roomId) };
  }
  if (device.floorId || device.kind === "control-panel" || !device.zone) return { floor };
  const matches = (floor ? [floor] : floors).flatMap((candidate) =>
    candidate.rooms.filter((room) => room.zone === device.zone).map((room) => ({ floor: candidate, room })),
  );
  return matches.length === 1 ? matches[0] : { floor };
}

export type EstablishmentDetails = ReturnType<typeof getEstablishmentDetails>;
