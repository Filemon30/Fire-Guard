import { useEffect, useMemo, useRef, useState } from "react";
import MapLibreMap, { AttributionControl, Marker, type MapRef } from "react-map-gl/maplibre";
import { LngLatBounds } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { valenciaMapCenter as center } from "@/services/maps/basemap";
import { fallbackMapStyle, geoapifyMapStyle } from "@/services/maps/maplibre-basemap";
import {
  Building2,
  Flame,
  Layers3,
  LocateFixed,
  Maximize2,
  Minimize2,
  Minus,
  MousePointerClick,
  Plus,
  RefreshCw,
  SearchX,
  TriangleAlert,
  WifiOff,
} from "lucide-react";
import { buildMapMarkers } from "../services/map-markers";
import { formatPhtTime } from "@/utils/admin-format";
import type {
  MapMarker,
  MonitoringMapProps,
  StatusFilter,
} from "../types";
import { markerStatusCategory } from "../utils/map-utils";
import { useFullscreen } from "@/hooks/use-fullscreen";
import { MapFilters } from "./map-filters";
import { MapMarkerDetails } from "./map-marker-details";
import styles from "./monitoring-map.module.css";

function markerIcon(marker: MapMarker) {
  if (marker.layer === "incidents") return Flame;
  if (marker.tone === "warning") return TriangleAlert;
  if (marker.tone === "offline") return WifiOff;
  return Building2;
}

function clusterTone(markers: MapMarker[]): "normal" | "warning" | "offline" {
  if (markers.some((marker) => marker.tone === "warning")) return "warning";
  if (markers.some((marker) => marker.tone === "offline")) return "offline";
  return "normal";
}

function fitMarkerBounds(map: MapRef, markers: MapMarker[], padding: number, maxZoom: number) {
  const bounds = new LngLatBounds();
  markers.forEach((marker) => bounds.extend([marker.longitude, marker.latitude]));
  map.fitBounds(bounds, { padding, maxZoom, duration: 700 });
}

