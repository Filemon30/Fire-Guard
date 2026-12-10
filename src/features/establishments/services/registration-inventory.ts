import type { Device } from "@/features/control-panels/types";
import { demoDeviceInventory } from "@/features/control-panels/data/demo-inventory";
import { isIncidentActive } from "@/features/incidents-reports/types";
import type { AdminProfile } from "@/features/profile/types";
import type { DashboardState } from "@/store/types";

const registrationRoles = new Set(["fire operations administrator", "bfp administrator", "bfp admin"]);

export function canManageEstablishments(profile: AdminProfile) {
  return registrationRoles.has(profile.role.trim().toLowerCase()) &&
    /^bfp\b/i.test(profile.station.trim()) && Boolean(profile.badgeNumber.trim());
}

export function getRegistrationInventory(state: DashboardState) {
  const devices = new Map<string, Device>();
  for (const device of [...demoDeviceInventory, ...(state.spareDevices ?? []), ...state.devices]) {
    devices.set(device.id, device);
  }
  return { owners: state.owners ?? [], devices: [...devices.values()] };
}

export function canReassignPanel(state: DashboardState, panel: Device) {
  const source = state.establishments.find((item) => item.id === panel.establishmentId);
  if (!source?.registration || source.registration.legacyHardware) return false;
  return !state.incidents.some((incident) =>
    incident.establishmentId === source.id && isIncidentActive(incident.status),
  ) && !state.devices.some((device) =>
    device.panelId === panel.id && device.kind === "sprinkler-controller",
  );
}
