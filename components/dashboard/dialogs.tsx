"use client";

import { useMemo, useState } from "react";
import {
  Bell,
  BellOff,
  CheckCheck,
  Filter,
  Flame,
  Info,
  LogOut,
  Radio,
  RefreshCcw,
  ShieldAlert,
  Siren,
  TriangleAlert,
  UserPlus,
  UsersRound,
  X,
} from "lucide-react";
import type { DashboardNotification, NotificationCategory } from "@/types/notification";
import type { DashboardState, DashboardToast } from "@/types/dashboard";
import type { Incident } from "@/types/incident";
import {
  RESPONDER_STATUS_LABELS,
  formatPhtDateTime,
  formatRelativeTime,
} from "@/lib/dashboard-utils";
import { EmptyState, StatusBadge } from "./dashboard-ui";
import styles from "./dashboard.module.css";

export function ResponderAssignmentDialog({
  incident,
  state,
  onAssign,
  onClose,
}: {
  incident: Incident;
  state: DashboardState;
  onAssign: (incidentId: string, responderIds: string[]) => void;
  onClose: () => void;
}) {
  const eligible = state.responders.filter(
    (responder) => responder.status === "available" || responder.status === "on-duty",
  );
  const [selected, setSelected] = useState<string[]>([]);

  function toggle(id: string) {
    setSelected((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
  }

  return (
    <div className={styles.modalOverlay} role="presentation" onMouseDown={onClose}>
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="assign-dialog-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className={styles.modalHeader}>
          <div>
            <span className={styles.modalEyebrow}>
              <UserPlus size={12} /> Dispatch assignment
            </span>
            <h2 id="assign-dialog-title">Assign responders</h2>
            <p>
              {incident.reference} · {incident.establishmentName} · {incident.barangay}
            </p>
          </div>
          <button
            type="button"
            className={styles.iconButton}
            onClick={onClose}
            aria-label="Close responder assignment"
          >
            <X size={16} />
          </button>
        </header>

        <div className={styles.modalBody}>
          <div className={styles.modalCallout}>
            <Siren size={14} />
            <span>
              Selecting responders creates a simulated dispatch assignment. No
              real unit is notified or deployed.
            </span>
          </div>

          <div className={styles.modalListHead}>
            <strong>Available responders</strong>
            <span>{eligible.length} ready for assignment</span>
          </div>

          {eligible.length === 0 ? (
            <EmptyState
              title="No responders available"
              description="All responders are currently dispatched, on scene, or off duty. Request backup or release an existing assignment."
            />
          ) : (
            <div className={styles.assignList}>
              {eligible.map((responder) => {
                const checked = selected.includes(responder.id);
                return (
                  <label
                    className={styles.assignRow}
                    key={responder.id}
                    data-selected={checked}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggle(responder.id)}
                    />
                    <span className={styles.responderAvatar}>
                      {responder.rank.slice(0, 2)}
                    </span>
                    <span className={styles.assignCopy}>
                      <strong>{responder.name}</strong>
                      <small>
                        {responder.rank} · {responder.role} · {responder.team}
                      </small>
                    </span>
                    <StatusBadge
                      tone={responder.status === "available" ? "success" : "info"}
                      dot={false}
                    >
                      {RESPONDER_STATUS_LABELS[responder.status]}
                    </StatusBadge>
                  </label>
                );
              })}
            </div>
          )}
        </div>

        <footer className={styles.modalFooter}>
          <span className={styles.modalSelection}>
            <UsersRound size={13} /> {selected.length} selected
          </span>
          <button type="button" className={styles.btnSecondary} onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className={styles.btnPrimary}
            disabled={selected.length === 0}
            onClick={() => onAssign(incident.id, selected)}
          >
            <UserPlus size={13} /> Confirm assignment
          </button>
        </footer>
      </div>
    </div>
  );
}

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

export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  tone = "warning",
  icon = "warning",
  onConfirm,
  onClose,
}: {
  title: string;
  description: string;
  confirmLabel: string;
  tone?: "warning" | "critical" | "info";
  icon?: "warning" | "logout" | "refresh" | "info";
  onConfirm: () => void;
  onClose: () => void;
}) {
  const Icon =
    icon === "logout" ? LogOut : icon === "refresh" ? RefreshCcw : icon === "info" ? Info : TriangleAlert;
  return (
    <div className={styles.modalOverlay} role="presentation" onMouseDown={onClose}>
      <div
        className={[styles.modal, styles.confirmModal].join(" ")}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <span className={styles.confirmIcon} data-tone={tone}>
          <Icon size={19} />
        </span>
        <h2 id="confirm-dialog-title">{title}</h2>
        <p>{description}</p>
        <div className={styles.confirmActions}>
          <button type="button" className={styles.btnSecondary} onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className={tone === "critical" ? styles.btnDanger : styles.btnPrimary}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ToastViewport({
  toasts,
  onDismiss,
}: {
  toasts: DashboardToast[];
  onDismiss: (id: number) => void;
}) {
  if (toasts.length === 0) return null;
  return (
    <div className={styles.toastViewport} aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => (
        <div className={styles.toast} data-tone={toast.tone} key={toast.id}>
          <span className={styles.toastIcon}>
            {toast.tone === "critical" ? (
              <Siren size={14} />
            ) : toast.tone === "warning" ? (
              <TriangleAlert size={14} />
            ) : toast.tone === "success" ? (
              <CheckCheck size={14} />
            ) : (
              <Info size={14} />
            )}
          </span>
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            aria-label="Dismiss notification"
          >
            <X size={12} />
          </button>
        </div>
      ))}
    </div>
  );
}

export function SignedOutNotice({ onReturn }: { onReturn: () => void }) {
  return (
    <div className={styles.signedOutScreen}>
      <span className={styles.signedOutIcon}>
        <BellOff size={24} />
      </span>
      <h1>Simulation closed</h1>
      <p>
        You have left the administrator console. The Fire Guard demonstration does
        not use real authentication or persist alert data to a server.
      </p>
      <button type="button" className={styles.btnPrimary} onClick={onReturn}>
        Return to dashboard
      </button>
    </div>
  );
}
