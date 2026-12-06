import type { AdminProfile, ConnectionStatus, DashboardSettings, DashboardToast } from "@/types/dashboard";
import type { DeviceSimulationScenario } from "@/hooks/use-dashboard";
import type { IncidentActions } from "./incident-view";

export interface DashboardActions extends IncidentActions {
  onSimulateDevice: (scenario: DeviceSimulationScenario) => void;
  onUpdateSettings: (settings: Partial<DashboardSettings>) => void;
  onUpdateProfile: (profile: Partial<AdminProfile>) => void;
  onResetSimulation: () => void;
  onSetConnectionStatus: (status: ConnectionStatus) => void;
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
  onHeartbeatSweep: () => void;
  onToast: (message: string, tone?: DashboardToast["tone"]) => void;
}
