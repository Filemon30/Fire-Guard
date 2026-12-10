export type DeviceKind =
  | "control-panel"
  | "smoke-detector"
  | "heat-detector"
  | "sprinkler-controller";

export type DeviceHealthStatus =
  | "online"
  | "offline"
  | "warning"
  | "alert"
  | "maintenance";

export type SprinklerStatus =
  | "ready"
  | "activated"
  | "offline"
  | "fault"
  | "unavailable";

export type UpsStatus = "normal" | "on-battery" | "bypass" | "fault" | "unknown";

export interface WifiTelemetry {
  connected: boolean;
  signalDbm: number | null;
  ssid: string;
}

export interface UpsTelemetry {
  status: UpsStatus;
  mainPower: "grid" | "outage" | "unknown";
  backupPower: "standby" | "active" | "depleted" | "unknown";
  batteryPercent: number | null;
}

export interface SprinklerTelemetry {
  status: SprinklerStatus;
  zone: string | null;
  lastActivatedAt: string | null;
  pumpStatus: "ready" | "running" | "fault" | "unavailable";
}

export interface Device {
  id: string;
  establishmentId: string;
  panelId: string | null;
  kind: DeviceKind;
  label: string;
  model: string;
  firmware: string;
  zone: string;
  status: DeviceHealthStatus;
  lastHeartbeat: string;
  wifi: WifiTelemetry | null;
  ups: UpsTelemetry | null;
  sprinkler: SprinklerTelemetry | null;
  serialNumber?: string;
  channelCount?: number;
  channel?: string;
  floorId?: string;
  roomId?: string;
  installationDescription?: string;
}

export interface DeviceHealthSnapshot {
  totalDevices: number;
  totalDetectors: number;
  statusCounts: Record<DeviceHealthStatus, number>;
  panelsTotal: number;
  panelsOnline: number;
  panelsOffline: number;
  smokeDetectorsOperational: number;
  heatDetectorsOperational: number;
  maintenanceCount: number;
  wifiConnectedPanels: number;
  averageSignalDbm: number | null;
  latestHeartbeat: string | null;
  upsNormal: number;
  upsOnBattery: number;
  upsFault: number;
  mainPowerOutages: number;
  backupPowerActive: number;
  sprinklerCounts: Record<SprinklerStatus, number>;
  sprinklers: Array<{
    id: string;
    establishmentId: string;
    establishmentName: string;
    zone: string | null;
    status: SprinklerStatus;
    lastActivatedAt: string | null;
  }>;
}

export type DeviceSimulationScenario = "heartbeat" | "disconnect" | "restore" | "power";
