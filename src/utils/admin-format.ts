import type {
  DeviceHealthStatus,
  SprinklerStatus,
  UpsStatus,
} from "@/features/control-panels/types";
import type { EstablishmentMonitoringStatus } from "@/features/establishments/types";
import type { IncidentStatus } from "@/features/incidents-reports/types";
import type { ResponderStatus } from "@/features/fire-responders/types";

export const PHT_TIME_ZONE = "Asia/Manila";

export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export function cx(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ");
}

export function phtParts(date: Date | string) {
  const value = typeof date === "string" ? new Date(date) : date;
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: PHT_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const parts = Object.fromEntries(
    formatter.formatToParts(value).map((part) => [part.type, part.value]),
  );
  return {
    year: Number(parts.year),
    month: Number(parts.month) - 1,
    day: Number(parts.day),
    hour: Number(parts.hour),
    minute: Number(parts.minute),
    second: Number(parts.second),
  };
}

export function currentPhtParts(now: Date = new Date()) {
  return phtParts(now);
}

export function formatPhtDate(
  value: Date | string | null,
  options: Intl.DateTimeFormatOptions = {
    month: "short",
    day: "numeric",
    year: "numeric",
  },
) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: PHT_TIME_ZONE,
    ...options,
  }).format(new Date(value));
}

export function formatPhtTime(value: Date | string | null, withSeconds = false) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: PHT_TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
    ...(withSeconds ? { second: "2-digit" } : {}),
    hour12: true,
  }).format(new Date(value));
}

export function formatPhtDateTime(value: Date | string | null) {
  if (!value) return "—";
  return `${formatPhtDate(value)} · ${formatPhtTime(value)}`;
}

export function formatPhtClock(value: Date = new Date()) {
  const date = new Intl.DateTimeFormat("en-PH", {
    timeZone: PHT_TIME_ZONE,
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(value);
  const time = new Intl.DateTimeFormat("en-PH", {
    timeZone: PHT_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }).format(value);
  return { date, time };
}

export function formatDurationBetween(
  start: string | Date | null,
  end: string | Date | null,
  fallback = "—",
) {
  if (!start || !end) return fallback;
  const ms = Math.max(0, new Date(end).getTime() - new Date(start).getTime());
  return formatDurationMs(ms);
}

export function formatDurationMs(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${String(seconds).padStart(2, "0")}s`;
  return `${seconds}s`;
}

export function formatRelativeTime(value: string | Date, now: Date = new Date()) {
  const delta = now.getTime() - new Date(value).getTime();
  if (!Number.isFinite(delta)) return "—";
  if (delta < 45_000) return "just now";
  const minutes = Math.floor(delta / 60_000);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatPhtDate(value);
}

export function formatMinutes(value: number | null, digits = 1) {
  if (value === null || !Number.isFinite(value)) return "Unavailable";
  return `${value.toFixed(digits)} min`;
}

export function formatNumber(value: number | null | undefined) {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-PH").format(value);
}

export function formatPercent(value: number | null, digits = 0) {
  if (value === null || !Number.isFinite(value)) return "Unavailable";
  return `${(value * 100).toFixed(digits)}%`;
}

export function isMonthAvailable(
  year: number,
  monthIndex: number,
  now: Date = new Date(),
) {
  const current = currentPhtParts(now);
  if (year < current.year) return true;
  if (year > current.year) return false;
  return monthIndex <= current.month;
}

export function isCurrentMonth(
  year: number,
  monthIndex: number,
  now: Date = new Date(),
) {
  const current = currentPhtParts(now);
  return year === current.year && monthIndex === current.month;
}

export function startOfPhtDay(date: Date) {
  const parts = phtParts(date);
  return new Date(
    `${parts.year}-${String(parts.month + 1).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}T00:00:00+08:00`,
  );
}

export function makePhtDate(
  year: number,
  monthIndex: number,
  day: number,
  hour = 8,
  minute = 0,
) {
  return new Date(
    `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00+08:00`,
  );
}

export function addMinutes(value: Date | string, minutes: number) {
  return new Date(new Date(value).getTime() + minutes * 60_000);
}

export function uid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export const INCIDENT_STATUS_LABELS: Record<IncidentStatus, string> = {
  "pending-verification": "Pending verification",
  confirmed: "Confirmed",
  acknowledged: "Acknowledged",
  dispatched: "Dispatched",
  responding: "Responding",
  "on-scene": "On scene",
  controlled: "Fire controlled",
  resolved: "Resolved",
  "false-alarm": "False alarm",
  cancelled: "Cancelled",
};

export function incidentStatusTone(status: IncidentStatus) {
  if (status === "resolved") return "success" as const;
  if (status === "false-alarm" || status === "cancelled") return "neutral" as const;
  if (status === "controlled") return "warning" as const;
  if (status === "pending-verification") return "warning" as const;
  if (status === "on-scene" || status === "responding" || status === "dispatched")
    return "info" as const;
  return "critical" as const;
}

export const RESPONDER_STATUS_LABELS: Record<ResponderStatus, string> = {
  available: "Available",
  dispatched: "Dispatched",
  responding: "Responding",
  "on-scene": "On scene",
  "on-duty": "On duty",
  "off-duty": "Off duty",
};

export const ESTABLISHMENT_STATUS_LABELS: Record<
  EstablishmentMonitoringStatus,
  string
> = {
  normal: "Monitoring normal",
  warning: "Needs attention",
  critical: "Fire incident",
  offline: "Panel offline",
};

export const DEVICE_STATUS_LABELS: Record<DeviceHealthStatus, string> = {
  online: "Online",
  offline: "Offline",
  warning: "Warning",
  alert: "Alert",
  maintenance: "Maintenance",
};

export const SPRINKLER_STATUS_LABELS: Record<SprinklerStatus, string> = {
  ready: "Ready",
  activated: "Activated",
  offline: "Offline",
  fault: "Fault",
  unavailable: "Unavailable",
};

export const UPS_STATUS_LABELS: Record<UpsStatus, string> = {
  normal: "Normal",
  "on-battery": "On battery",
  bypass: "Bypass",
  fault: "Fault",
  unknown: "Unknown",
};

export function sortByDateDesc<T>(items: T[], getDate: (item: T) => string | null) {
  return [...items].sort((a, b) => {
    const aTime = getDate(a) ? new Date(getDate(a) as string).getTime() : 0;
    const bTime = getDate(b) ? new Date(getDate(b) as string).getTime() : 0;
    return bTime - aTime;
  });
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function average(values: number[]) {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}
