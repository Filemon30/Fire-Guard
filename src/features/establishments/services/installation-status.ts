import type {
  Establishment,
  InstallationCompletionStatus,
  InstallationRecord,
} from "../types";

/**
 * Installation completion comes from the separate installation record.
 * It intentionally ignores panel connectivity, device registration counts,
 * and layout completion so those concerns stay independent.
 */
export function getInstallationCompletionStatus(
  record: InstallationRecord | undefined,
): InstallationCompletionStatus {
  if (!record) return "not-installed";
  const installedSensors = Math.max(0, record.sensorsInstalled);
  const requiredSensors = Math.max(0, record.sensorsRequired);
  if (record.panelInstalled && installedSensors >= requiredSensors) return "installed";
  if (!record.panelInstalled && installedSensors === 0) return "not-installed";
  return "partially-installed";
}

export function installationRecordFor(
  records: InstallationRecord[],
  establishmentId: string,
) {
  return records.find((record) => record.establishmentId === establishmentId);
}

export function createInitialInstallationRecord(
  establishment: Pick<Establishment, "id" | "floors">,
  at: string,
): InstallationRecord {
  return {
    id: crypto.randomUUID(),
    establishmentId: establishment.id,
    panelInstalled: false,
    // New sites start uninstalled even when the layout is open-plan.
    sensorsRequired: Math.max(1, establishment.floors.reduce((total, floor) => total + floor.rooms.length, 0)),
    sensorsInstalled: 0,
    updatedAt: at,
  };
}

export function aggregateInstallationStatus(
  statuses: InstallationCompletionStatus[],
): InstallationCompletionStatus | null {
  if (!statuses.length) return null;
  if (statuses.every((status) => status === "installed")) return "installed";
  if (statuses.every((status) => status === "not-installed")) return "not-installed";
  return "partially-installed";
}
