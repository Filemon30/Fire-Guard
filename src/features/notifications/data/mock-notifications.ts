import type { Device } from "@/features/control-panels/types";
import type { Establishment } from "@/features/establishments/types";
import type { Incident } from "@/features/incidents-reports/types";
import type { DashboardNotification, NotificationCategory } from "@/features/notifications/types";

function ago(anchor: Date, minutes: number) {
  return new Date(anchor.getTime() - minutes * 60_000).toISOString();
}

function makeNotification(
  anchor: Date,
  data: {
    id: string;
    category: NotificationCategory;
    title: string;
    description: string;
    minutesAgo: number;
    read: boolean;
    incidentId?: string | null;
    establishmentId?: string | null;
    severity: DashboardNotification["severity"];
  },
): DashboardNotification {
  return {
    id: data.id,
    category: data.category,
    title: data.title,
    description: data.description,
    createdAt: ago(anchor, data.minutesAgo),
    read: data.read,
    incidentId: data.incidentId ?? null,
    establishmentId: data.establishmentId ?? null,
    severity: data.severity,
  };
}

export function createMockNotifications(
  anchor: Date,
  incidents: Incident[],
  establishments: Establishment[],
  devices: Device[],
): DashboardNotification[] {
  const active = (establishmentId: string) =>
    incidents.find((incident) => incident.establishmentId === establishmentId && !["resolved", "false-alarm", "cancelled"].includes(incident.status)) ??
    incidents.find((incident) => incident.establishmentId === establishmentId);
  const offlinePanel = devices.find((device) => device.kind === "control-panel" && device.status === "offline");
  const sugodPanel = devices.find(
    (device) => device.kind === "control-panel" && device.establishmentId === "est-sugod-citymall",
  );
  const restored = establishments.find((item) => item.id === "est-poblacion-heritage");
  const mailagIncident = active("est-mailag-market");
  const batanganIncident = active("est-batangan-riverside");
  const lumboIncident = active("est-lumbo-highlands");

  return [
    makeNotification(anchor, {
      id: "notif-001",
      category: "sensor",
      title: "Smoke detector activation",
      description: `Smoke detector triggered at ${mailagIncident?.establishmentName ?? "Mailag Community Market"}. Awaiting owner verification.`,
      minutesAgo: 6,
      read: false,
      incidentId: mailagIncident?.id ?? null,
      establishmentId: "est-mailag-market",
      severity: "critical",
    }),
    makeNotification(anchor, {
      id: "notif-002",
      category: "incident",
      title: "Fire incident acknowledged",
      description: `Alert ${active("est-poblacion-central")?.reference ?? ""} was acknowledged by the administrator.`,
      minutesAgo: 13,
      read: false,
      incidentId: active("est-poblacion-central")?.id ?? null,
      establishmentId: "est-poblacion-central",
      severity: "warning",
    }),
    makeNotification(anchor, {
      id: "notif-003",
      category: "dispatch",
      title: "Responder team dispatched",
      description: `Rescue Team 2 dispatched to ${batanganIncident?.establishmentName ?? "Batangan Riverside Hotel"}.`,
      minutesAgo: 26,
      read: false,
      incidentId: batanganIncident?.id ?? null,
      establishmentId: "est-batangan-riverside",
      severity: "info",
    }),
    makeNotification(anchor, {
      id: "notif-004",
      category: "backup",
      title: "Backup request pending",
      description: "Engine Company 3 requested an additional suppression team at Lumbo Highlands Residences.",
      minutesAgo: 21,
      read: false,
      incidentId: lumboIncident?.id ?? null,
      establishmentId: "est-lumbo-highlands",
      severity: "warning",
    }),
    makeNotification(anchor, {
      id: "notif-005",
      category: "sprinkler",
      title: "Sprinkler zone activated",
      description: "Zone D sprinkler controller activated at Lumbo Highlands Residences.",
      minutesAgo: 44,
      read: false,
      incidentId: lumboIncident?.id ?? null,
      establishmentId: "est-lumbo-highlands",
      severity: "critical",
    }),
    makeNotification(anchor, {
      id: "notif-006",
      category: "device",
      title: "Control panel disconnected",
      description: `${offlinePanel ? "Sinayawan Industrial Supply" : "A control panel"} stopped sending heartbeats. Local alarms remain independent.`,
      minutesAgo: 84,
      read: false,
      incidentId: null,
      establishmentId: "est-sinayawan-supply",
      severity: "warning",
    }),
    makeNotification(anchor, {
      id: "notif-007",
      category: "power",
      title: "UPS running on battery",
      description: "Main power interruption detected at Sugod City Mall. Backup power is active at 64%.",
      minutesAgo: 112,
      read: true,
      incidentId: null,
      establishmentId: sugodPanel?.establishmentId ?? "est-sugod-citymall",
      severity: "warning",
    }),
    makeNotification(anchor, {
      id: "notif-008",
      category: "device",
      title: "Device restored",
      description: `${restored?.name ?? "Poblacion Heritage Hotel"} smoke detector returned to normal reporting.`,
      minutesAgo: 168,
      read: true,
      incidentId: null,
      establishmentId: restored?.id ?? null,
      severity: "success",
    }),
    makeNotification(anchor, {
      id: "notif-009",
      category: "incident",
      title: "Incident resolved",
      description: "A confirmed kitchen fire incident was marked resolved after overhaul.",
      minutesAgo: 310,
      read: true,
      incidentId: null,
      establishmentId: "est-sugod-citymall",
      severity: "success",
    }),
    makeNotification(anchor, {
      id: "notif-010",
      category: "dispatch",
      title: "Responder arrived on scene",
      description: "Engine Company 3 arrived at Lumbo Highlands Residences.",
      minutesAgo: 358,
      read: true,
      incidentId: lumboIncident?.id ?? null,
      establishmentId: "est-lumbo-highlands",
      severity: "info",
    }),
    makeNotification(anchor, {
      id: "notif-011",
      category: "device",
      title: "Device heartbeat delayed",
      description: "Poblacion Heritage Hotel smoke detector reported a delayed heartbeat.",
      minutesAgo: 402,
      read: true,
      incidentId: null,
      establishmentId: "est-poblacion-heritage",
      severity: "info",
    }),
    makeNotification(anchor, {
      id: "notif-012",
      category: "incident",
      title: "False alarm verified",
      description: "A detector activation at Tongantongan Transit Terminal was verified as a false alarm.",
      minutesAgo: 520,
      read: true,
      incidentId: null,
      establishmentId: "est-tongantongan-terminal",
      severity: "info",
    }),
  ];
}
