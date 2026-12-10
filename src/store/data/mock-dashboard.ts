import type { DashboardState } from "@/store/types";
import { establishments } from "@/features/establishments/data/mock-establishments";
import { responders } from "@/features/fire-responders/data/mock-responders";
import { createMockDevices } from "@/features/control-panels/data/mock-devices";
import { createMockIncidents } from "@/features/incidents-reports/data/mock-incidents";
import { createMockNotifications } from "@/features/notifications/data/mock-notifications";
import { createMockActivities } from "@/features/audit-logs/data/mock-activities";
import { createMockConnectivityHistory } from "@/features/control-panels/data/mock-telemetry";
import { mockOwners } from "@/features/establishments/data/mock-owners";
import { createMockInstallationRecords } from "@/features/establishments/data/mock-installations";
import { administratorProfile, defaultSettings } from "./mock-admin";

export const DASHBOARD_STATE_VERSION = 3;

export function createMockDashboardState(anchor: Date = new Date()): DashboardState {
  const incidents = createMockIncidents(anchor, establishments);
  const devices = createMockDevices(establishments, anchor);
  const notifications = createMockNotifications(
    anchor,
    incidents,
    establishments,
    devices,
  );
  const activities = createMockActivities(anchor, incidents, devices);
  const connectivityHistory = createMockConnectivityHistory(anchor, devices);

  return {
    version: DASHBOARD_STATE_VERSION,
    initializedAt: anchor.toISOString(),
    establishments: establishments.map((establishment) => ({
      ...establishment,
      floors: establishment.floors.map((floor) => ({
        ...floor,
        rooms: floor.rooms.map((room) => ({ ...room })),
      })),
    })),
    owners: mockOwners.map((owner) => ({ ...owner, address: { ...owner.address } })),
    installationRecords: createMockInstallationRecords(establishments, anchor),
    devices,
    responders: responders.map((responder) => ({ ...responder })),
    incidents,
    notifications,
    activities,
    profile: { ...administratorProfile },
    settings: { ...defaultSettings },
    connectionStatus: "online",
    connectivityHistory,
  };
}
