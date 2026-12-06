"use client";

import { useEffect, useMemo, useReducer } from "react";
import type {
  ConnectionStatus,
  DashboardSettings,
  DashboardState,
} from "@/types/dashboard";
import type { ActivityKind, ActivityEvent } from "@/types/activity";
import type { DashboardNotification, NotificationCategory } from "@/types/notification";
import type { Incident } from "@/types/incident";
import type { AdminProfile } from "@/types/dashboard";
import type { ResponderStatus } from "@/types/responder";
import {
  DASHBOARD_STATE_VERSION,
  createMockDashboardState,
} from "@/data/mock-dashboard";
import { uid } from "@/lib/dashboard-utils";

const STORAGE_KEY = "fireguard:dashboard-state:v2";
const STORAGE_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 30;

export type DeviceSimulationScenario = "heartbeat" | "disconnect" | "restore" | "power";

type DashboardAction =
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

function makeActivity(
  data: {
    kind: ActivityKind;
    title: string;
    description: string;
    establishmentId?: string | null;
    establishmentName?: string | null;
    incidentId?: string | null;
    createdAt: string;
    tone: ActivityEvent["tone"];
  },
): ActivityEvent {
  return {
    id: uid("act"),
    kind: data.kind,
    title: data.title,
    description: data.description,
    establishmentId: data.establishmentId ?? null,
    establishmentName: data.establishmentName ?? null,
    incidentId: data.incidentId ?? null,
    createdAt: data.createdAt,
    tone: data.tone,
  };
}

function makeNotification(data: {
  category: NotificationCategory;
  title: string;
  description: string;
  createdAt: string;
  incidentId?: string | null;
  establishmentId?: string | null;
  severity: DashboardNotification["severity"];
}): DashboardNotification {
  return {
    id: uid("notif"),
    category: data.category,
    title: data.title,
    description: data.description,
    createdAt: data.createdAt,
    read: false,
    incidentId: data.incidentId ?? null,
    establishmentId: data.establishmentId ?? null,
    severity: data.severity,
  };
}

function prepend<T>(items: T[], item: T, limit = 80) {
  return [item, ...items].slice(0, limit);
}

function releaseResponders(
  state: DashboardState,
  incident: Incident,
): DashboardState["responders"] {
  return state.responders.map((responder) =>
    incident.assignedResponderIds.includes(responder.id) ||
    responder.assignedIncidentId === incident.id
      ? { ...responder, status: "available" as ResponderStatus, assignedIncidentId: null }
      : responder,
  );
}

function normalizeDetector(state: DashboardState, incident: Incident, at: string) {
  return state.devices.map((device) =>
    device.id === incident.detectorId && device.status === "alert"
      ? { ...device, status: "online" as const, lastHeartbeat: at }
      : device,
  );
}

function finalizeIncident(
  state: DashboardState,
  incident: Incident,
  at: string,
): DashboardState {
  const updatedIncident: Incident = {
    ...incident,
    status: "resolved",
    outcome: "confirmed",
    controlledAt: incident.controlledAt ?? at,
    resolvedAt: at,
  };
  const responders = releaseResponders(state, incident);
  const devices = normalizeDetector(state, incident, at);
  const activities = prepend(
    state.activities,
    makeActivity({
      kind: "incident-resolved",
      title: "Incident resolved",
      description: `${incident.reference} at ${incident.establishmentName} was marked resolved. Monitoring returned to normal.`,
      establishmentId: incident.establishmentId,
      establishmentName: incident.establishmentName,
      incidentId: incident.id,
      createdAt: at,
      tone: "success",
    }),
  );
  const notifications = state.settings.notifyIncidents
    ? prepend(
        state.notifications,
        makeNotification({
          category: "incident",
          title: "Incident resolved",
          description: `${incident.reference} at ${incident.establishmentName} is resolved. Responders are available for dispatch.`,
          createdAt: at,
          incidentId: incident.id,
          establishmentId: incident.establishmentId,
          severity: "success",
        }),
      )
    : state.notifications;

  return {
    ...state,
    incidents: state.incidents.map((item) =>
      item.id === incident.id ? updatedIncident : item,
    ),
    responders,
    devices,
    activities,
    notifications,
  };
}

