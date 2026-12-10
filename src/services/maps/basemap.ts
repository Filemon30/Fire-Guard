export const valenciaMapCenter = {
  latitude: 7.9065266,
  longitude: 125.0940073,
  zoom: 13,
};

export const googleMapsApiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

export function mapPosition(point: { latitude: number; longitude: number }) {
  return { lat: point.latitude, lng: point.longitude };
}
