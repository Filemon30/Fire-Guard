import type { Establishment, InstallationRecord } from "../types";

/**
 * Mock installation records are deliberately separate from seeded devices.
 * A site can have a registered panel while physical installation is still in
 * progress, and a site with no devices can still have an installation record.
 */
const PARTIALLY_INSTALLED = new Set([
  "est-bagontaas-coldstorage",
  "est-sinayawan-supply",
]);

export function createMockInstallationRecords(
  establishments: Establishment[],
  anchor: Date = new Date(),
): InstallationRecord[] {
  return establishments.map((establishment, index) => {
    const rooms = establishment.floors.reduce(
      (total, floor) => total + floor.rooms.length,
      0,
    );
    const required = Math.max(1, rooms);
    const installed = establishment.floors.length > 0;
    const partial = PARTIALLY_INSTALLED.has(establishment.id);
    return {
      id: `installation-${establishment.id}`,
      establishmentId: establishment.id,
      panelInstalled: installed,
      sensorsRequired: required,
      sensorsInstalled: !installed ? 0 : partial ? Math.max(1, Math.floor(required / 3)) : required,
      updatedAt: new Date(
        anchor.getTime() - (index + 2) * 24 * 60 * 60 * 1000,
      ).toISOString(),
    };
  });
}
