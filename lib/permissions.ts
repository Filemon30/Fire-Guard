import type { IncidentStatus } from "@/types/incident";

export function isFireResponderTeamLeader(role: string) {
  return role.trim().toLowerCase().includes("team leader");
}

const FIELD_STATUSES: IncidentStatus[] = ["responding", "on-scene", "controlled"];

export function canAdvanceToStatus(role: string, status: IncidentStatus) {
  if (!FIELD_STATUSES.includes(status)) return true;
  return isFireResponderTeamLeader(role);
}

export function canRequestBackup(role: string) {
  return isFireResponderTeamLeader(role);
}
