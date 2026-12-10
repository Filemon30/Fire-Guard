import type { DeviceHealthStatus, DeviceKind } from "../types";

export const STATUS_TONE: Record<DeviceHealthStatus, "success" | "warning" | "critical" | "offline" | "info"> = {
  online: "success",
  offline: "offline",
  warning: "warning",
  alert: "critical",
  maintenance: "info",
};

export const KIND_LABELS: Record<DeviceKind, string> = {
  "control-panel": "Control panel",
  "smoke-detector": "Smoke detector",
  "heat-detector": "Heat detector",
  "sprinkler-controller": "Sprinkler controller",
};

export function signalLabel(dbm: number | null) {
  if (dbm === null) return "Unavailable";
  if (dbm >= -55) return "Excellent";
  if (dbm >= -67) return "Good";
  if (dbm >= -75) return "Fair";
  return "Weak";
}
