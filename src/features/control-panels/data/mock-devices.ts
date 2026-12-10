import type { Device, SprinklerStatus, UpsStatus } from "@/features/control-panels/types";
import type { Establishment } from "@/features/establishments/types";
import { ACTIVE_INCIDENT_DETECTOR_IDS } from "@/features/incidents-reports/data/mock-incidents";

const warningDetectorId = "est-poblacion-heritage-floor-1-smoke";
const maintenanceDetectorIds = [
  "est-san-carlos-medical-floor-1-smoke",
  "est-lurugan-garden-heat",
];
const activatedSprinklerEstablishments = new Set([
  "est-batangan-riverside",
  "est-lumbo-highlands",
]);
// Demonstrates a panel that is installed before its detectors.
const partiallyInstalledEstablishments = new Set(["est-bagontaas-coldstorage"]);

function heartbeat(now: Date, minutesAgo: number) {
  return new Date(now.getTime() - minutesAgo * 60_000).toISOString();
}

function panelStatus(index: number) {
  if (index === 5) return "offline" as const;
  if (index === 6) return "warning" as const;
  return "online" as const;
}

export function createMockDevices(
  establishments: Establishment[],
  now: Date,
  alertedDetectorIds: string[] = ACTIVE_INCIDENT_DETECTOR_IDS,
): Device[] {
  const devices: Device[] = [];
  const alertSet = new Set(alertedDetectorIds);
  const maintenanceSet = new Set(maintenanceDetectorIds);

  establishments.forEach((establishment, index) => {
    // Establishments without a configured layout have no installed hardware.
    if (!establishment.floors.length) return;
    const detectorsInstalled = !partiallyInstalledEstablishments.has(establishment.id);
    const panelId = `${establishment.id}-panel`;
    const status = panelStatus(index);
    const isOffline = status === "offline";
    const panelHeartbeat = heartbeat(now, isOffline ? 187 : index % 3 === 0 ? 0.5 : 1.4);
    const signal = isOffline ? null : -48 - ((index * 3) % 22);
    const upsStatus: UpsStatus =
      index === 6 ? "on-battery" : isOffline ? "unknown" : "normal";
    const sprinklerStatus: SprinklerStatus =
      isOffline
        ? "offline"
        : index === 6
          ? "fault"
          : activatedSprinklerEstablishments.has(establishment.id)
            ? "activated"
            : "ready";

    devices.push({
      id: panelId,
      establishmentId: establishment.id,
      panelId: null,
      kind: "control-panel",
      label: "Main control panel",
      model: "FG-ESP32-CP4",
      firmware: "v2.8.1",
      zone: "Ground floor · Electrical room",
      status,
      lastHeartbeat: panelHeartbeat,
      wifi: {
        connected: !isOffline,
        signalDbm: signal,
        ssid: `FG-${establishment.id.replace("est-", "").slice(0, 14).toUpperCase()}`,
      },
      ups: {
        status: upsStatus,
        mainPower: index === 6 ? "outage" : isOffline ? "unknown" : "grid",
        backupPower: index === 6 ? "active" : isOffline ? "unknown" : "standby",
        batteryPercent: isOffline ? null : index === 6 ? 64 : 91 + (index % 8),
      },
      sprinkler: null,
    });

    establishment.floors.forEach((floor) => {
      if (!detectorsInstalled) return;
      const detectorId = `${establishment.id}-floor-${floor.level}-smoke`;
      const detectorStatus = isOffline
        ? "offline"
        : alertSet.has(detectorId)
          ? "alert"
          : maintenanceSet.has(detectorId)
            ? "maintenance"
            : detectorId === warningDetectorId
              ? "warning"
              : "online";
      devices.push({
        id: detectorId,
        establishmentId: establishment.id,
        panelId,
        kind: "smoke-detector",
        label: `Smoke detector · ${floor.label}`,
        model: "FG-SD200",
        firmware: "v1.6.4",
        zone: floor.rooms[0]?.zone ?? "Zone A",
        status: detectorStatus,
        floorId: floor.id,
        roomId: floor.rooms[0]?.id,
        channel: String(floor.level),
        lastHeartbeat:
          detectorStatus === "offline"
            ? heartbeat(now, 187)
            : detectorStatus === "maintenance"
              ? heartbeat(now, 361)
              : heartbeat(now, 0.6 + (index % 4) * 0.4),
        wifi: null,
        ups: null,
        sprinkler: null,
      });
    });

    const heatId = `${establishment.id}-heat`;
    const heatStatus = isOffline
      ? "offline"
      : alertSet.has(heatId)
        ? "alert"
        : maintenanceSet.has(heatId)
          ? "maintenance"
          : "online";
    if (detectorsInstalled) devices.push({
      id: heatId,
      establishmentId: establishment.id,
      panelId,
      kind: "heat-detector",
      label: "Heat detector · Utility room",
      model: "FG-HD110",
      firmware: "v1.4.9",
      zone: "Zone D · Utility",
      status: heatStatus,
      floorId: establishment.floors[0]?.id,
      roomId: establishment.floors[0]?.rooms.at(-1)?.id,
      channel: String(establishment.floors.length + 1),
      lastHeartbeat:
        heatStatus === "offline" ? heartbeat(now, 187) : heartbeat(now, 1.2),
      wifi: null,
      ups: null,
      sprinkler: null,
    });

    devices.push({
      id: `${establishment.id}-sprinkler`,
      establishmentId: establishment.id,
      panelId,
      kind: "sprinkler-controller",
      label: "Automatic sprinkler controller",
      model: "FG-WS300",
      firmware: "v1.2.2",
      zone: "Ground floor · Riser room",
      status:
        sprinklerStatus === "offline"
          ? "offline"
          : sprinklerStatus === "fault"
            ? "warning"
            : "online",
      lastHeartbeat: isOffline ? heartbeat(now, 187) : heartbeat(now, 0.9),
      wifi: null,
      ups: null,
      sprinkler: {
        status: sprinklerStatus,
        zone:
          sprinklerStatus === "ready"
            ? "Building-wide"
            : activatedSprinklerEstablishments.has(establishment.id)
              ? "Zone D · Utility"
              : null,
        lastActivatedAt: activatedSprinklerEstablishments.has(establishment.id)
          ? heartbeat(now, establishment.id === "est-batangan-riverside" ? 38 : 51)
          : null,
        pumpStatus:
          sprinklerStatus === "offline"
            ? "unavailable"
            : sprinklerStatus === "fault"
              ? "fault"
              : sprinklerStatus === "activated"
                ? "running"
                : "ready",
      },
    });
  });

  return devices;
}

export type MockDeviceRecord = Device;
