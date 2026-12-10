import type {
  AnnualAnalytics,
  AnnualSummary,
  IncidentStatusDistribution,
  MonthlyConnectivityPoint,
  MonthlyIncidentPoint,
  MonthlyResponsePoint,
} from "@/features/reports-analytics/types";
import type { Incident } from "@/features/incidents-reports/types";
import {
  MONTHS,
  MONTHS_SHORT,
  average,
  currentPhtParts,
  isCurrentMonth,
  isMonthAvailable,
  phtParts,
} from "@/utils/admin-format";

function minutesBetween(start: string | null, end: string | null) {
  if (!start || !end) return null;
  const minutes = (new Date(end).getTime() - new Date(start).getTime()) / 60_000;
  return Number.isFinite(minutes) && minutes >= 0 ? minutes : null;
}

function round(value: number | null, digits = 2) {
  if (value === null) return null;
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

export function getAvailableYears(incidents: Incident[], now = new Date()) {
  const years = new Set<number>();
  incidents.forEach((incident) => years.add(phtParts(incident.detectedAt).year));
  const current = currentPhtParts(now).year;
  if (!years.has(current)) years.add(current);
  return Array.from(years).sort((a, b) => b - a);
}

export function getIncidentStatusDistribution(
  incidents: Incident[],
  year: number,
): IncidentStatusDistribution {
  const distribution: IncidentStatusDistribution = {
    pending: 0,
    active: 0,
    resolved: 0,
    falseAlarm: 0,
    cancelled: 0,
  };
  incidents.forEach((incident) => {
    if (phtParts(incident.detectedAt).year !== year) return;
    if (incident.status === "pending-verification") distribution.pending += 1;
    else if (incident.status === "resolved") distribution.resolved += 1;
    else if (incident.status === "false-alarm") distribution.falseAlarm += 1;
    else if (incident.status === "cancelled") distribution.cancelled += 1;
    else distribution.active += 1;
  });
  return distribution;
}

export function getAnnualAnalytics({
  incidents,
  connectivityHistory,
  year,
  now = new Date(),
}: {
  incidents: Incident[];
  connectivityHistory: MonthlyConnectivityPoint[];
  year: number;
  now?: Date;
}): AnnualAnalytics {
  const availableYears = getAvailableYears(incidents, now);
  const yearIncidents = incidents.filter(
    (incident) => phtParts(incident.detectedAt).year === year,
  );
  const byMonth: Incident[][] = Array.from({ length: 12 }, () => []);
  yearIncidents.forEach((incident) => {
    const month = phtParts(incident.detectedAt).month;
    byMonth[month].push(incident);
  });

  const monthlyIncidents: MonthlyIncidentPoint[] = MONTHS.map((label, month) => {
    const available = isMonthAvailable(year, month, now);
    const partial = isCurrentMonth(year, month, now);
    const monthRecords = byMonth[month];
    return {
      month,
      label,
      shortLabel: MONTHS_SHORT[month],
      alerts: available ? monthRecords.length : null,
      confirmed: available
        ? monthRecords.filter((incident) => incident.outcome === "confirmed").length
        : null,
      resolved: available
        ? monthRecords.filter(
            (incident) => incident.outcome === "confirmed" && incident.status === "resolved",
          ).length
        : null,
      falseAlarms: available
        ? monthRecords.filter((incident) => incident.outcome === "false-alarm").length
        : null,
      available,
      partial,
    };
  });

  const monthlyResponse: MonthlyResponsePoint[] = MONTHS.map((label, month) => {
    const available = isMonthAvailable(year, month, now);
    const partial = isCurrentMonth(year, month, now);
    const monthRecords = byMonth[month].filter(
      (incident) =>
        incident.outcome === "confirmed" &&
        incident.verifiedAt &&
        incident.dispatchAt &&
        incident.arrivalAt,
    );
    const dispatchTimes = monthRecords
      .map((incident) => minutesBetween(incident.verifiedAt, incident.dispatchAt))
      .filter((value): value is number => value !== null);
    const travelTimes = monthRecords
      .map((incident) => minutesBetween(incident.dispatchAt, incident.arrivalAt))
      .filter((value): value is number => value !== null);
    const totalTimes = monthRecords
      .map((incident) => minutesBetween(incident.verifiedAt, incident.arrivalAt))
      .filter((value): value is number => value !== null);
    return {
      month,
      label,
      shortLabel: MONTHS_SHORT[month],
      dispatchMinutes: available ? round(average(dispatchTimes)) : null,
      travelMinutes: available ? round(average(travelTimes)) : null,
      totalMinutes: available ? round(average(totalTimes)) : null,
      available,
      partial,
    };
  });

  const monthlyConnectivity: MonthlyConnectivityPoint[] = MONTHS.map((label, month) => {
    const record = connectivityHistory.find(
      (entry) => entry.year === year && entry.month === month,
    );
    const available = Boolean(record?.available) && isMonthAvailable(year, month, now);
    return {
      year,
      month,
      label,
      shortLabel: MONTHS_SHORT[month],
      averageOnline: available ? record?.averageOnline ?? null : null,
      averageOffline: available ? record?.averageOffline ?? null : null,
      disconnections: available ? record?.disconnections ?? null : null,
      available,
      partial: Boolean(record?.partial) || isCurrentMonth(year, month, now),
    };
  });

  const confirmed = yearIncidents.filter(
    (incident) => incident.outcome === "confirmed",
  );
  const resolved = confirmed.filter((incident) => incident.status === "resolved");
  const falseAlarms = yearIncidents.filter(
    (incident) => incident.outcome === "false-alarm",
  );
  const arrivals = confirmed
    .map((incident) => minutesBetween(incident.verifiedAt, incident.arrivalAt))
    .filter((value): value is number => value !== null);
  const highest = monthlyIncidents.reduce<MonthlyIncidentPoint | null>(
    (best, point) => {
      if (!point.available || point.alerts === null) return best;
      if (!best || best.alerts === null || point.alerts > best.alerts) return point;
      return best;
    },
    null,
  );
  const current = currentPhtParts(now);

  const summary: AnnualSummary = {
    year,
    totalAlerts: yearIncidents.length,
    totalConfirmed: confirmed.length,
    totalResolved: resolved.length,
    totalFalseAlarms: falseAlarms.length,
    averageResponseMinutes: round(average(arrivals)),
    highestMonthLabel: highest && (highest.alerts ?? 0) > 0 ? highest.label : null,
    highestMonthAlerts: highest && (highest.alerts ?? 0) > 0 ? highest.alerts : null,
    resolutionRate:
      confirmed.length > 0 ? resolved.length / confirmed.length : null,
    hasPartialMonth: year === current.year,
    partialMonthLabel: year === current.year ? MONTHS[current.month] : null,
  };

  return {
    year,
    availableYears,
    summary,
    incidents: monthlyIncidents,
    responseTimes: monthlyResponse,
    connectivity: monthlyConnectivity,
    statusDistribution: getIncidentStatusDistribution(incidents, year),
  };
}
