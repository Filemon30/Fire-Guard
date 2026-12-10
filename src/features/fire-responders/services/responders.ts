import type { DashboardState } from "@/store/types";
import type { ResponderOverview } from "@/features/fire-responders/types";

export function getResponderOverview(
  state: Pick<DashboardState, "responders" | "notifications">,
): ResponderOverview {
  const responders = state.responders;
  return {
    total: responders.length,
    onDuty: responders.filter((responder) => responder.status !== "off-duty").length,
    available: responders.filter((responder) => responder.status === "available").length,
    dispatched: responders.filter((responder) => responder.status === "dispatched").length,
    responding: responders.filter((responder) => responder.status === "responding").length,
    onScene: responders.filter((responder) => responder.status === "on-scene").length,
    offDuty: responders.filter((responder) => responder.status === "off-duty").length,
    pendingBackupRequests: state.notifications.filter(
      (notification) => notification.category === "backup" && !notification.read,
    ).length,
  };
}
