import type { MapMarker, StatusFilter } from "../types";

/** Maps a marker to the status category used by the status filter checkboxes. */
export function markerStatusCategory(marker: MapMarker): StatusFilter | null {
  if (marker.layer === "incidents" || marker.tone === "critical") return "active-incidents";
  if (marker.tone === "warning") return "warning";
  if (marker.tone === "normal") return "normal";
  return null;
}

