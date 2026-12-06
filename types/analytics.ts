export interface MonthlyIncidentPoint {
  month: number;
  label: string;
  shortLabel: string;
  alerts: number | null;
  confirmed: number | null;
  resolved: number | null;
  falseAlarms: number | null;
  available: boolean;
  partial: boolean;
}

export interface MonthlyResponsePoint {
  month: number;
  label: string;
  shortLabel: string;
  dispatchMinutes: number | null;
  travelMinutes: number | null;
  totalMinutes: number | null;
  available: boolean;
  partial: boolean;
}

export interface MonthlyConnectivityPoint {
  year: number;
  month: number;
  label: string;
  shortLabel: string;
  averageOnline: number | null;
  averageOffline: number | null;
  disconnections: number | null;
  available: boolean;
  partial: boolean;
}

export interface IncidentStatusDistribution {
  pending: number;
  active: number;
  resolved: number;
  falseAlarm: number;
  cancelled: number;
}

export interface AnnualSummary {
  year: number;
  totalAlerts: number;
  totalConfirmed: number;
  totalResolved: number;
  totalFalseAlarms: number;
  averageResponseMinutes: number | null;
  highestMonthLabel: string | null;
  highestMonthAlerts: number | null;
  resolutionRate: number | null;
  hasPartialMonth: boolean;
  partialMonthLabel: string | null;
}

export interface AnnualAnalytics {
  year: number;
  availableYears: number[];
  summary: AnnualSummary;
  incidents: MonthlyIncidentPoint[];
  responseTimes: MonthlyResponsePoint[];
  connectivity: MonthlyConnectivityPoint[];
  statusDistribution: IncidentStatusDistribution;
}
