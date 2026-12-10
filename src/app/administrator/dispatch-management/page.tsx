import { MODULE_DESCRIPTIONS, MODULE_LABELS } from "@/config/admin-navigation";
import { DispatchView } from "@/features/dispatch-management/dispatch-view";

export const metadata = {
  title: MODULE_LABELS["dispatch"] + " | Fire Guard",
  description: MODULE_DESCRIPTIONS["dispatch"],
};

export default function DispatchManagementPage() {
  return <DispatchView />;
}
