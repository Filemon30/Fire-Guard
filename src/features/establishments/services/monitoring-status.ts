import type { Device } from "@/features/control-panels/types";
import type { InstallationStatus } from "../registration-types";
import type { Establishment } from "../types";

/**
 * Operational status describes the current health of the assigned hardware.
 * It is intentionally separate from the physical installation record.
 */
export function getInstallationStatus(
  establishment: Establishment,
  devices: Device[],
): InstallationStatus {
  const panels = devices.filter((device) => device.kind === "control-panel");
  const detectors = devices.filter(
    (device) => device.kind === "smoke-detector" || device.kind === "heat-detector",
  );
  if (!panels.length) return "awaiting-installation";
  if (establishment.registration?.maintenance || panels.every((device) => device.status === "maintenance")) {
    return "under-maintenance";
  }
  if (establishment.registration && !establishment.registration.commissionedAt && !establishment.registration.legacyHardware) {
    return "pending-activation";
  }
  if (panels.every((device) => device.status === "offline" || device.status === "maintenance")) return "offline";
  if (!detectors.length) return "pending-activation";
  if ([...panels, ...detectors].some((device) => device.status === "offline" || device.status === "maintenance")) {
    return "partially-offline";
  }
  return "active-monitoring";
}
