import type { DashboardNotification, NotificationCategory } from "../types";
import { uid } from "@/utils/admin-format";

export function makeNotification(data: {
  category: NotificationCategory;
  title: string;
  description: string;
  createdAt: string;
  incidentId?: string | null;
  establishmentId?: string | null;
  severity: DashboardNotification["severity"];
}): DashboardNotification {
  return {
    id: uid("notif"),
    category: data.category,
    title: data.title,
    description: data.description,
    createdAt: data.createdAt,
    read: false,
    incidentId: data.incidentId ?? null,
    establishmentId: data.establishmentId ?? null,
    severity: data.severity,
  };
}
