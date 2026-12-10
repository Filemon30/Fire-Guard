import type { DashboardState } from "@/store/types";
import type { DashboardAction } from "@/store/simulation-action";
import { makeActivity } from "@/features/audit-logs/services/activity";
import { makeNotification } from "@/features/notifications/services/notifications";
import { prepend } from "@/utils/prepend";

export function updateDeviceSimulation(
  state: DashboardState,
  action: Extract<DashboardAction, { type: "SIMULATE_DEVICE_EVENT" }>,
): DashboardState {
  if (action.scenario === "heartbeat") {
    const devices = state.devices.map((device) =>
      device.status === "offline"
        ? device
        : { ...device, lastHeartbeat: action.at },
    );
    const reporting = devices.filter((device) => device.status !== "offline").length;
    return {
      ...state,
      devices,
      activities: prepend(
        state.activities,
        makeActivity({
          kind: "heartbeat",
          title: "Heartbeat sweep completed",
          description: `${reporting} connected devices synchronized. Offline endpoints were not altered.`,
          createdAt: action.at,
          tone: "success",
        }),
      ),
    };
  }

  if (action.scenario === "disconnect") {
    const activeEstablishmentIds = new Set(
      state.incidents
        .filter(
          (incident) =>
            !["resolved", "false-alarm", "cancelled"].includes(incident.status),
        )
        .map((incident) => incident.establishmentId),
    );
    const panel = state.devices.find(
      (device) =>
        device.kind === "control-panel" &&
        device.status !== "offline" &&
        !activeEstablishmentIds.has(device.establishmentId),
    );
    if (!panel) return state;
    const establishment = state.establishments.find(
      (item) => item.id === panel.establishmentId,
    );
    const devices = state.devices.map((device) =>
      device.establishmentId === panel.establishmentId &&
      device.status !== "maintenance"
        ? {
            ...device,
            status: "offline" as const,
            wifi: device.wifi ? { ...device.wifi, connected: false } : null,
          }
        : device,
    );
    const notifications = state.settings.notifyDevices
      ? prepend(
          state.notifications,
          makeNotification({
            category: "device",
            title: "Control panel disconnected",
            description: `${establishment?.name ?? "Monitored establishment"} stopped reporting. Local alarms remain independent of the dashboard.`,
            createdAt: action.at,
            establishmentId: panel.establishmentId,
            severity: "warning",
          }),
        )
      : state.notifications;
    return {
      ...state,
      devices,
      notifications,
      activities: prepend(
        state.activities,
        makeActivity({
          kind: "panel-disconnected",
          title: "Control panel disconnected",
          description: `${establishment?.name ?? "Establishment"} panel is no longer reporting heartbeats.`,
          establishmentId: panel.establishmentId,
          establishmentName: establishment?.name ?? null,
          createdAt: action.at,
          tone: "warning",
        }),
      ),
    };
  }

  if (action.scenario === "restore") {
    const panel = state.devices.find(
      (device) => device.kind === "control-panel" && device.status === "offline",
    );
    if (!panel) return state;
    const establishment = state.establishments.find(
      (item) => item.id === panel.establishmentId,
    );
    const devices = state.devices.map((device) => {
      if (device.establishmentId !== panel.establishmentId) return device;
      if (device.status !== "offline" && device.id !== panel.id) return device;
      return {
        ...device,
        status: "online" as const,
        lastHeartbeat: action.at,
        wifi: device.wifi
          ? { ...device.wifi, connected: true, signalDbm: -61 }
          : null,
      };
    });
    const notifications = state.settings.notifyDevices
      ? prepend(
          state.notifications,
          makeNotification({
            category: "device",
            title: "Device restored",
            description: `${establishment?.name ?? "Establishment"} control panel reconnected and resumed heartbeats.`,
            createdAt: action.at,
            establishmentId: panel.establishmentId,
            severity: "success",
          }),
        )
      : state.notifications;
    return {
      ...state,
      devices,
      notifications,
      activities: prepend(
        state.activities,
        makeActivity({
          kind: "panel-connected",
          title: "Control panel reconnected",
          description: `${establishment?.name ?? "Establishment"} panel restored and synchronized its endpoint list.`,
          establishmentId: panel.establishmentId,
          establishmentName: establishment?.name ?? null,
          createdAt: action.at,
          tone: "success",
        }),
      ),
    };
  }

  const panel = state.devices.find(
    (device) =>
      device.kind === "control-panel" &&
      device.establishmentId === "est-sugod-citymall",
  );
  if (!panel) return state;
  const establishment = state.establishments.find(
    (item) => item.id === panel.establishmentId,
  );
  const devices = state.devices.map((device) =>
    device.id === panel.id
      ? {
          ...device,
          status: "warning" as const,
          ups: {
            status: "on-battery" as const,
            mainPower: "outage" as const,
            backupPower: "active" as const,
            batteryPercent: 64,
          },
        }
      : device,
  );
  const notifications = state.settings.notifyPower
    ? prepend(
        state.notifications,
        makeNotification({
          category: "power",
          title: "UPS running on battery",
          description: `${establishment?.name ?? "Establishment"} reported a simulated main power interruption. Backup power is active.`,
          createdAt: action.at,
          establishmentId: panel.establishmentId,
          severity: "warning",
        }),
      )
    : state.notifications;
  return {
    ...state,
    devices,
    notifications,
    activities: prepend(
      state.activities,
      makeActivity({
        kind: "panel-disconnected",
        title: "Power warning",
        description: `${establishment?.name ?? "Establishment"} transferred to UPS backup power.`,
        establishmentId: panel.establishmentId,
        establishmentName: establishment?.name ?? null,
        createdAt: action.at,
        tone: "warning",
      }),
    ),
  };
}