export function MonitoringMap({
  state,
  runtime,
  initialEstablishmentId,
  onOpenIncident,
  onAcknowledgeIncident,
  onVerifyIncident,
  onAssignResponders,
  onNavigateModule,
}: MonitoringMapProps) {
  const mapRef = useRef<MapRef>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [mapError, setMapError] = useState(false);
  const [mapKey, setMapKey] = useState(0);
  const [forceFallback, setForceFallback] = useState(!geoapifyMapStyle);
  const initialSite = runtime.find((site) => site.id === initialEstablishmentId);
  const initialZoom = initialSite ? 17 : center.zoom;
  const [zoom, setZoom] = useState(initialZoom);
  const [selection, setSelectedId] = useState<string | null>();
  const { active: isFullscreen, toggle: toggleFullscreen } = useFullscreen(containerRef);
  const [lastUpdated, setLastUpdated] = useState(() => new Date());
  const [statusFilters, setStatusFilters] = useState<Record<StatusFilter, boolean>>({
    "active-incidents": true,
    warning: true,
    normal: true,
  });

  const markers = useMemo(
    () => buildMapMarkers({ incidents: state.incidents }, runtime),
    [state.incidents, runtime],
  );

  const filteredMarkers = useMemo(
    () =>
      markers.filter((marker) => {
        const statusCategory = markerStatusCategory(marker);
        return !statusCategory || statusFilters[statusCategory];
      }),
    [markers, statusFilters],
  );

  const initialMarker = initialSite && markers.find((marker) => marker.entityId === initialSite.id &&
    (marker.layer === "establishments" || marker.layer === "incidents"));
  const selectedId = selection === undefined ? initialMarker?.id : selection;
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
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape" || document.querySelector("dialog:modal")) return;
      if (document.fullscreenElement) {
        void document.exitFullscreen();
        return;
      }
      setSelectedId(null);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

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
    fitMarkerBounds(map, filteredMarkers, 64, 15.2);
  }

  const clusters = useMemo(() => {
    if (!state.settings.showMapClusters || zoom >= 16.5) {
      return { groups: [] as Array<{ key: string; markers: MapMarker[] }>, singles: filteredMarkers };
    }
    const step = Math.max(0.0005, 0.022 * 2 ** (13 - zoom));
    const groups = new Map<string, MapMarker[]>();
    const singles: MapMarker[] = [];
    filteredMarkers.forEach((marker) => {
      if (marker.layer !== "establishments") {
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

  function selectMarker(marker: MapMarker) {
    setSelectedId(marker.id);
  }

  return (
    <div
      className={forceFallback ? `${styles.mapRoot} ${styles.mapDarkFallback}` : styles.mapRoot}
      ref={containerRef}
      role="region"
      aria-label="Live monitoring map of Valencia City, Bukidnon"
    >
      <MapFilters
        statusFilters={statusFilters}
        setStatusFilters={setStatusFilters}
        markers={markers}
      />

      <div className={styles.mapShell}>
      <div className={styles.mapToolbar}>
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
      <div className={styles.mapCanvas}>
        <MapLibreMap
          key={mapKey}
          ref={mapRef}
          initialViewState={{
            longitude: initialSite?.longitude ?? center.longitude,
            latitude: initialSite?.latitude ?? center.latitude,
            zoom: initialZoom,
          }}
          mapStyle={forceFallback ? fallbackMapStyle : geoapifyMapStyle}
          attributionControl={false}
          dragRotate={false}
          pitchWithRotate={false}
          touchPitch={false}
          minZoom={10}
          maxZoom={19}
          style={{ width: "100%", height: "100%" }}
          onLoad={() => {
            setLoaded(true);
            setMapError(false);
          }}
          onError={() => {
            if (!loaded) setMapError(true);
          }}
          onMoveEnd={(event) => setZoom(event.viewState.zoom)}
          onClick={() => setSelectedId(null)}
        >
        <AttributionControl compact />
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
                  fitMarkerBounds(map, cluster.markers, 90, 16);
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
          const markerButton = (
            <button
              type="button"
              className={styles.marker}
              data-tone={marker.tone}
              aria-label={`${marker.label}: ${marker.title}`}
              title={marker.title}
              aria-pressed={selectedId === marker.id}
              onClick={(event) => {
                event.stopPropagation();
                selectMarker(marker);
              }}
            >
              {marker.tone === "critical" && <span className={styles.markerPulse} aria-hidden="true" />}
              <Icon size={13} aria-hidden="true" />
            </button>
          );
          const position = { latitude: marker.latitude, longitude: marker.longitude };
          return <Marker key={marker.id} {...position} anchor="center">{markerButton}</Marker>;
        })}
      </MapLibreMap>
      </div>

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
        {forceFallback && <span>OpenStreetMap fallback</span>}
      </div>

      <div className={styles.mapLegend} aria-label="Map legend">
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
            <p>Check the connection or try the OpenStreetMap fallback.</p>
            <div className={styles.detailActions}>
              <button type="button" className={styles.btnSmall} onClick={() => retryMap()}>
                <RefreshCw size={11} /> Retry
              </button>
              {!forceFallback && (
                <button type="button" className={styles.btnSmall} data-variant="primary" onClick={() => retryMap(true)}>
                  <Layers3 size={11} /> Use OpenStreetMap
                </button>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {selectedMarker ? (
        <MapMarkerDetails
          key={selectedMarker.id}
          selectedMarker={selectedMarker}
          state={state}
          runtime={runtime}
          onOpenIncident={onOpenIncident}
          onAcknowledgeIncident={onAcknowledgeIncident}
          onVerifyIncident={onVerifyIncident}
          onAssignResponders={onAssignResponders}
          onNavigateModule={onNavigateModule}
          onClose={() => setSelectedId(null)}
        />
      ) : null}

      {filteredMarkers.length === 0 && loaded ? (
        <div className={styles.markerEmpty}>
          <SearchX size={12} /> No markers match the active map filters.
        </div>
      ) : null}
      </div>
    </div>
  );
}
