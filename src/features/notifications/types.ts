export type NotificationCategory =
  | "incident"
  | "sensor"
  | "device"
  | "power"
  | "sprinkler"
  | "backup"
  | "dispatch";

export interface DashboardNotification {
  id: string;
  category: NotificationCategory;
  title: string;
  description: string;
  createdAt: string;
  read: boolean;
  incidentId: string | null;
  establishmentId: string | null;
  severity: "info" | "success" | "warning" | "critical";
}
