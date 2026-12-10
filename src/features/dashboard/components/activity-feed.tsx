import { Activity, ArrowUpRight, CheckCircle2, Flame, ShieldAlert, Siren } from "lucide-react";
import type { DashboardState } from "@/store/types";
import type { DashboardModule } from "@/config/admin-navigation";
import { formatRelativeTime } from "@/utils/admin-format";
import styles from "@/styles/admin.module.css";

export function ActivityFeed({
  state,
  onNavigate,
}: {
  state: DashboardState;
  onNavigate: (module: DashboardModule) => void;
}) {
  const items = state.activities.slice(0, 8);
  return (
    <div className={styles.activityFeed}>
      {items.map((activity) => (
        <div className={styles.activityItem} data-tone={activity.tone} key={activity.id}>
          <span className={styles.activityIcon}>
            {activity.tone === "critical" ? (
              <Flame size={13} />
            ) : activity.tone === "warning" ? (
              <ShieldAlert size={13} />
            ) : activity.tone === "success" ? (
              <CheckCircle2 size={13} />
            ) : activity.tone === "info" ? (
              <Siren size={13} />
            ) : (
              <Activity size={13} />
            )}
          </span>
          <div>
            <strong>{activity.title}</strong>
            <p>{activity.description}</p>
            <span>
              {activity.establishmentName ? `${activity.establishmentName} · ` : ""}
              {formatRelativeTime(activity.createdAt)}
            </span>
          </div>
        </div>
      ))}
      <div className={styles.cardFooterRow}>
        <button
          type="button"
          className={styles.textButton}
          onClick={() => onNavigate("audit-logs")}
        >
          Open audit logs <ArrowUpRight size={12} />
        </button>
      </div>
    </div>
  );
}
