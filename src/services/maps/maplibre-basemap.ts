import { setWorkerUrl, type StyleSpecification } from "maplibre-gl";

setWorkerUrl("/maplibre-gl-worker.mjs");

const geoapifyKey = process.env.NEXT_PUBLIC_GEOAPIFY_API_KEY;
export const geoapifyMapStyle = geoapifyKey
  ? `https://maps.geoapify.com/v1/styles/dark-matter/style.json?apiKey=${geoapifyKey}`
  : undefined;

export const fallbackMapStyle: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      maxzoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    },
  },
  layers: [{ id: "osm-raster", type: "raster", source: "osm" }],
};
