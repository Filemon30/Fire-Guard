import type { ResponderStatus } from "@/types/responder";

export function mapMarkerTone(status: ResponderStatus) {
  return status === "available" ? ("available" as const) : ("dispatched" as const);
}

export function responderMarkerTone(status: ResponderStatus) {
  return mapMarkerTone(status);
}
