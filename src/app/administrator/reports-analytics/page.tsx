import { MODULE_DESCRIPTIONS, MODULE_LABELS } from "@/config/admin-navigation";
import { AnalyticsView } from "@/features/reports-analytics/analytics-view";

export const metadata = {
  title: MODULE_LABELS["reports"] + " | Fire Guard",
  description: MODULE_DESCRIPTIONS["reports"],
};

export default function ReportsAnalyticsPage() {
  return <AnalyticsView />;
}
