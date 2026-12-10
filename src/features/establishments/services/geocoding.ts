import { googleMapsApiKey, mapPosition, valenciaMapCenter } from "@/services/maps/basemap";
import type { Coordinates, RegistryAddress } from "../registration-types";
import { validCoordinates } from "../schemas/registration-schema";

export interface GeocodedLocation extends Coordinates {
  label: string;
  address: Partial<RegistryAddress>;
}

const geoapifyKey = process.env.NEXT_PUBLIC_GEOAPIFY_API_KEY;
export const hasAddressProvider = Boolean(googleMapsApiKey || geoapifyKey);
const valenciaProximity = "125.0940073,7.9065266";

async function lookupGeoapify(
  endpoint: "search" | "reverse",
  query: Record<string, string>,
  signal: AbortSignal,
): Promise<GeocodedLocation[]> {
  if (!geoapifyKey) return [];
  const params = new URLSearchParams({ ...query, format: "json", lang: "en", apiKey: geoapifyKey });
  const response = await fetch(`https://api.geoapify.com/v1/geocode/${endpoint}?${params}`, { signal });
  if (!response.ok) throw new Error("Address lookup is temporarily unavailable.");
  const payload: unknown = await response.json();
  if (!payload || typeof payload !== "object" || !("results" in payload) || !Array.isArray(payload.results)) return [];
  return payload.results.flatMap((entry: unknown) => {
    if (!entry || typeof entry !== "object") return [];
    const fields = entry as Record<string, unknown>;
    const text = (name: string) => typeof fields[name] === "string" ? fields[name].trim() : "";
    if (typeof fields.lat !== "number" || typeof fields.lon !== "number") return [];
    const location = { latitude: fields.lat, longitude: fields.lon };
    if (!validCoordinates(location) || !text("formatted")) return [];
    return [{
      ...location, label: text("formatted"),
      address: {
        complete: text("formatted"), city: text("city") || text("town") || text("municipality"),
        province: text("county"), barangay: text("suburb") || text("district"),
        street: [text("housenumber"), text("street")].filter(Boolean).join(" "),
      },
    }];
  });
}

interface GooglePlace {
  displayName?: { text: string };
  formattedAddress?: string;
  location?: { latitude: number; longitude: number };
  addressComponents?: Array<{ types: string[]; longText: string }>;
}

function registryAddress(complete: string, parts: Array<{ types: string[]; text: string }>) {
  const part = (...types: string[]) =>
    types.map((type) => parts.find((item) => item.types.includes(type))?.text).find(Boolean);
  return {
    complete,
    city: part("locality", "administrative_area_level_3"),
    province: part("administrative_area_level_2"),
    barangay: part("sublocality_level_1", "sublocality", "neighborhood"),
    street: [part("street_number"), part("route")].filter(Boolean).join(" "),
  };
}

async function searchGooglePlaces(query: string, signal: AbortSignal, nearbyOnly: boolean) {
  if (!googleMapsApiKey) return [];

  const position = mapPosition(valenciaMapCenter);
  const area = nearbyOnly ? {
    locationRestriction: {
      rectangle: {
        low: { latitude: position.lat - 0.225, longitude: position.lng - 0.228 },
        high: { latitude: position.lat + 0.225, longitude: position.lng + 0.228 },
      },
    },
  } : {
    locationBias: { circle: { center: { latitude: position.lat, longitude: position.lng }, radius: 25_000 } },
  };
  const response = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    signal,
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": googleMapsApiKey,
      "X-Goog-FieldMask": "places.displayName,places.formattedAddress,places.location,places.addressComponents",
    },
    body: JSON.stringify({ textQuery: query, pageSize: 6, languageCode: "en", regionCode: "PH", ...area }),
  });
  if (!response.ok) throw new Error("Google Places search is unavailable.");

  const { places = [] }: { places?: GooglePlace[] } = await response.json();
  return places.flatMap(({ displayName, formattedAddress, location, addressComponents = [] }) => {
    if (!location || !validCoordinates(location) || !formattedAddress) return [];
    const address = registryAddress(formattedAddress, addressComponents.map(({ types, longText }) => ({
      types,
      text: longText,
    })));
    const label = [displayName?.text, formattedAddress].filter(Boolean).join(" · ");
    return [{ ...location, label, address }];
  });
}

export async function searchEstablishmentAddress(query: string, signal: AbortSignal) {
  try {
    const results = await searchGooglePlaces(query, signal, false);
    if (results.length) return results;
  } catch (error) {
    if (signal.aborted || !geoapifyKey) throw error;
  }
  return lookupGeoapify("search", {
    text: query, limit: "6", filter: "countrycode:ph", bias: `proximity:${valenciaProximity}`,
  }, signal);
}

export async function reverseEstablishmentAddress(location: Coordinates, signal: AbortSignal) {
  if (googleMapsApiKey && typeof globalThis.google?.maps?.importLibrary === "function") {
    try {
      const { Geocoder } = await google.maps.importLibrary("geocoding") as google.maps.GeocodingLibrary;
      signal.throwIfAborted();
      const { results } = await new Geocoder().geocode({
        location: mapPosition(location),
        region: "PH",
        fulfillOnZeroResults: true,
      });
      signal.throwIfAborted();
      if (results[0]) {
        const { formatted_address, address_components } = results[0];
        const address = registryAddress(formatted_address, address_components.map(({ types, long_name }) => ({
          types,
          text: long_name,
        })));
        return { ...location, label: formatted_address, address };
      }
    } catch (error) {
      if (signal.aborted || !geoapifyKey) throw error;
    }
  }
  const results = await lookupGeoapify("reverse", {
    lat: String(location.latitude), lon: String(location.longitude), limit: "1",
  }, signal);
  return results[0];
}
