import type { ActivityEvent } from "@/features/audit-logs/types";
import type { Device } from "@/features/control-panels/types";
import type { Incident } from "@/features/incidents-reports/types";

function ago(anchor: Date, minutes: number) {
  return new Date(anchor.getTime() - minutes * 60_000).toISOString();
}

export function createMockActivities(
  anchor: Date,
  incidents: Incident[],
  devices: Device[],
): ActivityEvent[] {
  const activeByEstablishment = (establishmentId: string) =>
    incidents.find(
      (incident) =>
        incident.establishmentId === establishmentId &&
        !["resolved", "false-alarm", "cancelled"].includes(incident.status),
    );
  const mailag = activeByEstablishment("est-mailag-market");
  const poblacion = activeByEstablishment("est-poblacion-central");
  const batangan = activeByEstablishment("est-batangan-riverside");
  const lumbo = activeByEstablishment("est-lumbo-highlands");
  const completed = incidents.find(
    (incident) => incident.establishmentId === "est-sugod-citymall" && incident.status === "resolved",
  );
  const offlineDevice = devices.find(
    (device) => device.kind === "control-panel" && device.status === "offline",
  );
  const restoredDevice = devices.find(
    (device) => device.establishmentId === "est-poblacion-heritage" && device.kind === "smoke-detector",
  );

  return [
    {
      id: "act-001",
      kind: "fire-detected",
      title: "Smoke detector activation",
      description: "Detection signal received from a monitored zone. Local alarm remained active.",
      establishmentId: "est-mailag-market",
      establishmentName: "Mailag Community Market",
      incidentId: mailag?.id ?? null,
      createdAt: ago(anchor, 6),
      tone: "critical",
    },
    {
      id: "act-002",
      kind: "alert-acknowledged",
      title: "Alert acknowledged",
      description: `${poblacion?.reference ?? "Fire alert"} acknowledged by the administrator on duty.`,
      establishmentId: "est-poblacion-central",
      establishmentName: "Poblacion Central Commercial Center",
      incidentId: poblacion?.id ?? null,
      createdAt: ago(anchor, 14),
      tone: "warning",
    },
    {
      id: "act-003",
      kind: "incident-verified",
      title: "Incident verified",
      description: "Owner confirmation and panel telemetry indicate a confirmed heat event.",
      establishmentId: "est-batangan-riverside",
      establishmentName: "Batangan Riverside Hotel",
      incidentId: batangan?.id ?? null,
      createdAt: ago(anchor, 28),
      tone: "warning",
    },
    {
      id: "act-004",
      kind: "responder-dispatched",
      title: "Responders dispatched",
      description: "Rescue Team 2 assigned and dispatched to the incident location.",
      establishmentId: "est-batangan-riverside",
      establishmentName: "Batangan Riverside Hotel",
      incidentId: batangan?.id ?? null,
      createdAt: ago(anchor, 26),
      tone: "info",
    },
    {
      id: "act-005",
      kind: "sprinkler-activated",
      title: "Sprinkler controller activated",
      description: "Utility zone sprinkler controller reported an activation event.",
      establishmentId: "est-lumbo-highlands",
      establishmentName: "Lumbo Highlands Residences",
      incidentId: lumbo?.id ?? null,
      createdAt: ago(anchor, 43),
      tone: "critical",
    },
    {
      id: "act-006",
      kind: "responder-arrived",
      title: "Responders arrived",
      description: "Engine Company 3 arrived on scene and established incident command.",
      establishmentId: "est-lumbo-highlands",
      establishmentName: "Lumbo Highlands Residences",
      incidentId: lumbo?.id ?? null,
      createdAt: ago(anchor, 37),
      tone: "info",
    },
    {
      id: "act-007",
      kind: "backup-requested",
      title: "Backup team requested",
      description: "Additional suppression support requested for the active incident.",
      establishmentId: "est-lumbo-highlands",
      establishmentName: "Lumbo Highlands Residences",
      incidentId: lumbo?.id ?? null,
      createdAt: ago(anchor, 21),
      tone: "warning",
    },
    {
      id: "act-008",
      kind: "panel-disconnected",
      title: "Control panel disconnected",
      description: "Heartbeat missed for three consecutive checks. Panel connectivity marked offline.",
      establishmentId: offlineDevice?.establishmentId ?? "est-sinayawan-supply",
      establishmentName: "Sinayawan Industrial Supply",
      incidentId: null,
      createdAt: ago(anchor, 84),
      tone: "warning",
    },
    {
      id: "act-009",
      kind: "panel-connected",
      title: "Control panel connected",
      description: "Panel reconnected and synchronized its registered detector list.",
      establishmentId: "est-poblacion-heritage",
      establishmentName: "Poblacion Heritage Hotel",
      incidentId: null,
      createdAt: ago(anchor, 151),
      tone: "success",
    },
    {
      id: "act-010",
      kind: "fire-controlled",
      title: "Fire controlled",
      description: "Responders reported the fire controlled; overhaul underway.",
      establishmentId: "est-sugod-citymall",
      establishmentName: "Sugod City Mall",
      incidentId: completed?.id ?? null,
      createdAt: ago(anchor, 284),
      tone: "success",
    },
    {
      id: "act-011",
      kind: "incident-resolved",
      title: "Incident resolved",
      description: "Incident closed after inspection and handover to establishment management.",
      establishmentId: "est-sugod-citymall",
      establishmentName: "Sugod City Mall",
      incidentId: completed?.id ?? null,
      createdAt: ago(anchor, 252),
      tone: "success",
    },
    {
      id: "act-012",
      kind: "device-registered",
      title: "Device registered",
      description: "Heat detector registered to the control panel and assigned to Zone D.",
      establishmentId: "est-bagontaas-coldstorage",
      establishmentName: "Bagontaas Cold Storage Facility",
      incidentId: null,
      createdAt: ago(anchor, 430),
      tone: "neutral",
    },
    {
      id: "act-013",
      kind: "heartbeat",
      title: "Device heartbeat restored",
      description: `Smoke detector resumed reporting to the gateway.`,
      establishmentId: restoredDevice?.establishmentId ?? "est-poblacion-heritage",
      establishmentName: "Poblacion Heritage Hotel",
      incidentId: null,
      createdAt: ago(anchor, 468),
      tone: "success",
    },
    {
      id: "act-014",
      kind: "establishment-registered",
      title: "Establishment registered",
      description: "Bagontaas Cold Storage Facility added to the monitored network.",
      establishmentId: "est-bagontaas-coldstorage",
      establishmentName: "Bagontaas Cold Storage Facility",
      incidentId: null,
      createdAt: ago(anchor, 510),
      tone: "neutral",
    },
    {
      id: "act-015",
      kind: "local-alarm-reset",
      title: "Local alarm reset",
      description: "Establishment staff reset the local sounder after the area was declared safe.",
      establishmentId: "est-tongantongan-terminal",
      establishmentName: "Tongantongan Transit Terminal",
      incidentId: null,
      createdAt: ago(anchor, 630),
      tone: "info",
    },
  ];
}
