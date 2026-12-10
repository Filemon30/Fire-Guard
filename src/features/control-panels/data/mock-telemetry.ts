import type { MonthlyConnectivityPoint } from "@/features/reports-analytics/types";
import type { Device } from "@/features/control-panels/types";
import { MONTHS, MONTHS_SHORT, currentPhtParts } from "@/utils/admin-format";

const PREVIOUS_ONLINE = [74, 75, 73, 76, 77, 75, 78, 77, 79, 78, 80, 79];
const PREVIOUS_DISCONNECTIONS = [5, 4, 6, 3, 4, 5, 3, 5, 2, 4, 3, 4];
const CURRENT_ONLINE = [79, 80, 78, 81, 82, 80, 83, 84, 82, 85, 84, 82];
const CURRENT_DISCONNECTIONS = [4, 3, 5, 2, 4, 3, 2, 4, 3, 2, 3, 2];

export function createMockConnectivityHistory(
  anchor: Date,
  devices: Device[],
): MonthlyConnectivityPoint[] {
  const now = currentPhtParts(anchor);
  const totalDevices = devices.length;
  const onlineNow = devices.filter((device) => device.status !== "offline").length;
  const offlineNow = totalDevices - onlineNow;
  const history: MonthlyConnectivityPoint[] = [];

  for (let month = 0; month < 12; month += 1) {
    history.push({
      year: now.year - 1,
      month,
      label: MONTHS[month],
      shortLabel: MONTHS_SHORT[month],
      averageOnline: Math.min(totalDevices, PREVIOUS_ONLINE[month]),
      averageOffline: Math.max(0, totalDevices - PREVIOUS_ONLINE[month]),
      disconnections: PREVIOUS_DISCONNECTIONS[month],
      available: true,
      partial: false,
    });
  }

  for (let month = 0; month <= now.month; month += 1) {
    const isCurrent = month === now.month;
    history.push({
      year: now.year,
      month,
      label: MONTHS[month],
      shortLabel: MONTHS_SHORT[month],
      averageOnline: isCurrent
        ? onlineNow
        : Math.min(totalDevices, CURRENT_ONLINE[month] ?? onlineNow),
      averageOffline: isCurrent
        ? offlineNow
        : Math.max(0, totalDevices - (CURRENT_ONLINE[month] ?? onlineNow)),
      disconnections: isCurrent ? 2 : CURRENT_DISCONNECTIONS[month] ?? 1,
      available: true,
      partial: isCurrent,
    });
  }

  return history;
}
