import type { Establishment, EstablishmentLayoutStatus } from "../types";

/**
 * Layout completion is derived from the saved floors and rooms so the status
 * can never drift from the actual establishment layout. Empty floors are valid
 * for open-plan sites, and floor plans are optional reference attachments.
 */
export function getEstablishmentLayoutStatus(
  establishment: Pick<Establishment, "floors">,
): EstablishmentLayoutStatus {
  if (!establishment.floors.length) return "not-configured";
  const complete = establishment.floors.every((floor) =>
    Boolean(floor.label.trim()) &&
    floor.rooms.every((room) => Boolean(room.name.trim() && room.number.trim())),
  );
  return complete ? "configured" : "incomplete";
}

export function summarizeLayoutStatuses(
  establishments: { layoutStatus: EstablishmentLayoutStatus }[],
) {
  return {
    configured: establishments.filter((site) => site.layoutStatus === "configured").length,
    incomplete: establishments.filter((site) => site.layoutStatus === "incomplete").length,
    total: establishments.length,
  };
}
