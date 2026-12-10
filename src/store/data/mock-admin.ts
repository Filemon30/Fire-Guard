import type { DashboardSettings } from "@/features/settings/types";
import type { AdminProfile } from "@/features/profile/types";

export const administratorProfile: AdminProfile = {
  name: "Alex R. Mercado",
  email: "alex.mercado@fireguard.local",
  phone: "0917 880 2145",
  role: "Fire Operations Administrator",
  station: "BFP Valencia City Fire Station",
  badgeNumber: "BFP-VC-014",
  shift: "Shift A · 08:00–20:00 PHT",
};

export const defaultSettings: DashboardSettings = {
  notifyIncidents: true,
  notifyDevices: true,
  notifyPower: true,
  notifyDispatch: true,
  browserNotifications: false,
  compactTables: true,
  showMapClusters: true,
  autoRefreshSeconds: 30,
  responseTimeTargetMinutes: 12,
};

export const VALENCIA_CITY_CENTER = {
  latitude: 7.9065266,
  longitude: 125.0940073,
  zoom: 13,
  minZoom: 10,
  maxZoom: 19,
};
