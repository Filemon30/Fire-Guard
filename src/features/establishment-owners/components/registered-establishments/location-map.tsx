import { useState } from "react";
import { MapPin } from "lucide-react";
import { AdvancedMarker } from "@vis.gl/react-google-maps";
import { googleMapsApiKey, mapPosition } from "@/services/maps/basemap";
import { GoogleMap } from "@/services/maps/google-map";
import type { Coordinates } from "@/features/establishments/registration-types";
import styles from "../../establishment-owners.module.css";

export function LocationMap({ latitude, longitude, name }: Coordinates & { name: string }) {
  const [loading, setLoading] = useState(Boolean(googleMapsApiKey));
  const [unavailable, setUnavailable] = useState(!googleMapsApiKey);
  const position = mapPosition({ latitude, longitude });
  return (
    <div className={styles.locationMap} role="region" aria-label={`Map location of ${name}`}>
      <GoogleMap
        defaultCenter={position}
        defaultZoom={15}
        scrollwheel={false}
        zoomControl
        onTilesLoaded={() => { setLoading(false); setUnavailable(false); }}
        onUnavailable={() => { setUnavailable(true); setLoading(false); }}
      >
        <AdvancedMarker position={position} title={name}>
          <MapPin size={28} fill="currentColor" stroke="white" className={styles.mapPin} aria-label={name} />
        </AdvancedMarker>
      </GoogleMap>
      {loading && <p className={styles.mapMessage} role="status">Loading map tiles…</p>}
      {unavailable && <p className={styles.mapMessage} role="status">Map tiles are unavailable. The saved coordinates are shown below.</p>}
    </div>
  );
}
