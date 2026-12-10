import { MODULE_DESCRIPTIONS, MODULE_LABELS } from "@/config/admin-navigation";
import { SettingsView } from "@/features/settings/settings-view";

export const metadata = {
  title: MODULE_LABELS["settings"] + " | Fire Guard",
  description: MODULE_DESCRIPTIONS["settings"],
};

export default function SettingsPage() {
  return <SettingsView />;
}
