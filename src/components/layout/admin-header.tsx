import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { type DashboardModule, MODULE_LABELS } from "@/config/admin-navigation";
import type { AdminProfile } from "@/features/profile/types";
import { NotificationTrigger } from "./notification-trigger";
import { UserDropdown } from "./user-dropdown";

import { formatPhtClock } from "@/utils/admin-format";
import { useNow } from "@/hooks/use-now";
import styles from "@/styles/admin.module.css";

export function AdminHeader({
  activeModule,
  collapsed,
  profile,
  unreadNotifications,
  onToggleSidebar,
  onNavigate,
  onOpenNotifications,
  onLogout,
}: {
  activeModule: DashboardModule;
  collapsed: boolean;
  profile: AdminProfile;
  unreadNotifications: number;
  onToggleSidebar: () => void;
  onNavigate: (module: DashboardModule) => void;
  onOpenNotifications: () => void;
  onLogout: () => void;
}) {
  const now = useNow(1000);
  const clock = formatPhtClock(now);

  return (
    <header className={styles.header}>
      <div className={styles.headerLeft}>
        <button
          type="button"
          className={styles.headerIconButton}
          onClick={onToggleSidebar}
          aria-label="Toggle navigation sidebar"
        >
          {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        </button>
        <h1 className={styles.headerTitle}>{MODULE_LABELS[activeModule]}</h1>
      </div>

      <div className={styles.headerActions}>
        <div className={styles.clock} aria-label="Philippine Standard Time">
          <strong>{clock.time}</strong>
          <span>{clock.date} · PHT</span>
        </div>

        <NotificationTrigger
          unreadNotifications={unreadNotifications}
          onOpenNotifications={onOpenNotifications}
        />
        <UserDropdown profile={profile} now={now} onNavigate={onNavigate} onLogout={onLogout} />
      </div>
    </header>
  );
}
