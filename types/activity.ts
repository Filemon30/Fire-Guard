export type ActivityKind =
  | "fire-detected"
  | "alert-acknowledged"
  | "incident-verified"
  | "responder-dispatched"
  | "backup-requested"
  | "responder-arrived"
  | "fire-controlled"
  | "incident-resolved"
  | "panel-connected"
  | "panel-disconnected"
  | "establishment-registered"
  | "device-registered"
  | "sprinkler-activated"
  | "local-alarm-reset"
  | "heartbeat";

export interface ActivityEvent {
  id: string;
  kind: ActivityKind;
  title: string;
  description: string;
  establishmentId: string | null;
  establishmentName: string | null;
  incidentId: string | null;
  createdAt: string;
  tone: "critical" | "warning" | "success" | "info" | "neutral";
}
