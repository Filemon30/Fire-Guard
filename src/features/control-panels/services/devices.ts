import type {
  Device,
  DeviceHealthSnapshot,
  DeviceHealthStatus,
  SprinklerStatus,
} from "@/features/control-panels/types";
import type { DashboardState } from "@/store/types";

export interface DeviceRow extends Device {
  establishmentName: string;
  barangay: string;
}

export function getDeviceRows(state: Pick<DashboardState, "devices" | "establishments">): DeviceRow[] {
  return state.devices.map((device) => {
    const establishment = state.establishments.find(
      (item) => item.id === device.establishmentId,
    );
    return {
      ...device,
      establishmentName: establishment?.name ?? "Unknown establishment",
      barangay: establishment?.barangay ?? "—",
    };
  });
}

export function getDevicesForEstablishment(devices: Device[], establishmentId: string) {
  return devices.filter((device) => device.establishmentId === establishmentId);
}

export function getDeviceSummaryLabel(device: Device) {
  if (device.kind === "control-panel") return "Control panel";
  if (device.kind === "smoke-detector") return "Smoke detector";
  if (device.kind === "heat-detector") return "Heat detector";
  return "Sprinkler controller";
}

export function getDeviceHealthSnapshot(
  state: Pick<DashboardState, "devices" | "establishments">,
): DeviceHealthSnapshot {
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
