"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import MapLibreMap, {
  Layer,
  Marker,
  Source,
  type MapRef,
} from "react-map-gl/maplibre";
import { setWorkerUrl } from "maplibre-gl";
import type { StyleSpecification } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import {
  Building,
  Building2,
  ChevronDown,
  Flame,
  Layers3,
  LocateFixed,
  Maximize2,
  Minimize2,
  Minus,
  MousePointerClick,
  Navigation,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  Route,
  Search,
  SearchX,
  SlidersHorizontal,
  TriangleAlert,
  Truck,
  UserRound,
  WifiOff,
  X,
} from "lucide-react";
import type { DashboardModule, DashboardState } from "@/types/dashboard";
import type { EstablishmentRuntime } from "@/types/establishment";
import {
  buildMapMarkers,
  fetchRoadRoute,
  type LatLng,
  type MapLayer,
  type MapMarker,
  type RouteOption,
  type RouteResponse,
} from "@/services/map.service";
import {
  canAcknowledgeIncident,
  canAssignResponders,
  canVerifyIncident,
} from "@/services/incident.service";
import {
  BARANGAY_OPTIONS,
} from "@/data/mock-establishments";
import { BFP_STATION } from "@/data/mock-establishments";
import {
  INCIDENT_STATUS_LABELS,
  RESPONDER_STATUS_LABELS,
  formatDurationBetween,
  formatPhtDateTime,
  formatPhtTime,
  formatRelativeTime,
} from "@/lib/dashboard-utils";
import { useNow } from "@/hooks/use-now";
import styles from "./monitoring-map.module.css";

setWorkerUrl("/maplibre-gl-worker.mjs");

export interface MapRouteRequest {
  incidentId: string;
  nonce: number;
}

interface MonitoringMapProps {
  state: DashboardState;
  runtime: EstablishmentRuntime[];
  routeRequest: MapRouteRequest | null;
  onOpenIncident: (incidentId: string) => void;
  onAcknowledgeIncident: (incidentId: string) => void;
  onVerifyIncident: (incidentId: string, outcome: "confirmed" | "false-alarm") => void;
  onAssignResponders: (incidentId: string) => void;
  onNavigateModule: (module: DashboardModule) => void;
  onHeartbeatSweep: () => void;
}

export type { MonitoringMapProps };

const center = {
  latitude: 7.9065266,
  longitude: 125.0940073,
  zoom: 13,
};

const geobapifyKey = process.env.NEXT_PUBLIC_GEOAPIFY_API_KEY;

const fallbackMapStyle: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      maxzoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    },
  },
  layers: [{ id: "osm-raster", type: "raster", source: "osm" }],
  glyphs: "https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf",
};

const layerLabels: Record<MapLayer, string> = {
  establishments: "Establishments",
  incidents: "Active incidents",
  responders: "Responders",
  station: "Fire stations",
};

const incidentFilterOptions = [
  "pending-verification",
  "confirmed",
  "acknowledged",
  "dispatched",
  "responding",
  "on-scene",
  "controlled",
] as const;

type IncidentFilter = "all" | (typeof incidentFilterOptions)[number];
type DeviceFilter = "all" | "online" | "offline" | "warning";
type ResponderFilter = "all" | "available" | "dispatched" | "on-scene";

function markerIcon(marker: MapMarker) {
  if (marker.layer === "station") return Building;
  if (marker.layer === "incidents") return Flame;
  if (marker.layer === "responders") {
    return marker.tone === "available" ? UserRound : Truck;
  }
  if (marker.tone === "warning") return TriangleAlert;
  if (marker.tone === "offline") return WifiOff;
  return Building2;
}

function clusterTone(markers: MapMarker[]): "normal" | "warning" | "offline" | "available" {
  if (markers.some((marker) => marker.tone === "warning")) return "warning";
  if (markers.some((marker) => marker.tone === "offline")) return "offline";
  if (markers.some((marker) => marker.layer === "responders")) return "available";
  return "normal";
}

function routeFeature(geometry: RouteOption["geometry"]) {
  return {
    type: "Feature" as const,
    properties: {},
    geometry,
  };
}

