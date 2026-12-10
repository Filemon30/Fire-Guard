"use client";

import { useAdminConsole } from "@/providers/admin-context";
import { NotificationsDrawer } from "./components/notifications-drawer";

export function NotificationsView() {
  const { state, actions, navigate } = useAdminConsole();

  return (
    <NotificationsDrawer
      notifications={state.notifications}
      onClose={() => navigate("dashboard")}
      onMarkRead={actions.onMarkNotificationRead}
      onMarkAllRead={actions.onMarkAllNotificationsRead}
      onOpenIncident={actions.onOpenIncident}
    />
  );
}