export function dashboardReducer(
  state: DashboardState,
  action: DashboardAction,
): DashboardState {
  switch (action.type) {
    case "ACKNOWLEDGE_INCIDENT": {
      const incident = state.incidents.find((item) => item.id === action.id);
      if (!incident || !["pending-verification", "confirmed"].includes(incident.status)) {
        return state;
      }
      const updated: Incident = {
        ...incident,
        status: "acknowledged",
        acknowledgedAt: incident.acknowledgedAt ?? action.at,
      };
      const activities = prepend(
        state.activities,
        makeActivity({
          kind: "alert-acknowledged",
          title: "Alert acknowledged",
          description: `${incident.reference} acknowledged by the administrator. Local alarms were not affected.`,
          establishmentId: incident.establishmentId,
          establishmentName: incident.establishmentName,
          incidentId: incident.id,
          createdAt: action.at,
          tone: "warning",
        }),
      );
      return {
        ...state,
        incidents: state.incidents.map((item) =>
          item.id === action.id ? updated : item,
        ),
        activities,
      };
    }

    case "VERIFY_INCIDENT": {
      const incident = state.incidents.find((item) => item.id === action.id);
      if (!incident || incident.status !== "pending-verification") return state;
      const isFalseAlarm = action.outcome === "false-alarm";
      const updated: Incident = {
        ...incident,
        status: isFalseAlarm ? "false-alarm" : "confirmed",
        outcome: action.outcome,
        verifiedAt: action.at,
        resolvedAt: isFalseAlarm ? action.at : null,
      };
      const activities = prepend(
        state.activities,
        makeActivity({
          kind: "incident-verified",
          title: isFalseAlarm ? "False alarm verified" : "Fire incident confirmed",
          description: isFalseAlarm
            ? `${incident.reference} at ${incident.establishmentName} was verified as a false alarm. No dispatch is required.`
            : `${incident.reference} at ${incident.establishmentName} was verified as a confirmed fire incident.`,
          establishmentId: incident.establishmentId,
          establishmentName: incident.establishmentName,
          incidentId: incident.id,
          createdAt: action.at,
          tone: isFalseAlarm ? "success" : "warning",
        }),
      );
      const notifications = state.settings.notifyIncidents
        ? prepend(
            state.notifications,
            makeNotification({
              category: "incident",
              title: isFalseAlarm ? "False alarm verified" : "Fire incident confirmed",
              description: isFalseAlarm
                ? `${incident.establishmentName} activation was verified as a false alarm.`
                : `${incident.reference} was confirmed. Assign an available responder team.`,
              createdAt: action.at,
              incidentId: incident.id,
              establishmentId: incident.establishmentId,
              severity: isFalseAlarm ? "info" : "critical",
            }),
          )
        : state.notifications;
      return {
        ...state,
        incidents: state.incidents.map((item) =>
          item.id === action.id ? updated : item,
        ),
        devices: isFalseAlarm ? normalizeDetector(state, incident, action.at) : state.devices,
        activities,
        notifications,
      };
    }

    case "DISPATCH_RESPONDERS": {
      const incident = state.incidents.find((item) => item.id === action.incidentId);
      if (!incident || !["confirmed", "acknowledged"].includes(incident.status)) {
        return state;
      }
      const assignable = state.responders.filter(
        (responder) =>
          action.responderIds.includes(responder.id) &&
          (responder.status === "available" || responder.status === "on-duty"),
      );
      if (assignable.length === 0) return state;
      const assignedIds = assignable.map((responder) => responder.id);
      const updated: Incident = {
        ...incident,
        status: "dispatched",
        outcome: "confirmed",
        acknowledgedAt: incident.acknowledgedAt ?? action.at,
        verifiedAt: incident.verifiedAt ?? action.at,
        dispatchAt: action.at,
        assignedResponderIds: assignedIds,
      };
      const responders = state.responders.map((responder) =>
        assignedIds.includes(responder.id)
          ? {
              ...responder,
              status: "dispatched" as ResponderStatus,
              assignedIncidentId: incident.id,
            }
          : responder,
      );
      const activities = prepend(
        state.activities,
        makeActivity({
          kind: "responder-dispatched",
          title: "Responders dispatched",
          description: `${assignable.map((responder) => responder.name).join(", ")} dispatched to ${incident.establishmentName}.`,
          establishmentId: incident.establishmentId,
          establishmentName: incident.establishmentName,
          incidentId: incident.id,
          createdAt: action.at,
          tone: "info",
        }),
      );
      const notifications = state.settings.notifyDispatch
        ? prepend(
            state.notifications,
            makeNotification({
              category: "dispatch",
              title: "Dispatch assignment created",
              description: `${assignable.length} responder${assignable.length === 1 ? "" : "s"} assigned to ${incident.reference} · ${incident.establishmentName}.`,
              createdAt: action.at,
              incidentId: incident.id,
              establishmentId: incident.establishmentId,
              severity: "info",
            }),
          )
        : state.notifications;
      return {
        ...state,
        incidents: state.incidents.map((item) =>
          item.id === incident.id ? updated : item,
        ),
        responders,
        activities,
        notifications,
      };
    }

    case "ADVANCE_INCIDENT": {
      const incident = state.incidents.find((item) => item.id === action.id);
      if (!incident) return state;
      if (incident.status === "controlled") {
        return finalizeIncident(state, incident, action.at);
      }
      if (incident.status === "dispatched") {
        return {
          ...state,
          incidents: state.incidents.map((item): Incident =>
            item.id === incident.id ? { ...item, status: "responding" } : item,
          ),
          responders: state.responders.map((responder) =>
            incident.assignedResponderIds.includes(responder.id)
              ? { ...responder, status: "responding" as ResponderStatus }
              : responder,
          ),
          activities: prepend(
            state.activities,
            makeActivity({
              kind: "responder-dispatched",
              title: "Responders en route",
              description: `Assigned team is responding to ${incident.establishmentName}.`,
              establishmentId: incident.establishmentId,
              establishmentName: incident.establishmentName,
              incidentId: incident.id,
              createdAt: action.at,
              tone: "info",
            }),
          ),
        };
      }
      if (incident.status === "responding") {
        const updated: Incident = {
          ...incident,
          status: "on-scene",
          arrivalAt: incident.arrivalAt ?? action.at,
        };
        return {
          ...state,
          incidents: state.incidents.map((item): Incident =>
            item.id === incident.id ? updated : item,
          ),
          responders: state.responders.map((responder) =>
            incident.assignedResponderIds.includes(responder.id)
              ? { ...responder, status: "on-scene" as ResponderStatus }
              : responder,
          ),
          activities: prepend(
            state.activities,
            makeActivity({
              kind: "responder-arrived",
              title: "Responders on scene",
              description: `Assigned team arrived at ${incident.establishmentName}.`,
              establishmentId: incident.establishmentId,
              establishmentName: incident.establishmentName,
              incidentId: incident.id,
              createdAt: action.at,
              tone: "info",
            }),
          ),
        };
      }
      if (incident.status === "on-scene") {
        return {
          ...state,
          incidents: state.incidents.map((item): Incident =>
            item.id === incident.id
              ? { ...item, status: "controlled", controlledAt: action.at }
              : item,
          ),
          activities: prepend(
            state.activities,
            makeActivity({
              kind: "fire-controlled",
              title: "Fire controlled",
              description: `Responders reported the fire at ${incident.establishmentName} controlled. Overhaul is in progress.`,
              establishmentId: incident.establishmentId,
              establishmentName: incident.establishmentName,
              incidentId: incident.id,
              createdAt: action.at,
              tone: "success",
            }),
          ),
        };
      }
      return state;
    }

    case "RESOLVE_INCIDENT": {
      const incident = state.incidents.find((item) => item.id === action.id);
      if (!incident || !["on-scene", "controlled"].includes(incident.status)) {
        return state;
      }
      return finalizeIncident(state, incident, action.at);
    }

    case "REQUEST_BACKUP": {
      const incident = state.incidents.find((item) => item.id === action.id);
      if (!incident) return state;
      const notifications = state.settings.notifyDispatch
        ? prepend(
            state.notifications,
            makeNotification({
              category: "backup",
              title: "Backup request pending",
              description: `Additional support requested for ${incident.reference} at ${incident.establishmentName}. Awaiting station acknowledgement.`,
              createdAt: action.at,
              incidentId: incident.id,
              establishmentId: incident.establishmentId,
              severity: "warning",
            }),
          )
        : state.notifications;
      return {
        ...state,
        notifications,
        activities: prepend(
          state.activities,
          makeActivity({
            kind: "backup-requested",
            title: "Backup requested",
            description: `An additional team was requested for ${incident.establishmentName}.`,
            establishmentId: incident.establishmentId,
            establishmentName: incident.establishmentName,
            incidentId: incident.id,
            createdAt: action.at,
            tone: "warning",
          }),
        ),
      };
    }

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

    case "SIMULATE_DEVICE_EVENT": {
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

function isValidStoredState(value: unknown): value is DashboardState {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<DashboardState>;
  return (
    candidate.version === DASHBOARD_STATE_VERSION &&
    Array.isArray(candidate.incidents) &&
    candidate.incidents.length > 0 &&
    Array.isArray(candidate.establishments) &&
    Array.isArray(candidate.devices) &&
    Array.isArray(candidate.responders) &&
    Array.isArray(candidate.notifications) &&
    Array.isArray(candidate.activities) &&
    Array.isArray(candidate.connectivityHistory) &&
    Boolean(candidate.profile) &&
    Boolean(candidate.settings)
  );
}

function initialState(): DashboardState {
  const fallback = createMockDashboardState(new Date());
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    if (!isValidStoredState(parsed)) return fallback;
    const initializedAt = new Date(parsed.initializedAt).getTime();
    if (
      !Number.isFinite(initializedAt) ||
      Date.now() - initializedAt > STORAGE_MAX_AGE_MS
    ) {
      return {
        ...fallback,
        profile: parsed.profile,
        settings: parsed.settings,
      };
    }
    return parsed;
  } catch {
    return fallback;
  }
}

export function useDashboard() {
  const [state, dispatch] = useReducer(dashboardReducer, undefined, initialState);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // Persistence is optional. The dashboard continues with in-memory state.
      }
    }, 240);
    return () => window.clearTimeout(timer);
  }, [state]);

  const actions = useMemo(
    () => ({
      acknowledgeIncident: (id: string) =>
        dispatch({ type: "ACKNOWLEDGE_INCIDENT", id, at: new Date().toISOString() }),
      verifyIncident: (id: string, outcome: "confirmed" | "false-alarm") =>
        dispatch({
          type: "VERIFY_INCIDENT",
          id,
          outcome,
          at: new Date().toISOString(),
        }),
      dispatchResponders: (incidentId: string, responderIds: string[]) =>
        dispatch({
          type: "DISPATCH_RESPONDERS",
          incidentId,
          responderIds,
          at: new Date().toISOString(),
        }),
      advanceIncident: (id: string) =>
        dispatch({ type: "ADVANCE_INCIDENT", id, at: new Date().toISOString() }),
      resolveIncident: (id: string) =>
        dispatch({ type: "RESOLVE_INCIDENT", id, at: new Date().toISOString() }),
      requestBackup: (id: string) =>
        dispatch({ type: "REQUEST_BACKUP", id, at: new Date().toISOString() }),
      markNotificationRead: (id: string) =>
        dispatch({ type: "MARK_NOTIFICATION_READ", id }),
      markAllNotificationsRead: () => dispatch({ type: "MARK_ALL_NOTIFICATIONS_READ" }),
      updateSettings: (settings: Partial<DashboardSettings>) =>
        dispatch({ type: "UPDATE_SETTINGS", settings }),
      updateProfile: (profile: Partial<AdminProfile>) =>
        dispatch({ type: "UPDATE_PROFILE", profile }),
      simulateDeviceEvent: (scenario: DeviceSimulationScenario) =>
        dispatch({
          type: "SIMULATE_DEVICE_EVENT",
          scenario,
          at: new Date().toISOString(),
        }),
      setConnectionStatus: (status: ConnectionStatus) =>
        dispatch({ type: "SET_CONNECTION_STATUS", status }),
      resetSimulation: () => dispatch({ type: "RESET_SIMULATION" }),
    }),
    [],
  );

  return { state, actions };
}

export type DashboardController = ReturnType<typeof useDashboard>;
