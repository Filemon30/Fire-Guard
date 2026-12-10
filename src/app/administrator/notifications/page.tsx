import { MODULE_DESCRIPTIONS, MODULE_LABELS } from "@/config/admin-navigation";
import { NotificationsView } from "@/features/notifications/notifications-view";

export const metadata = {
  title: MODULE_LABELS["notifications"] + " | Fire Guard",
  description: MODULE_DESCRIPTIONS["notifications"],
};

export default function NotificationsPage() {
  return <NotificationsView />;
}
