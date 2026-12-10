import { useMemo } from "react";
import type { useSimulation } from "@/store/use-simulation";
import {
  getIncidentById,
  getIncidentProgressAction,
} from "@/features/incidents-reports/services/incidents";
import {
  canAdvanceToStatus,
  canRequestBackup,
} from "@/features/fire-responders/services/permissions";
import type { Incident, IncidentActions } from "@/features/incidents-reports/types";
import type { ConnectionStatus, DashboardToast } from "@/store/types";
import type { DashboardSettings } from "@/features/settings/types";
import type { AdminProfile } from "@/features/profile/types";
import type { DeviceSimulationScenario } from "@/features/control-panels/types";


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

const CONNECTION_LABELS: Record<ConnectionStatus, string> = {
  online: "simulation online",
  connecting: "connecting",
  reconnecting: "reconnecting",
  disconnected: "disconnected",
  "not-connected": "not connected",
};

const DEVICE_SCENARIO_MESSAGES: Record<
  DeviceSimulationScenario,
  { message: string; tone: DashboardToast["tone"] }
> = {
  heartbeat: {
    message: "Heartbeat sweep completed. Connected simulation devices were refreshed.",
    tone: "success",
  },
  disconnect: {
    message: "A simulated control panel was disconnected. No physical hardware changed.",
    tone: "warning",
  },
  restore: {
    message: "An offline simulated control panel was restored.",
    tone: "success",
  },
  power: {
    message: "A simulated UPS power event was recorded for one control panel.",
    tone: "warning",
  },
};

export function useAdminActions({
  actions,
  incidents,
  role,
  openIncident,
  openAssignment,
  resetWorkspace,
  pushToast,
}: {
  actions: ReturnType<typeof useSimulation>["actions"];
  incidents: Incident[];
  role: AdminProfile["role"];
  openIncident: IncidentActions["onOpenIncident"];
  openAssignment: IncidentActions["onAssign"];
  resetWorkspace: () => void;
  pushToast: DashboardActions["onToast"];
}) {
  return useMemo<DashboardActions>(() => {
    const incidentActions: IncidentActions = {
      onOpenIncident: (incidentId) => openIncident(incidentId),
      onAcknowledge: (incidentId) => {
        actions.acknowledgeIncident(incidentId);
        pushToast(
          "Incident alert acknowledged in the simulation. No physical alarm changed.",
          "warning",
        );
      },
      onVerify: (incidentId, outcome) => {
        actions.verifyIncident(incidentId, outcome);
        pushToast(
          outcome === "confirmed"
            ? "Incident confirmed. Assign responders when ready."
            : "Activation verified as a false alarm. No dispatch is required.",
          outcome === "confirmed" ? "warning" : "success",
        );
      },
      onAssign: (incidentId) => openAssignment(incidentId),
      onAdvance: (incidentId) => {
        const incident = getIncidentById(incidents, incidentId);
        const progress = incident ? getIncidentProgressAction(incident) : null;
        if (progress && !canAdvanceToStatus(role, progress.status)) {
          pushToast(
            "Only the Fire Responder Team Leader duty role can update field status.",
            "warning",
          );
          return;
        }
        actions.advanceIncident(incidentId);
        pushToast("Simulated response stage advanced.", "info");
      },
      onResolve: (incidentId) => {
        actions.resolveIncident(incidentId);
        pushToast("Incident resolved. Assigned responders are available again.", "success");
      },
      onRequestBackup: (incidentId) => {
        if (!canRequestBackup(role)) {
          pushToast(
            "Only the Fire Responder Team Leader duty role can request backup.",
            "warning",
          );
          return;
        }
        actions.requestBackup(incidentId);
        pushToast("Backup request recorded for the incident.", "warning");
      },
    };

    return {
      ...incidentActions,
      onSimulateDevice: (scenario) => {
        actions.simulateDeviceEvent(scenario);
        const feedback = DEVICE_SCENARIO_MESSAGES[scenario];
        pushToast(feedback.message, feedback.tone);
      },
      onUpdateSettings: (settings) => {
        actions.updateSettings(settings);
        pushToast("Console preference updated on this device.", "success");
      },
      onUpdateProfile: (profile) => {
        actions.updateProfile(profile);
        pushToast("Administrator profile updated in this browser.", "success");
      },
      onResetSimulation: () => {
        actions.resetSimulation();
        resetWorkspace();
        pushToast("Simulation records rebuilt from the seeded demonstration data.", "success");
      },
      onSetConnectionStatus: (status) => {
        actions.setConnectionStatus(status);
        pushToast(
          `Simulated connection set to ${CONNECTION_LABELS[status]}.`,
          status === "online" ? "success" : "warning",
        );
      },
      onMarkNotificationRead: (id) => actions.markNotificationRead(id),
      onMarkAllNotificationsRead: () => {
        actions.markAllNotificationsRead();
        pushToast("All notification records marked as read.", "success");
      },
      onHeartbeatSweep: () => {
        actions.simulateDeviceEvent("heartbeat");
        pushToast("Connected simulation devices refreshed their heartbeat.", "success");
      },
      onToast: pushToast,
    };
  }, [actions, incidents, openAssignment, openIncident, pushToast, resetWorkspace, role]);

}
