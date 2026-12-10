import { Suspense } from "react";
import { MODULE_DESCRIPTIONS, MODULE_LABELS } from "@/config/admin-navigation";
import { LiveMonitoringView } from "@/features/live-monitoring-map/live-monitoring-view";

export const metadata = {
  title: MODULE_LABELS["live-monitoring"] + " | Fire Guard",
  description: MODULE_DESCRIPTIONS["live-monitoring"],
};

export default function LiveMonitoringMapPage() {
  return <Suspense fallback={<p role="status">Loading live monitoring map…</p>}><LiveMonitoringView /></Suspense>;
}
