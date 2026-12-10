import { Bell } from "lucide-react";
import styles from "@/styles/admin.module.css";

export function NotificationTrigger({
  unreadNotifications,
  onOpenNotifications,
}: {
  unreadNotifications: number;
  onOpenNotifications: () => void;
}) {
  return (
    <button
      type="button"
      className={styles.headerIconButton}
      onClick={onOpenNotifications}
      aria-label={`Notifications, ${unreadNotifications} unread`}
    >
      <Bell size={17} />
      {unreadNotifications > 0 ? (
        <span className={styles.headerBadge}>
          {unreadNotifications > 9 ? "9+" : unreadNotifications}
        </span>
      ) : null}
    </button>
  );
}
