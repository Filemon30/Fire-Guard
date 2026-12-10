import type { DashboardState } from "@/store/types";
import type { DashboardAction } from "@/store/simulation-action";
import { makeActivity } from "@/features/audit-logs/services/activity";
import { makeNotification } from "@/features/notifications/services/notifications";
import { prepend } from "@/utils/prepend";
import type { ResponderStatus } from "@/features/fire-responders/types";
import type { Incident } from "../types";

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

export function updateIncidentSimulation(
  state: DashboardState,
  action: Extract<DashboardAction, { type:
    | "ACKNOWLEDGE_INCIDENT"
    | "VERIFY_INCIDENT"
    | "DISPATCH_RESPONDERS"
    | "ADVANCE_INCIDENT"
    | "RESOLVE_INCIDENT"
    | "REQUEST_BACKUP"
  }>,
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
  }
}
