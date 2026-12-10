import { useEffect, useRef, useState } from "react";
import { AdvancedMarker } from "@vis.gl/react-google-maps";
import { LoaderCircle, MapPin } from "lucide-react";
import { googleMapsApiKey, mapPosition, valenciaMapCenter } from "@/services/maps/basemap";
import { GoogleMap } from "@/services/maps/google-map";
import type { Coordinates } from "../../registration-types";
import styles from "../add-establishment/registration.module.css";

const locationPickerZoom = 14;

function coordinates({ lat, lng }: google.maps.LatLngLiteral): Coordinates {
  return { latitude: lat, longitude: lng };
}

export function RegistrationMap({ value, center, onMove, onSelect }: {
  value: Coordinates | null; center?: Coordinates | null;
  onMove?: (point: Coordinates) => void; onSelect?: (point: Coordinates) => void;
}) {
  const map = useRef<google.maps.Map>(null);
  const [unavailable, setUnavailable] = useState(!googleMapsApiKey);
  const [loaded, setLoaded] = useState(false);
  const interactive = Boolean(onSelect);

  useEffect(() => {
    if (center === undefined || !map.current || !loaded) return;
    map.current.moveCamera({
      center: mapPosition(center ?? valenciaMapCenter),
      zoom: center ? Math.max(map.current.getZoom() ?? 15, 15) : locationPickerZoom,
    });
  }, [center, loaded]);

  return (
    <div className={styles.stack}>
      <div className={styles.map} data-preview={!interactive} role="region" aria-label={interactive ? "Location map" : "Selected location preview"}>
        <GoogleMap
          defaultCenter={mapPosition(value ?? valenciaMapCenter)}
          defaultZoom={value ? 15 : locationPickerZoom}
          gestureHandling={interactive ? "cooperative" : "none"}
          zoomControl={interactive}
          keyboardShortcuts={interactive}
          disableDoubleClickZoom={!interactive}
          draggableCursor={interactive ? "crosshair" : undefined}
          onTilesLoaded={(event) => {
            map.current = event.map;
            setLoaded(true);
            setUnavailable(false);
          }}
          onUnavailable={() => setUnavailable(true)}
          onClick={({ detail }) => {
            if (detail.latLng) onSelect?.(coordinates(detail.latLng));
          }}>
          {value && <AdvancedMarker
            position={mapPosition(value)}
            title="Selected location"
            draggable={interactive}
            onDrag={(event) => {
              if (event.latLng) onMove?.(coordinates(event.latLng.toJSON()));
            }}
            onDragEnd={(event) => {
              if (event.latLng) onSelect?.(coordinates(event.latLng.toJSON()));
            }}
          >
            <MapPin size={29} fill="currentColor" stroke="white" className={styles.pin} aria-hidden="true" />
          </AdvancedMarker>}
        </GoogleMap>
        {!loaded && !unavailable && <div className={styles.mapLoading} role="status">
          <span><LoaderCircle size={17} className={styles.spin} /> Loading map tiles…</span>
        </div>}
      </div>
      {unavailable && <p className={styles.help}>Map tiles are unavailable. You can still select a search result or a coordinate pair.</p>}
    </div>
  );
}
