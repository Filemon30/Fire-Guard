"use client";

import {
  APIProvider,
  APILoadingStatus,
  Map,
  useApiLoadingStatus,
  type MapProps,
} from "@vis.gl/react-google-maps";
import { useEffect } from "react";
import { googleMapsApiKey } from "./basemap";

function GoogleMapCanvas({ onUnavailable, ...props }: MapProps & {
  onUnavailable?: () => void;
}) {
  const status = useApiLoadingStatus();

  useEffect(() => {
    if (status === APILoadingStatus.FAILED || status === APILoadingStatus.AUTH_FAILURE) {
      onUnavailable?.();
    }
  }, [onUnavailable, status]);

  return (
    <Map
      mapId={process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID || "DEMO_MAP_ID"}
      colorScheme="DARK"
      disableDefaultUI
      clickableIcons={false}
      headingInteractionEnabled={false}
      tiltInteractionEnabled={false}
      {...props}
    />
  );
}

export function GoogleMap(props: MapProps & { onUnavailable?: () => void }) {
  if (!googleMapsApiKey) return null;

  return (
    <APIProvider apiKey={googleMapsApiKey} language="en" region="PH">
      <GoogleMapCanvas {...props} />
    </APIProvider>
  );
}
