import type { DashboardState } from "@/types/dashboard";
import type { Device } from "@/types/device";

export interface DeviceRow extends Device {
  establishmentName: string;
  barangay: string;
}

export function getDeviceRows(state: DashboardState): DeviceRow[] {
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

export function getDevicesForEstablishment(state: DashboardState, establishmentId: string) {
  return getDeviceRows(state).filter(
    (device) => device.establishmentId === establishmentId,
  );
}

export function getDeviceSummaryLabel(device: Device) {
  if (device.kind === "control-panel") return "Control panel";
  if (device.kind === "smoke-detector") return "Smoke detector";
  if (device.kind === "heat-detector") return "Heat detector";
  return "Sprinkler controller";
}
