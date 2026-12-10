import { useMemo } from "react";
import { getAnnualAnalytics } from "../services/analytics";
import type { DashboardState } from "@/store/types";

export function useAnnualAnalytics(
  incidents: DashboardState["incidents"],
  connectivityHistory: DashboardState["connectivityHistory"],
  year: number,
) {
  return useMemo(
    () => getAnnualAnalytics({ incidents, connectivityHistory, year }),
    [incidents, connectivityHistory, year],
  );
}
