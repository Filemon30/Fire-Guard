import type { DashboardState } from "@/types/dashboard";
import { establishments } from "./mock-establishments";
import { responders } from "./mock-responders";
import { createMockDevices } from "./mock-devices";
import { createMockIncidents } from "./mock-incidents";
import { createMockNotifications } from "./mock-notifications";
import { createMockActivities } from "./mock-activities";
import { createMockConnectivityHistory } from "./mock-telemetry";
import { administratorProfile, defaultSettings } from "./mock-admin";

export const DASHBOARD_STATE_VERSION = 2;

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
