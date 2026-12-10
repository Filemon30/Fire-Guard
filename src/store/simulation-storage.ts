import type { DashboardState } from "./types";
import { DASHBOARD_STATE_VERSION, createMockDashboardState } from "./data/mock-dashboard";
import { createMockInstallationRecords } from "@/features/establishments/data/mock-installations";

const STORAGE_KEY = "fireguard:dashboard-state:v3";
// Pre-reset snapshot: its records are discarded on load (fresh seeded
// timeline), but the administrator profile and console settings carry over,
// matching the Settings → Reset simulation behavior.
const LEGACY_STORAGE_KEY = "fireguard:dashboard-state:v2";
const STORAGE_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 30;

function isValidStoredState(value: unknown): value is DashboardState {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<DashboardState>;
  return (
    candidate.version === DASHBOARD_STATE_VERSION &&
    Array.isArray(candidate.incidents) &&
    candidate.incidents.length > 0 &&
    Array.isArray(candidate.establishments) &&
    Array.isArray(candidate.devices) &&
    Array.isArray(candidate.responders) &&
    Array.isArray(candidate.notifications) &&
    Array.isArray(candidate.activities) &&
    Array.isArray(candidate.connectivityHistory) &&
    Boolean(candidate.profile) &&
    Boolean(candidate.settings)
  );
}

export function readSimulationSnapshot() {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

export function loadSimulationState(raw = readSimulationSnapshot()): DashboardState {
  const fallback = createMockDashboardState(new Date());
  if (typeof window === "undefined") return fallback;
  try {
    if (!raw) {
      try {
        const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
        if (legacyRaw) {
          const legacy = asRecord(JSON.parse(legacyRaw));
          if (legacy.profile && legacy.settings) {
            return {
              ...fallback,
              profile: legacy.profile as DashboardState["profile"],
              settings: legacy.settings as DashboardState["settings"],
            };
          }
        }
      } catch {
        // Fall through to the seeded state below.
      }
      return fallback;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isValidStoredState(parsed)) return fallback;
    const initializedAt = new Date(parsed.initializedAt).getTime();
    if (!parsed.establishments.some((establishment) => establishment.registration) && (
      !Number.isFinite(initializedAt) ||
      Date.now() - initializedAt > STORAGE_MAX_AGE_MS
    )) {
      return {
        ...fallback,
        profile: parsed.profile,
        settings: parsed.settings,
      };
    }
    // Seed any active-incident mocks added after this state was saved (matched
    // by id, so incidents already present — even resolved ones — are untouched).
    const storedIncidentIds = new Set(parsed.incidents.map((incident) => incident.id));
    const missingActiveIncidents = fallback.incidents.filter(
      (incident) =>
        incident.id.startsWith("inc-active-") && !storedIncidentIds.has(incident.id),
    );
    // Older saves may carry fire-station records, a station dispatch on an
    // incident, and responders created by that dispatch. Strip all of them
    // while keeping the rest of the saved simulation intact.
    const stationResponderIds = new Set(
      parsed.responders
        .filter((responder) =>
          responder.id.startsWith("station-team-leader-") ||
          responder.id.startsWith("station-leader-"),
        )
        .map((responder) => responder.id),
    );
    const sanitizedIncidents = [...parsed.incidents, ...missingActiveIncidents]
      .sort((a, b) => new Date(b.detectedAt).getTime() - new Date(a.detectedAt).getTime())
      .map((incident) => {
        const sanitized = { ...incident };
        delete (sanitized as Record<string, unknown>).stationDispatch;
        return {
          ...sanitized,
          assignedResponderIds: sanitized.assignedResponderIds.filter(
            (id) => !stationResponderIds.has(id),
          ),
        };
      });
    const sanitized: DashboardState = {
      ...parsed,
      incidents: sanitizedIncidents,
      responders: parsed.responders.filter(
        (responder) => !stationResponderIds.has(responder.id),
      ),
      owners: parsed.owners?.length ? parsed.owners : fallback.owners,
      installationRecords:
        parsed.installationRecords ??
        createMockInstallationRecords(parsed.establishments, new Date(parsed.initializedAt)),
    };
    delete (sanitized as unknown as Record<string, unknown>).fireStations;
    return sanitized;
  } catch {
    return fallback;
  }
}

export function writeSimulationSnapshot(state: DashboardState, expected: string | null) {
  if (window.localStorage.getItem(STORAGE_KEY) !== expected) {
    throw new Error("This registry changed in another tab. Review the latest records before saving.");
  }
  const serialized = JSON.stringify(state);
  window.localStorage.setItem(STORAGE_KEY, serialized);
  return serialized;
}

export function withSimulationWrite<T>(write: () => T): Promise<T> {
  if (navigator.locks) return navigator.locks.request(STORAGE_KEY, write);
  return Promise.resolve().then(write);
}
