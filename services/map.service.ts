import type { EstablishmentRuntime } from "@/types/establishment";
import type { DashboardState } from "@/types/dashboard";
import { responderMarkerTone } from "@/lib/map-utils";

export type MapLayer = "establishments" | "incidents" | "responders" | "station";

export interface MapMarker {
  id: string;
  layer: MapLayer;
  entityId: string;
  incidentId: string | null;
  latitude: number;
  longitude: number;
  title: string;
  subtitle: string;
  tone: "normal" | "warning" | "critical" | "offline" | "available" | "dispatched" | "station";
  label: string;
}

export interface LatLng {
  latitude: number;
  longitude: number;
  label: string;
}

export interface RouteGeometry {
  type: "LineString";
  coordinates: Array<[number, number]>;
}

export interface RouteOption {
  id: string;
  distanceKm: number;
  durationMinutes: number;
  geometry: RouteGeometry;
}

export type RouteResponse =
  | {
      ok: true;
      routes: RouteOption[];
      origin: LatLng;
      destination: LatLng;
    }
  | { ok: false; error: string; origin: LatLng; destination: LatLng };

export function buildMapMarkers(
  state: DashboardState,
  runtime: EstablishmentRuntime[],
): MapMarker[] {
  const markers: MapMarker[] = [];
  const confirmedByEstablishment = new Map<string, string>();

  runtime.forEach((establishment) => {
    if (establishment.activeIncidentId) {
      confirmedByEstablishment.set(establishment.id, establishment.activeIncidentId);
    }
  });

  runtime.forEach((establishment) => {
    if (confirmedByEstablishment.has(establishment.id)) return;
    const tone =
      establishment.monitoringStatus === "offline"
        ? "offline"
        : establishment.monitoringStatus === "warning"
          ? "warning"
          : "normal";
    markers.push({
      id: `est-marker-${establishment.id}`,
      layer: "establishments",
      entityId: establishment.id,
      incidentId: establishment.pendingIncidentId,
      latitude: establishment.latitude,
      longitude: establishment.longitude,
      title: establishment.name,
      subtitle: `${establishment.barangay} · ${establishment.statusNote}`,
      tone,
      label:
        tone === "offline"
          ? "Offline panel"
          : tone === "warning"
            ? "Pending verification"
            : "Normal",
    });
  });

  state.incidents
    .filter(
      (incident) =>
        !["resolved", "false-alarm", "cancelled", "pending-verification"].includes(
          incident.status,
        ),
    )
    .forEach((incident) => {
      const establishment = runtime.find(
        (item) => item.id === incident.establishmentId,
      );
      if (!establishment) return;
      markers.push({
        id: `incident-marker-${incident.id}`,
        layer: "incidents",
        entityId: establishment.id,
        incidentId: incident.id,
        latitude: establishment.latitude,
        longitude: establishment.longitude,
        title: incident.establishmentName,
        subtitle: `${incident.reference} · ${incident.floor}`,
        tone: "critical",
        label: "Active fire incident",
      });
    });

  state.responders
    .filter((responder) =>
      ["available", "dispatched", "responding", "on-scene"].includes(
        responder.status,
      ),
    )
    .forEach((responder) => {
      markers.push({
        id: `responder-marker-${responder.id}`,
        layer: "responders",
        entityId: responder.id,
        incidentId: responder.assignedIncidentId,
        latitude: responder.latitude,
        longitude: responder.longitude,
        title: responder.name,
        subtitle: `${responder.team} · ${responder.rank}`,
        tone: responderMarkerTone(responder.status),
        label: responder.status === "available" ? "Available responder" : "Dispatched responder",
      });
    });

  markers.push({
    id: "bfp-station",
    layer: "station",
    entityId: "bfp-valencia-city",
    incidentId: null,
    latitude: 7.9310748,
    longitude: 125.0984415,
    title: "BFP Valencia City Fire Station",
    subtitle: "Sayre Highway, Hagkol, Poblacion",
    tone: "station",
    label: "Fire station",
  });

  return markers;
}

const OSRM_BASE = "https://router.project-osrm.org/route/v1/driving";

export async function fetchRoadRoute(
  origin: LatLng,
  destination: LatLng,
): Promise<RouteResponse> {
  const coordinates = `${origin.longitude},${origin.latitude};${destination.longitude},${destination.latitude}`;
  const url = `${OSRM_BASE}/${coordinates}?overview=full&geometries=geojson&alternatives=true&steps=false`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);
  try {
    const response = await fetch(url, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    if (!response.ok) {
      return {
        ok: false,
        error:
          response.status === 429
            ? "The public routing service is rate-limiting requests. Try again shortly."
            : `Routing service returned HTTP ${response.status}.`,
        origin,
        destination,
      };
    }
    const data: unknown = await response.json();
    if (
      typeof data !== "object" ||
      data === null ||
      !("routes" in data) ||
      !Array.isArray((data as { routes?: unknown }).routes)
    ) {
      return {
        ok: false,
        error: "The routing service returned an unexpected response.",
        origin,
        destination,
      };
    }
    const routes = (
      data as {
        routes: Array<{
          distance?: number;
          duration?: number;
          geometry?: RouteGeometry;
        }>;
      }
    ).routes
      .filter(
        (route) =>
          typeof route.distance === "number" &&
          typeof route.duration === "number" &&
          route.geometry &&
          route.geometry.type === "LineString" &&
          Array.isArray(route.geometry.coordinates),
      )
      .map((route, index) => ({
        id: `route-${index}`,
        distanceKm: route.distance! / 1000,
        durationMinutes: route.duration! / 60,
        geometry: route.geometry!,
      }));

    if (routes.length === 0) {
      return {
        ok: false,
        error: "No road route could be calculated between these locations.",
        origin,
        destination,
      };
    }
    return { ok: true, routes, origin, destination };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof DOMException && error.name === "AbortError"
          ? "The routing request timed out. Check the network connection and try again."
          : "The routing service is unavailable. Verify the connection and retry.",
      origin,
      destination,
    };
  } finally {
    clearTimeout(timeout);
  }
}