export function MonitoringMap({
  state,
  runtime,
  routeRequest,
  onOpenIncident,
  onAcknowledgeIncident,
  onVerifyIncident,
  onAssignResponders,
  onNavigateModule,
  onHeartbeatSweep,
}: MonitoringMapProps) {
  const mapRef = useRef<MapRef>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const processedRouteRequest = useRef(0);
  const [loaded, setLoaded] = useState(false);
  const [mapError, setMapError] = useState(false);
  const [mapKey, setMapKey] = useState(0);
  const [forceFallback, setForceFallback] = useState(!geobapifyKey);
  const [zoom, setZoom] = useState(center.zoom);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(() => new Date());
  const [query, setQuery] = useState("");
  const [barangay, setBarangay] = useState<string>("all");
  const [incidentFilter, setIncidentFilter] = useState<IncidentFilter>("all");
  const [deviceFilter, setDeviceFilter] = useState<DeviceFilter>("all");
  const [responderFilter, setResponderFilter] = useState<ResponderFilter>("all");
  const [layers, setLayers] = useState<Record<MapLayer, boolean>>({
    establishments: true,
    incidents: true,
    responders: true,
    station: true,
  });
  const [routeIncidentId, setRouteIncidentId] = useState<string | null>(null);
  const [routeOriginKey, setRouteOriginKey] = useState<string>("station");
  const [routeResponse, setRouteResponse] = useState<RouteResponse | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [selectedRouteIndex, setSelectedRouteIndex] = useState(0);
  const [routeRetry, setRouteRetry] = useState(0);
  const now = useNow(15_000);

  const mapStyle = useMemo(
    () =>
      forceFallback || !geobapifyKey
        ? fallbackMapStyle
        : `https://maps.geoapify.com/v1/styles/dark-matter/style.json?apiKey=${geobapifyKey}`,
    [forceFallback],
  );

  const markers = useMemo(() => buildMapMarkers(state, runtime), [state, runtime]);

  const filteredMarkers = useMemo(() => {
    const term = query.trim().toLowerCase();
    return markers.filter((marker) => {
      if (!layers[marker.layer]) return false;
      const establishment =
        marker.layer === "establishments" || marker.layer === "incidents"
          ? runtime.find((item) => item.id === marker.entityId)
          : null;
      const incident = marker.incidentId
        ? state.incidents.find((item) => item.id === marker.incidentId)
        : null;

      if (barangay !== "all" && establishment && establishment.barangay !== barangay) {
        return false;
      }

      if (
        incidentFilter !== "all" &&
        (marker.layer === "establishments" || marker.layer === "incidents")
      ) {
        if (!incident || incident.status !== incidentFilter) return false;
      }

      if (deviceFilter !== "all" && marker.layer === "establishments" && establishment) {
        const panel = state.devices.find(
          (device) =>
            device.kind === "control-panel" &&
            device.establishmentId === establishment.id,
        );
        if (deviceFilter === "offline" && panel?.status !== "offline") return false;
        if (deviceFilter === "warning" && panel?.status !== "warning") return false;
        if (
          deviceFilter === "online" &&
          (!panel || panel.status === "offline" || panel.status === "warning")
        ) {
          return false;
        }
      }

      if (responderFilter !== "all" && marker.layer === "responders") {
        const responder = state.responders.find((item) => item.id === marker.entityId);
        if (!responder) return false;
        if (responderFilter === "available" && responder.status !== "available") {
          return false;
        }
        if (
          responderFilter === "dispatched" &&
          !["dispatched", "responding"].includes(responder.status)
        ) {
          return false;
        }
        if (responderFilter === "on-scene" && responder.status !== "on-scene") {
          return false;
        }
      }

      if (term) {
        const parts = [marker.title, marker.subtitle, marker.label];
        if (establishment) {
          parts.push(establishment.address, establishment.owner, establishment.barangay);
        }
        if (incident) parts.push(incident.reference, incident.detectorLabel);
        return parts.join(" ").toLowerCase().includes(term);
      }
      return true;
    });
  }, [
    markers,
    query,
    layers,
    runtime,
    barangay,
    state.incidents,
    state.devices,
    state.responders,
    incidentFilter,
    deviceFilter,
    responderFilter,
  ]);

  const selectedMarker =
    filteredMarkers.find((marker) => marker.id === selectedId) ?? null;

  const refreshSeconds = state.settings.autoRefreshSeconds;

  useEffect(() => {
    const timer = window.setInterval(
      () => setLastUpdated(new Date()),
      Math.max(5, refreshSeconds) * 1000,
    );
    return () => window.clearInterval(timer);
  }, [refreshSeconds]);

  useEffect(() => {
    function onFullscreenChange() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (document.fullscreenElement) {
        void document.exitFullscreen();
        return;
      }
      setFiltersOpen(false);
      setSelectedId(null);
      setRouteIncidentId(null);
      setRouteError(null);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const routeIncident = routeIncidentId
    ? state.incidents.find((incident) => incident.id === routeIncidentId) ?? null
    : null;
  const routeEstablishment = routeIncident
    ? runtime.find((item) => item.id === routeIncident.establishmentId) ?? null
    : null;

  const originOptions = useMemo<Array<LatLng & { key: string }>>(() => {
    const options: Array<LatLng & { key: string }> = [
      {
        key: "station",
        label: BFP_STATION.name,
        latitude: BFP_STATION.latitude,
        longitude: BFP_STATION.longitude,
      },
    ];
    state.responders
      .filter(
        (responder) =>
          responder.status === "available" ||
          (routeIncident?.assignedResponderIds.includes(responder.id) ?? false),
      )
      .forEach((responder) => {
        options.push({
          key: responder.id,
          label: `${responder.name} · ${responder.team}`,
          latitude: responder.latitude,
          longitude: responder.longitude,
        });
      });
    return options;
  }, [routeIncident, state.responders]);

  const selectedOrigin =
    originOptions.find((option) => option.key === routeOriginKey) ?? originOptions[0];
  const destination = useMemo<LatLng | null>(
    () =>
      routeEstablishment
        ? {
            label: routeEstablishment.name,
            latitude: routeEstablishment.latitude,
            longitude: routeEstablishment.longitude,
          }
        : null,
    [routeEstablishment],
  );

  useEffect(() => {
    if (!routeIncident || !selectedOrigin || !destination) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      setRouteLoading(true);
      setRouteError(null);
      setRouteResponse(null);
      setSelectedRouteIndex(0);
      fetchRoadRoute(
        {
          label: selectedOrigin.label,
          latitude: selectedOrigin.latitude,
          longitude: selectedOrigin.longitude,
        },
        destination,
      )
        .then((result) => {
          if (cancelled) return;
          if (result.ok) {
            setRouteResponse(result);
            setRouteError(null);
          } else {
            setRouteResponse(null);
            setRouteError(result.error);
          }
        })
        .finally(() => {
          if (!cancelled) setRouteLoading(false);
        });
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [routeIncident, selectedOrigin, destination, routeRetry]);

  useEffect(() => {
    if (!routeRequest || processedRouteRequest.current === routeRequest.nonce) return;
    processedRouteRequest.current = routeRequest.nonce;
    const incident = state.incidents.find((item) => item.id === routeRequest.incidentId);
    if (!incident) return;
    const establishment = runtime.find((item) => item.id === incident.establishmentId);
    const timer = window.setTimeout(() => {
      setRouteIncidentId(incident.id);
      setRouteOriginKey("station");
      setFiltersOpen(false);
      setSelectedId(null);
      if (establishment && mapRef.current && loaded) {
        mapRef.current.flyTo({
          center: [establishment.longitude, establishment.latitude],
          zoom: Math.max(zoom, 14.2),
          duration: 900,
        });
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [routeRequest, state.incidents, runtime, loaded, zoom]);

  function retryMap(useFallback = false) {
    if (useFallback) setForceFallback(true);
    setMapError(false);
    setLoaded(false);
    setMapKey((key) => key + 1);
  }

  function zoomBy(delta: number) {
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({ zoom: map.getZoom() + delta, duration: 240 });
  }

  function resetView() {
    setSelectedId(null);
    setRouteIncidentId(null);
    setRouteError(null);
    setFiltersOpen(false);
    mapRef.current?.flyTo({
      center: [center.longitude, center.latitude],
      zoom: center.zoom,
      duration: 800,
    });
  }

  function fitMarkers() {
    const map = mapRef.current;
    if (!map || filteredMarkers.length === 0) return;
    if (filteredMarkers.length === 1) {
      map.flyTo({
        center: [filteredMarkers[0].longitude, filteredMarkers[0].latitude],
        zoom: 15.5,
        duration: 700,
      });
      return;
    }
    const longitudes = filteredMarkers.map((marker) => marker.longitude);
    const latitudes = filteredMarkers.map((marker) => marker.latitude);
    map.fitBounds(
      [
        [Math.min(...longitudes), Math.min(...latitudes)],
        [Math.max(...longitudes), Math.max(...latitudes)],
      ],
      { padding: 64, maxZoom: 15.2, duration: 800 },
    );
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }
      await containerRef.current?.requestFullscreen();
    } catch {
      // Full-screen mode is optional; the map remains usable inline.
    }
  }

  function openRoute(incidentId: string) {
    setRouteIncidentId(incidentId);
    setRouteOriginKey("station");
    setRouteRetry((value) => value + 1);
    setFiltersOpen(false);
  }

  function clearFilters() {
    setQuery("");
    setBarangay("all");
    setIncidentFilter("all");
    setDeviceFilter("all");
    setResponderFilter("all");
    setLayers({
      establishments: true,
      incidents: true,
      responders: true,
      station: true,
    });
  }

  const activeFilterCount =
    (barangay !== "all" ? 1 : 0) +
    (incidentFilter !== "all" ? 1 : 0) +
    (deviceFilter !== "all" ? 1 : 0) +
    (responderFilter !== "all" ? 1 : 0) +
    (query ? 1 : 0);

  const clusters = useMemo(() => {
    if (!state.settings.showMapClusters || zoom >= 16.5) {
      return { groups: [] as Array<{ key: string; markers: MapMarker[] }>, singles: filteredMarkers };
    }
    const step = Math.max(0.0005, 0.022 * 2 ** (13 - zoom));
    const groups = new Map<string, MapMarker[]>();
    const singles: MapMarker[] = [];
    filteredMarkers.forEach((marker) => {
      if (marker.layer === "incidents" || marker.layer === "station") {
        singles.push(marker);
        return;
      }
      const key = `${Math.floor(marker.latitude / step)}:${Math.floor(marker.longitude / step)}`;
      const existing = groups.get(key);
      if (existing) existing.push(marker);
      else groups.set(key, [marker]);
    });
    const clusteredGroups: Array<{ key: string; markers: MapMarker[] }> = [];
    groups.forEach((group, key) => {
      if (group.length > 1) clusteredGroups.push({ key, markers: group });
      else singles.push(...group);
    });
    return { groups: clusteredGroups, singles };
  }, [filteredMarkers, state.settings.showMapClusters, zoom]);

  const selectedEstablishment =
    selectedMarker &&
    (selectedMarker.layer === "establishments" || selectedMarker.layer === "incidents")
      ? runtime.find((item) => item.id === selectedMarker.entityId) ?? null
      : null;
  const selectedIncident = selectedMarker?.incidentId
    ? state.incidents.find((incident) => incident.id === selectedMarker.incidentId) ?? null
    : null;
  const selectedResponder =
    selectedMarker?.layer === "responders"
      ? state.responders.find((item) => item.id === selectedMarker.entityId) ?? null
      : null;
  const selectedPanel = selectedEstablishment
    ? state.devices.find(
        (device) =>
          device.kind === "control-panel" &&
          device.establishmentId === selectedEstablishment.id,
      ) ?? null
    : null;
  const selectedSprinkler = selectedEstablishment
    ? state.devices.find(
        (device) =>
          device.kind === "sprinkler-controller" &&
          device.establishmentId === selectedEstablishment.id,
      ) ?? null
    : null;

  function selectMarker(marker: MapMarker) {
    setSelectedId(marker.id);
  }

  return (
    <div
      className={[styles.mapShell, forceFallback ? styles.mapDarkFallback : ""]
        .filter(Boolean)
        .join(" ")}
      ref={containerRef}
      role="region"
      aria-label="Live monitoring map of Valencia City, Bukidnon"
    >
      <div className={styles.mapCanvas}>
        <MapLibreMap
          key={mapKey}
          ref={mapRef}
          initialViewState={{
            longitude: center.longitude,
            latitude: center.latitude,
            zoom: center.zoom,
          }}
        mapStyle={mapStyle}
        attributionControl={{ compact: true }}
        dragRotate={false}
        pitchWithRotate={false}
        touchPitch={false}
        minZoom={10}
        maxZoom={19}
        style={{ width: "100%", height: "100%" }}
        onLoad={() => setLoaded(true)}
        onError={() => {
          if (!loaded) setMapError(true);
        }}
        onMoveEnd={(event) => setZoom(event.viewState.zoom)}
        onClick={() => setSelectedId(null)}
      >
        {clusters.groups.map((cluster) => {
          const latitude =
            cluster.markers.reduce((sum, marker) => sum + marker.latitude, 0) /
            cluster.markers.length;
          const longitude =
            cluster.markers.reduce((sum, marker) => sum + marker.longitude, 0) /
            cluster.markers.length;
          return (
            <Marker
              key={`cluster-${cluster.key}`}
              latitude={latitude}
              longitude={longitude}
              anchor="center"
            >
              <button
                type="button"
                className={styles.cluster}
                data-tone={clusterTone(cluster.markers)}
                aria-label={`Zoom into ${cluster.markers.length} map markers`}
                onClick={(event) => {
                  event.stopPropagation();
                  const map = mapRef.current;
                  if (!map) return;
                  const lats = cluster.markers.map((marker) => marker.latitude);
                  const lngs = cluster.markers.map((marker) => marker.longitude);
                  map.fitBounds(
                    [
                      [Math.min(...lngs), Math.min(...lats)],
                      [Math.max(...lngs), Math.max(...lats)],
                    ],
                    { padding: 90, maxZoom: 16, duration: 700 },
                  );
                  setSelectedId(null);
                }}
              >
                {cluster.markers.length}
              </button>
            </Marker>
          );
        })}

        {clusters.singles.map((marker) => {
          const Icon = markerIcon(marker);
          return (
            <Marker
              key={marker.id}
              latitude={marker.latitude}
              longitude={marker.longitude}
              anchor="center"
            >
              <button
                type="button"
                className={styles.marker}
                data-tone={marker.tone}
                aria-label={`${marker.label}: ${marker.title}`}
                aria-pressed={selectedId === marker.id}
                onClick={(event) => {
                  event.stopPropagation();
                  selectMarker(marker);
                }}
              >
                {marker.tone === "critical" ? (
                  <span className={styles.markerPulse} aria-hidden="true" />
                ) : null}
                <Icon size={13} aria-hidden="true" />
              </button>
            </Marker>
          );
        })}

        {routeResponse?.ok
          ? routeResponse.routes.map((route, index) => (
              <Source
                key={route.id}
                id={`route-${index}`}
                type="geojson"
                data={routeFeature(route.geometry)}
              >
                <Layer
                  id={`route-casing-${index}`}
                  type="line"
                  layout={{ "line-join": "round", "line-cap": "round" }}
                  paint={{
                    "line-color": "#09090b",
                    "line-width": index === selectedRouteIndex ? 7 : 5,
                    "line-opacity": index === selectedRouteIndex ? 0.85 : 0.5,
                  }}
                />
                <Layer
                  id={`route-line-${index}`}
                  type="line"
                  layout={{ "line-join": "round", "line-cap": "round" }}
                  paint={{
                    "line-color": index === selectedRouteIndex ? "#f97316" : "#52525b",
                    "line-width": index === selectedRouteIndex ? 4 : 2,
                    "line-opacity": index === selectedRouteIndex ? 1 : 0.7,
                    ...(index === selectedRouteIndex ? {} : { "line-dasharray": [4, 3] }),
                  }}
                />
              </Source>
            ))
          : null}
      </MapLibreMap>
      </div>

      <div className={styles.toolbar}>
        <div className={styles.toolbarLeft}>
          <div className={styles.searchBox}>
            <Search size={13} aria-hidden="true" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search establishments, incidents…"
              aria-label="Search map markers"
            />
            {query ? (
              <button
                type="button"
                className={styles.clearSearch}
                onClick={() => setQuery("")}
                aria-label="Clear map search"
              >
                <X size={11} />
              </button>
            ) : (
              <kbd>/</kbd>
            )}
          </div>
          <button
            type="button"
            className={styles.mapButton}
            aria-expanded={filtersOpen}
            aria-controls="map-filters"
            onClick={() => setFiltersOpen((open) => !open)}
          >
            <SlidersHorizontal size={13} />
            <span>Filters</span>
            {activeFilterCount > 0 ? (
              <span className={styles.filterCount}>{activeFilterCount}</span>
            ) : null}
            <ChevronDown size={11} />
          </button>
          <span className={styles.simBadge}>
            <i />
            Simulation mode
          </span>
        </div>
        <div className={styles.toolbarRight}>
          <button
            type="button"
            className={styles.mapButton}
            onClick={onHeartbeatSweep}
            title="Run a simulated heartbeat sweep"
          >
            <RefreshCw size={13} />
            <span>Heartbeat</span>
          </button>
          <button
            type="button"
            className={styles.mapButton}
            onClick={fitMarkers}
            disabled={filteredMarkers.length === 0}
            title="Fit map to visible markers"
          >
            <MousePointerClick size={13} />
            <span>Fit markers</span>
          </button>
          <button
            type="button"
            className={styles.mapButton}
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? "Exit map full screen" : "Open map full screen"}
          >
            {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
          </button>
        </div>
      </div>

      {filtersOpen ? (
        <div
          className={styles.popover}
          id="map-filters"
          role="dialog"
          aria-label="Map filters and layers"
        >
          <div className={styles.popoverHeader}>
            <strong>Map filters</strong>
            <button
              type="button"
              className={styles.iconOnly}
              onClick={() => setFiltersOpen(false)}
              aria-label="Close map filters"
            >
              <X size={13} />
            </button>
          </div>
          <div className={styles.filterGroup}>
            <label className={styles.filterGroupTitle} htmlFor="map-barangay">
              Barangay
            </label>
            <select
              id="map-barangay"
              className={styles.select}
              value={barangay}
              onChange={(event) => setBarangay(event.target.value)}
            >
              <option value="all">All barangays</option>
              {BARANGAY_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
          <div className={styles.filterGroup}>
            <label className={styles.filterGroupTitle} htmlFor="map-incident-filter">
              Incident status
            </label>
            <select
              id="map-incident-filter"
              className={styles.select}
              value={incidentFilter}
              onChange={(event) => setIncidentFilter(event.target.value as IncidentFilter)}
            >
              <option value="all">All incident statuses</option>
              {incidentFilterOptions.map((status) => (
                <option key={status} value={status}>
                  {INCIDENT_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </div>
          <div className={styles.filterGroup}>
            <label className={styles.filterGroupTitle} htmlFor="map-device-filter">
              Device status
            </label>
            <select
              id="map-device-filter"
              className={styles.select}
              value={deviceFilter}
              onChange={(event) => setDeviceFilter(event.target.value as DeviceFilter)}
            >
              <option value="all">All device states</option>
              <option value="online">Panel online</option>
              <option value="warning">Panel warning</option>
              <option value="offline">Panel offline</option>
            </select>
          </div>
          <div className={styles.filterGroup}>
            <label className={styles.filterGroupTitle} htmlFor="map-responder-filter">
              Responder availability
            </label>
            <select
              id="map-responder-filter"
              className={styles.select}
              value={responderFilter}
              onChange={(event) =>
                setResponderFilter(event.target.value as ResponderFilter)
              }
            >
              <option value="all">All responders</option>
              <option value="available">Available</option>
              <option value="dispatched">Dispatched</option>
              <option value="on-scene">On scene</option>
            </select>
          </div>
          <div className={styles.filterGroup}>
            <span className={styles.filterGroupTitle}>Map layers</span>
            {(Object.keys(layerLabels) as MapLayer[]).map((layer) => (
              <div className={styles.layerRow} key={layer}>
                <label>
                  <input
                    type="checkbox"
                    checked={layers[layer]}
                    onChange={(event) =>
                      setLayers((current) => ({
                        ...current,
                        [layer]: event.target.checked,
                      }))
                    }
                  />
                  {layerLabels[layer]}
                </label>
                <span className={styles.layerCount}>
                  {markers.filter((marker) => marker.layer === layer).length}
                </span>
              </div>
            ))}
          </div>
          <div className={styles.layerLegend}>
            <span className={styles.legendItem}>
              <i className={styles.legendDot} data-tone="normal" /> Normal
            </span>
            <span className={styles.legendItem}>
              <i className={styles.legendDot} data-tone="warning" /> Pending
            </span>
            <span className={styles.legendItem}>
              <i className={styles.legendDot} data-tone="critical" /> Incident
            </span>
            <span className={styles.legendItem}>
              <i className={styles.legendDot} data-tone="offline" /> Offline
            </span>
            <span className={styles.legendItem}>
              <i className={styles.legendDot} data-tone="available" /> Available
            </span>
            <span className={styles.legendItem}>
              <i className={styles.legendDot} data-tone="dispatched" /> Dispatched
            </span>
          </div>
          <div className={styles.detailActions}>
            <button
              type="button"
              className={styles.btnSmall}
              onClick={clearFilters}
              disabled={activeFilterCount === 0}
            >
              <RotateCcw size={11} /> Reset filters
            </button>
          </div>
        </div>
      ) : null}

      <div className={styles.zoomStack}>
        <button type="button" onClick={() => zoomBy(1)} aria-label="Zoom in">
          <Plus size={14} />
        </button>
        <button type="button" onClick={() => zoomBy(-1)} aria-label="Zoom out">
          <Minus size={14} />
        </button>
        <button type="button" onClick={resetView} aria-label="Reset map view">
          <LocateFixed size={13} />
        </button>
      </div>

      <div className={styles.mapInfo}>
        <span>
          <i aria-hidden="true" />
          {filteredMarkers.length} visible markers
        </span>
        <span>
          Updated {formatPhtTime(lastUpdated)} PHT · simulated telemetry
        </span>
        {forceFallback ? <span>OSM fallback tiles</span> : null}
      </div>

      {!loaded && !mapError ? (
        <div className={styles.overlayCenter} aria-hidden="true">
          <div className={styles.overlayCard}>
            <RefreshCw size={18} className={styles.spin} />
            <strong>Loading Valencia City map</strong>
            <p>Preparing the operational geospatial layer.</p>
          </div>
        </div>
      ) : null}

      {mapError ? (
        <div className={styles.overlayCenter}>
          <div className={styles.overlayCard}>
            <TriangleAlert size={19} />
            <strong>Map tiles are unavailable</strong>
            <p>
              The configured Geoapify style could not be loaded. You can retry or
              use the OpenStreetMap fallback tiles.
            </p>
            <div className={styles.detailActions}>
              <button type="button" className={styles.btnSmall} onClick={() => retryMap()}>
                <RefreshCw size={11} /> Retry
              </button>
              {!forceFallback ? (
                <button
                  type="button"
                  className={styles.btnSmall}
                  data-variant="primary"
                  onClick={() => retryMap(true)}
                >
                  <Layers3 size={11} /> Use OSM fallback
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {selectedMarker ? (
        <aside className={styles.detailCard} aria-live="polite">
          <div className={styles.detailTop}>
            <div>
              <div className={styles.detailKind}>
                <i
                  style={{
                    background:
                      selectedMarker.tone === "critical"
                        ? "#ef4444"
                        : selectedMarker.tone === "warning"
                          ? "#f59e0b"
                          : selectedMarker.tone === "offline"
                            ? "#71717a"
                            : selectedMarker.tone === "available"
                              ? "#3b82f6"
                              : "#22c55e",
                  }}
                />
                {selectedMarker.layer === "establishments"
                  ? "Establishment"
                  : selectedMarker.layer === "incidents"
                    ? "Active incident"
                    : selectedMarker.layer === "responders"
                      ? "Fire responder"
                      : "Reference location"}
              </div>
              <h3>{selectedMarker.title}</h3>
              <address>{selectedMarker.subtitle}</address>
            </div>
            <button
              type="button"
              className={styles.iconOnly}
              onClick={() => setSelectedId(null)}
              aria-label="Close map details"
            >
              <X size={13} />
            </button>
          </div>
          <div className={styles.detailBody}>
            {selectedEstablishment ? (
              <>
                <div className={styles.detailGrid}>
                  <div className={styles.detailField} data-wide="true">
                    <span>Owner</span>
                    <strong>{selectedEstablishment.owner}</strong>
                  </div>
                  <div className={styles.detailField} data-wide="true">
                    <span>Address</span>
                    <strong>{selectedEstablishment.address}, {selectedEstablishment.barangay}</strong>
                  </div>
                  <div className={styles.detailField}>
                    <span>Coordinates</span>
                    <strong>
                      {selectedEstablishment.latitude.toFixed(5)},{" "}
                      {selectedEstablishment.longitude.toFixed(5)}
                    </strong>
                  </div>
                  <div className={styles.detailField}>
                    <span>Floors</span>
                    <strong>{selectedEstablishment.floors.length}</strong>
                  </div>
                  <div className={styles.detailField}>
                    <span>Control panels</span>
                    <strong>{selectedEstablishment.panels}</strong>
                  </div>
                  <div className={styles.detailField}>
                    <span>Smoke / heat</span>
                    <strong>
                      {selectedEstablishment.smokeDetectors} / {selectedEstablishment.heatDetectors}
                    </strong>
                  </div>
                  <div className={styles.detailField}>
                    <span>Monitoring status</span>
                    <strong>{selectedEstablishment.statusNote}</strong>
                  </div>
                  <div className={styles.detailField}>
                    <span>Last heartbeat</span>
                    <strong>
                      {selectedEstablishment.lastHeartbeat
                        ? `${formatRelativeTime(selectedEstablishment.lastHeartbeat, now)} · ${formatPhtTime(selectedEstablishment.lastHeartbeat)}`
                        : "Unavailable"}
                    </strong>
                  </div>
                  <div className={styles.detailField} data-wide="true">
                    <span>Current incident status</span>
                    <strong>
                      {selectedIncident
                        ? `${selectedIncident.reference} · ${INCIDENT_STATUS_LABELS[selectedIncident.status]}`
                        : "No active incident"}
                    </strong>
                  </div>
                </div>
                <p className={styles.detailNote}>
                  <Radio size={11} aria-hidden="true" />
                  {selectedPanel?.status === "offline"
                    ? "Panel is offline. Local alarms operate independently of this dashboard."
                    : "Device information is simulated and does not control physical hardware."}
                </p>
                <div className={styles.detailActions}>
                  <button
                    type="button"
                    className={styles.btnSmall}
                    onClick={() => onNavigateModule("establishments")}
                  >
                    <Building2 size={11} /> View establishment
                  </button>
                  <button
                    type="button"
                    className={styles.btnSmall}
                    onClick={() => onNavigateModule("control-panels")}
                  >
                    <Radio size={11} /> View devices
                  </button>
                </div>
              </>
            ) : null}

            {selectedIncident ? (
              <>
                <div className={styles.detailGrid}>
                  <div className={styles.detailField}>
                    <span>Reference</span>
                    <strong>{selectedIncident.reference}</strong>
                  </div>
                  <div className={styles.detailField}>
                    <span>Status</span>
                    <strong>{INCIDENT_STATUS_LABELS[selectedIncident.status]}</strong>
                  </div>
                  <div className={styles.detailField} data-wide="true">
                    <span>Location</span>
                    <strong>
                      {selectedIncident.floor} · Room {selectedIncident.room} · {selectedIncident.zone}
                    </strong>
                  </div>
                  <div className={styles.detailField} data-wide="true">
                    <span>Triggered detector</span>
                    <strong>{selectedIncident.detectorLabel}</strong>
                  </div>
                  <div className={styles.detailField}>
                    <span>Detected</span>
                    <strong>{formatPhtDateTime(selectedIncident.detectedAt)}</strong>
                  </div>
                  <div className={styles.detailField}>
                    <span>Duration</span>
                    <strong>{formatDurationBetween(selectedIncident.detectedAt, now)}</strong>
                  </div>
                  <div className={styles.detailField}>
                    <span>Verification</span>
                    <strong>
                      {selectedIncident.verifiedAt
                        ? formatPhtTime(selectedIncident.verifiedAt)
                        : "Pending"}
                    </strong>
                  </div>
                  <div className={styles.detailField}>
                    <span>Response</span>
                    <strong>
                      {selectedIncident.assignedResponderIds.length > 0
                        ? INCIDENT_STATUS_LABELS[selectedIncident.status]
                        : "Unassigned"}
                    </strong>
                  </div>
                  <div className={styles.detailField} data-wide="true">
                    <span>Assigned responders</span>
                    <strong>
                      {selectedIncident.assignedResponderIds.length > 0
                        ? selectedIncident.assignedResponderIds
                            .map(
                              (id) =>
                                state.responders.find((responder) => responder.id === id)?.name ??
                                id,
                            )
                            .join(", ")
                        : "No responders assigned"}
                    </strong>
                  </div>
                  <div className={styles.detailField} data-wide="true">
                    <span>Sprinkler activation</span>
                    <strong>
                      {selectedSprinkler?.sprinkler?.status === "activated"
                        ? `Activated · ${selectedSprinkler.sprinkler.zone ?? "zone unavailable"}`
                        : selectedSprinkler?.sprinkler?.status === "unavailable"
                          ? "Telemetry unavailable"
                          : selectedSprinkler?.sprinkler?.status ?? "Unavailable"}
                    </strong>
                  </div>
                </div>
                <p className={styles.detailNote}>
                  <TriangleAlert size={11} aria-hidden="true" />
                  Simulated emergency workflow. No alarm or sprinkler controls are
                  available, and no responder is actually dispatched.
                </p>
                <div className={styles.detailActions}>
                  <button
                    type="button"
                    className={styles.btnSmall}
                    data-variant="primary"
                    onClick={() => onOpenIncident(selectedIncident.id)}
                  >
                    <Search size={11} /> View incident
                  </button>
                  {canVerifyIncident(selectedIncident) ? (
                    <>
                      <button
                        type="button"
                        className={styles.btnSmall}
                        onClick={() => onVerifyIncident(selectedIncident.id, "confirmed")}
                      >
                        <TriangleAlert size={11} /> Verify
                      </button>
                      <button
                        type="button"
                        className={styles.btnSmall}
                        onClick={() => onVerifyIncident(selectedIncident.id, "false-alarm")}
                      >
                        False alarm
                      </button>
                    </>
                  ) : null}
                  {canAcknowledgeIncident(selectedIncident) ? (
                    <button
                      type="button"
                      className={styles.btnSmall}
                      onClick={() => onAcknowledgeIncident(selectedIncident.id)}
                    >
                      Acknowledge
                    </button>
                  ) : null}
                  {canAssignResponders(selectedIncident) ? (
                    <button
                      type="button"
                      className={styles.btnSmall}
                      onClick={() => onAssignResponders(selectedIncident.id)}
                    >
                      <UserRound size={11} /> Assign responders
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className={styles.btnSmall}
                    onClick={() => openRoute(selectedIncident.id)}
                  >
                    <Route size={11} /> Recommended route
                  </button>
                </div>
              </>
            ) : null}

            {selectedResponder ? (
              <>
                <div className={styles.detailGrid}>
                  <div className={styles.detailField}>
                    <span>Rank</span>
                    <strong>{selectedResponder.rank}</strong>
                  </div>
                  <div className={styles.detailField}>
                    <span>Status</span>
                    <strong>{RESPONDER_STATUS_LABELS[selectedResponder.status]}</strong>
                  </div>
                  <div className={styles.detailField} data-wide="true">
                    <span>Team / role</span>
                    <strong>
                      {selectedResponder.team} · {selectedResponder.role}
                    </strong>
                  </div>
                  <div className={styles.detailField} data-wide="true">
                    <span>Assignment</span>
                    <strong>
                      {selectedResponder.assignedIncidentId
                        ? state.incidents.find(
                            (incident) => incident.id === selectedResponder.assignedIncidentId,
                          )?.reference ?? selectedResponder.assignedIncidentId
                        : "No active assignment"}
                    </strong>
                  </div>
                  <div className={styles.detailField}>
                    <span>Shift</span>
                    <strong>{selectedResponder.shift}</strong>
                  </div>
                  <div className={styles.detailField}>
                    <span>Contact</span>
                    <strong>{selectedResponder.contactNumber}</strong>
                  </div>
                </div>
                <div className={styles.detailActions}>
                  <button
                    type="button"
                    className={styles.btnSmall}
                    onClick={() => onNavigateModule("responders")}
                  >
                    <UserRound size={11} /> View responders
                  </button>
                  {selectedResponder.assignedIncidentId ? (
                    <button
                      type="button"
                      className={styles.btnSmall}
                      onClick={() => onOpenIncident(selectedResponder.assignedIncidentId as string)}
                    >
                      <Flame size={11} /> View assigned incident
                    </button>
                  ) : null}
                </div>
              </>
            ) : null}

            {selectedMarker.layer === "station" ? (
              <>
                <div className={styles.detailGrid}>
                  <div className={styles.detailField} data-wide="true">
                    <span>Address</span>
                    <strong>{BFP_STATION.address}</strong>
                  </div>
                  <div className={styles.detailField}>
                    <span>Coordinates</span>
                    <strong>
                      {BFP_STATION.latitude.toFixed(5)}, {BFP_STATION.longitude.toFixed(5)}
                    </strong>
                  </div>
                  <div className={styles.detailField}>
                    <span>Contact</span>
                    <strong>{BFP_STATION.contactNumber}</strong>
                  </div>
                </div>
                <p className={styles.detailNote}>
                  <Navigation size={11} aria-hidden="true" />
                  Reference location for simulated response routes. Reporting
                  coverage is limited to the configured Valencia City monitoring area.
                </p>
                <div className={styles.detailActions}>
                  <button
                    type="button"
                    className={styles.btnSmall}
                    onClick={() => {
                      if (routeIncident) openRoute(routeIncident.id);
                      else {
                        mapRef.current?.flyTo({
                          center: [BFP_STATION.longitude, BFP_STATION.latitude],
                          zoom: 15,
                          duration: 600,
                        });
                      }
                    }}
                  >
                    <LocateFixed size={11} /> Focus station
                  </button>
                </div>
              </>
            ) : null}
          </div>
        </aside>
      ) : null}

      {routeIncident ? (
        <aside className={styles.routePanel} aria-label="Recommended emergency route">
          <div className={styles.routeHead}>
            <div>
              <h3>Recommended route</h3>
              <p>
                {routeIncident.reference} · {routeIncident.establishmentName}
              </p>
            </div>
            <button
              type="button"
              className={styles.iconOnly}
              onClick={() => setRouteIncidentId(null)}
              aria-label="Close route recommendation"
            >
              <X size={13} />
            </button>
          </div>
          <div className={styles.routeForm}>
            <label htmlFor="route-origin">Starting location</label>
            <select
              id="route-origin"
              className={styles.select}
              value={selectedOrigin?.key ?? "station"}
              onChange={(event) => setRouteOriginKey(event.target.value)}
            >
              {originOptions.map((option) => (
                <option key={option.key} value={option.key}>
                  {option.label}
                </option>
              ))}
            </select>
            <label htmlFor="route-destination">Destination</label>
            <select
              id="route-destination"
              className={styles.select}
              value="destination"
              disabled
            >
              <option value="destination">
                {destination?.label ?? "Destination unavailable"}
              </option>
            </select>
          </div>
          {routeLoading ? (
            <div className={styles.routeLoading}>
              <RefreshCw size={12} /> Calculating a road-network route…
            </div>
          ) : null}
          {routeError ? (
            <div className={styles.routeError}>
              <TriangleAlert size={12} />
              <span>
                {routeError}
                <br />
                <button
                  type="button"
                  className={styles.btnSmall}
                  style={{ marginTop: 6 }}
                  onClick={() => setRouteRetry((value) => value + 1)}
                >
                  <RefreshCw size={10} /> Retry route
                </button>
              </span>
            </div>
          ) : null}
          {routeResponse?.ok ? (
            <>
              <div className={styles.routeOptions}>
                {routeResponse.routes.map((route, index) => (
                  <button
                    key={route.id}
                    type="button"
                    className={styles.routeOption}
                    aria-pressed={selectedRouteIndex === index}
                    onClick={() => setSelectedRouteIndex(index)}
                  >
                    <div>
                      <strong>{index === 0 ? "Recommended route" : `Alternative ${index}`}</strong>
                      <span>
                        {formatPhtTime(new Date())} · road network
                      </span>
                    </div>
                    <span className={styles.routeMeta}>
                      {route.distanceKm.toFixed(1)} km · {route.durationMinutes.toFixed(0)} min
                    </span>
                  </button>
                ))}
              </div>
              <p className={styles.routeDisclaimer}>
                Estimated using the public OSRM demo routing service and shown for
                navigational assistance only. It is not a guaranteed emergency
                response time.
              </p>
            </>
          ) : null}
          {!routeLoading && !routeError && !routeResponse ? (
            <div className={styles.routeEmpty}>
              <SearchX size={12} /> Select an incident to calculate a route.
            </div>
          ) : null}
        </aside>
      ) : null}

      {filteredMarkers.length === 0 && loaded ? (
        <div className={styles.markerEmpty}>
          <SearchX size={12} /> No markers match the active map filters.
        </div>
      ) : null}
    </div>
  );
}
