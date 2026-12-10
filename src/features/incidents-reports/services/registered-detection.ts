import type { DashboardState } from "@/store/types";
import type { DetectorType } from "../types";

export interface DetectorEvent {
  sensorId: string;
  detectionType: DetectorType;
  detectedAt: string;
}

export function resolveRegisteredDetection(
  state: Pick<DashboardState, "devices" | "establishments">,
  event: DetectorEvent,
) {
  if (!Number.isFinite(Date.parse(event.detectedAt))) return null;
  const sensor = state.devices.find((device) =>
    device.id === event.sensorId && device.kind === `${event.detectionType}-detector`,
  );
  if (!sensor?.panelId || !sensor.roomId || !sensor.floorId) return null;
  const panel = state.devices.find((device) => device.id === sensor.panelId &&
    device.kind === "control-panel" && device.establishmentId === sensor.establishmentId);
  const establishment = state.establishments.find((item) => item.id === sensor.establishmentId);
  const floor = establishment?.floors.find((item) => item.id === sensor.floorId);
  const room = floor?.rooms.find((item) => item.id === sensor.roomId);
  if (!panel || !establishment || !floor || !room) return null;
  return {
    ...event, panelId: panel.id, establishmentId: establishment.id, establishmentName: establishment.name,
    address: establishment.address, latitude: establishment.latitude, longitude: establishment.longitude,
    floor, room, channel: sensor.channel, installationDescription: sensor.installationDescription,
  };
}
