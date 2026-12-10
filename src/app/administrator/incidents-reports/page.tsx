import { MODULE_DESCRIPTIONS, MODULE_LABELS } from "@/config/admin-navigation";
import { IncidentsView } from "@/features/incidents-reports/incidents-view";

export const metadata = {
  title: MODULE_LABELS["incidents"] + " | Fire Guard",
  description: MODULE_DESCRIPTIONS["incidents"],
};

export default function IncidentsReportsPage() {
  return <IncidentsView />;
}
