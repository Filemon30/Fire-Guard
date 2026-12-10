import { useMemo, useState } from "react";
import {
  Bell,
  CheckCheck,
  Filter,
  Flame,
  Info,
  Radio,
  ShieldAlert,
  Siren,
  TriangleAlert,
  X,
} from "lucide-react";
import type { DashboardNotification, NotificationCategory } from "@/features/notifications/types";
import { formatPhtDateTime, formatRelativeTime } from "@/utils/admin-format";
import { EmptyState } from "@/components/ui/admin-ui";
import styles from "@/styles/admin.module.css";

const CATEGORY_LABELS: Record<NotificationCategory, string> = {
  incident: "Incident",
  sensor: "Sensor",
  device: "Device",
  power: "Power",
  sprinkler: "Sprinkler",
  backup: "Backup",
  dispatch: "Dispatch",
};

function NotificationIcon({ category }: { category: NotificationCategory }) {
  if (category === "sensor" || category === "incident") return Flame;
  if (category === "power" || category === "device") return Radio;
  if (category === "dispatch") return Siren;
  if (category === "backup") return ShieldAlert;
  return TriangleAlert;
}

export function NotificationsDrawer({
  notifications,
  onClose,
  onMarkRead,
  onMarkAllRead,
  onOpenIncident,
}: {
  notifications: DashboardNotification[];
  onClose: () => void;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onOpenIncident: (incidentId: string) => void;
}) {
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [category, setCategory] = useState<"all" | NotificationCategory>("all");
  const unread = notifications.filter((notification) => !notification.read).length;

  const visible = useMemo(
    () =>
      notifications.filter((notification) => {
        if (filter === "unread" && notification.read) return false;
        if (category !== "all" && notification.category !== category) return false;
        return true;
      }),
    [category, filter, notifications],
  );

  return (
    <div className={styles.drawerOverlay} role="presentation" onMouseDown={onClose}>
      <aside
        className={[styles.drawer, styles.notificationDrawer].join(" ")}
        role="dialog"
        aria-modal="true"
        aria-labelledby="notification-drawer-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className={styles.drawerHeader}>
          <div>
            <span className={styles.drawerEyebrow}>
              <Bell size={12} /> Notification history
            </span>
            <h2 id="notification-drawer-title">Notifications</h2>
            <p>{unread} unread · {notifications.length} total records</p>
          </div>
          <button
            type="button"
            className={styles.iconButton}
            onClick={onClose}
            aria-label="Close notifications"
          >
            <X size={16} />
          </button>
        </header>

        <div className={styles.notificationFilters}>
          <div className={styles.segmented} role="group" aria-label="Read state filter">
            <button
              type="button"
              data-active={filter === "all"}
              onClick={() => setFilter("all")}
            >
              All
            </button>
            <button
              type="button"
              data-active={filter === "unread"}
              onClick={() => setFilter("unread")}
            >
              Unread {unread > 0 ? `(${unread})` : ""}
            </button>
          </div>
          <label className={styles.filterSelect}>
            <Filter size={12} />
            <select
              value={category}
              onChange={(event) =>
                setCategory(event.target.value as "all" | NotificationCategory)
              }
              aria-label="Notification category"
            >
              <option value="all">All categories</option>
              {(Object.keys(CATEGORY_LABELS) as NotificationCategory[]).map((item) => (
                <option key={item} value={item}>
                  {CATEGORY_LABELS[item]}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className={styles.textButton}
            onClick={onMarkAllRead}
            disabled={unread === 0}
          >
            <CheckCheck size={12} /> Mark all read
          </button>
        </div>

        <div className={styles.notificationList}>
          {visible.length === 0 ? (
            <EmptyState
              title="No notifications"
              description="No notification records match the selected read state and category."
            />
          ) : (
            visible.map((notification) => {
              const Icon = NotificationIcon({ category: notification.category });
              return (
                <button
                  type="button"
                  key={notification.id}
                  className={styles.notificationItem}
                  data-unread={!notification.read}
                  onClick={() => {
                    if (!notification.read) onMarkRead(notification.id);
                    if (notification.incidentId) {
                      onOpenIncident(notification.incidentId);
                      onClose();
                    }
                  }}
                >
                  <span className={styles.notificationIcon} data-tone={notification.severity}>
                    <Icon size={14} />
                  </span>
                  <span className={styles.notificationCopy}>
                    <span className={styles.notificationTop}>
                      <strong>{notification.title}</strong>
                      <small>{formatRelativeTime(notification.createdAt)}</small>
                    </span>
                    <span>{notification.description}</span>
                    <small>
                      {CATEGORY_LABELS[notification.category]} ·{" "}
                      {formatPhtDateTime(notification.createdAt)}
                    </small>
                  </span>
                  {!notification.read ? (
                    <span className={styles.unreadDot} aria-label="Unread" />
                  ) : null}
                </button>
              );
            })
          )}
        </div>

        <footer className={styles.drawerFootnote}>
          <Info size={12} />
          <span>
            Notifications are generated from simulated dashboard events and remain
            on this device.
          </span>
        </footer>
      </aside>
    </div>
  );
}
