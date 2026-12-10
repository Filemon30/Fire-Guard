import type { ConnectionStatus } from "./types";
import type { DashboardSettings } from "@/features/settings/types";
import type { AdminProfile } from "@/features/profile/types";
import type { DeviceSimulationScenario } from "@/features/control-panels/types";

export type DashboardAction =
  | { type: "ACKNOWLEDGE_INCIDENT"; id: string; at: string }
  | { type: "VERIFY_INCIDENT"; id: string; outcome: "confirmed" | "false-alarm"; at: string }
  | { type: "DISPATCH_RESPONDERS"; incidentId: string; responderIds: string[]; at: string }
  | { type: "ADVANCE_INCIDENT"; id: string; at: string }
  | { type: "RESOLVE_INCIDENT"; id: string; at: string }
  | { type: "REQUEST_BACKUP"; id: string; at: string }
  | { type: "MARK_NOTIFICATION_READ"; id: string }
  | { type: "MARK_ALL_NOTIFICATIONS_READ" }
  | { type: "UPDATE_SETTINGS"; settings: Partial<DashboardSettings> }
  | { type: "UPDATE_PROFILE"; profile: Partial<AdminProfile> }
  | { type: "SIMULATE_DEVICE_EVENT"; scenario: DeviceSimulationScenario; at: string }
  | { type: "SET_CONNECTION_STATUS"; status: ConnectionStatus }
  | { type: "RESET_SIMULATION" };
