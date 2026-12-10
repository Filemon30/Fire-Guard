import type { ActivityEvent, ActivityKind } from "../types";
import { uid } from "@/utils/admin-format";

export function makeActivity(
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
