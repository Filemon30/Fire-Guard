import { MODULE_DESCRIPTIONS, MODULE_LABELS } from "@/config/admin-navigation";
import { ControlPanelsView } from "@/features/control-panels/control-panels-view";

export const metadata = {
  title: MODULE_LABELS["control-panels"] + " | Fire Guard",
  description: MODULE_DESCRIPTIONS["control-panels"],
};

export default function ControlPanelsPage() {
  return <ControlPanelsView />;
}
