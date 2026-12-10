import { Flame, Activity, Radio, ScrollText } from "lucide-react";
import type { ActivityEvent, ActivityKind } from "../types";
import type { Tone } from "@/components/ui/tone";

export type AuditGroup = "incident" | "dispatch" | "device" | "registry";

export const GROUP_LABELS: Record<AuditGroup, string> = {
  incident: "Incident",
  dispatch: "Dispatch",
  device: "Device",
  registry: "Registry",
};

export const KIND_GROUPS: Record<ActivityKind, AuditGroup> = {
  "fire-detected": "incident",
  "alert-acknowledged": "incident",
  "incident-verified": "incident",
  "responder-dispatched": "dispatch",
  "backup-requested": "dispatch",
  "responder-arrived": "dispatch",
  "fire-controlled": "incident",
  "incident-resolved": "incident",
  "panel-connected": "device",
  "panel-disconnected": "device",
  "establishment-registered": "registry",
  "establishment-updated": "registry",
  "owner-registered": "registry",
  "owner-updated": "registry",
  "account-suspended": "registry",
  "account-reactivated": "registry",
  "device-assigned": "device",
  "device-reassigned": "device",
  "monitoring-updated": "registry",
  "device-registered": "device",
  "sprinkler-activated": "device",
  "local-alarm-reset": "device",
  heartbeat: "device",
};

export const GROUP_ICONS = {
  incident: Flame,
  dispatch: Activity,
  device: Radio,
  registry: ScrollText,
} as const;

export function toneForActivity(tone: ActivityEvent["tone"]): Tone {
  return tone;
}
