import {
  updateIncidentSimulation,
} from "@/features/incidents-reports/services/incident-simulation";
import { updateDeviceSimulation } from "@/features/control-panels/services/device-simulation";
import { createMockDashboardState } from "./data/mock-dashboard";
import type { DashboardAction } from "./simulation-action";
import type { DashboardState } from "./types";

export function dashboardReducer(
  state: DashboardState,
  action: DashboardAction,
): DashboardState {
  switch (action.type) {
    case "ACKNOWLEDGE_INCIDENT":
    case "VERIFY_INCIDENT":
    case "DISPATCH_RESPONDERS":
    case "ADVANCE_INCIDENT":
    case "RESOLVE_INCIDENT":
    case "REQUEST_BACKUP":
      return updateIncidentSimulation(state, action);

    case "MARK_NOTIFICATION_READ":
      return {
        ...state,
        notifications: state.notifications.map((notification) =>
          notification.id === action.id
            ? { ...notification, read: true }
            : notification,
        ),
      };

    case "MARK_ALL_NOTIFICATIONS_READ":
      return {
        ...state,
        notifications: state.notifications.map((notification) => ({
          ...notification,
          read: true,
        })),
      };

    case "UPDATE_SETTINGS":
      return {
        ...state,
        settings: { ...state.settings, ...action.settings },
      };

    case "UPDATE_PROFILE":
      return {
        ...state,
        profile: { ...state.profile, ...action.profile },
      };

    case "SET_CONNECTION_STATUS":
      return { ...state, connectionStatus: action.status };

    case "SIMULATE_DEVICE_EVENT":
      return updateDeviceSimulation(state, action);

    case "RESET_SIMULATION": {
      const fresh = createMockDashboardState(new Date());
      return {
        ...fresh,
        profile: state.profile,
        settings: state.settings,
      };
    }

    default:
      return state;
  }
}
