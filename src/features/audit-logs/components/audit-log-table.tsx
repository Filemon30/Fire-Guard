import { ArrowUpRight } from "lucide-react";
import type { ActivityEvent } from "../types";
import { formatPhtDateTime, formatRelativeTime } from "@/utils/admin-format";
import { StatusBadge } from "@/components/ui/admin-ui";
import styles from "@/styles/admin.module.css";

import {
  GROUP_ICONS,
  GROUP_LABELS,
  KIND_GROUPS,
  toneForActivity,
} from "../utils/activity-display";


export function AuditLogTable({ records, onOpenIncident }: {
  records: ActivityEvent[];
  onOpenIncident: (id: string) => void;
}) {
  return (
    <div className={styles.tableWrap}>
      <table className={styles.dataTable}>
        <thead>
          <tr>
            <th>Recorded</th>
            <th>Event</th>
            <th>Group</th>
            <th>Establishment</th>
            <th>Incident</th>
            <th>Level</th>
            <th aria-label="Open record" />
          </tr>
        </thead>
        <tbody>
          {records.map((activity) => {
            const Icon = GROUP_ICONS[KIND_GROUPS[activity.kind]];
            return (
              <tr key={activity.id}>
                <td>
                  <span className={styles.cellStack}>
                    <strong>{formatPhtDateTime(activity.createdAt)}</strong>
                    <small>{formatRelativeTime(activity.createdAt)}</small>
                  </span>
                </td>
                <td>
                  <span className={styles.auditEvent}>
                    <span
                      className={styles.auditEventIcon}
                      data-tone={activity.tone}
                    >
                      <Icon size={12} />
                    </span>
                    <span>
                      <strong>{activity.title}</strong>
                      <small>{activity.description}</small>
                    </span>
                  </span>
                </td>
                <td>
                  <span className={styles.tagMuted}>
                    {GROUP_LABELS[KIND_GROUPS[activity.kind]]}
                  </span>
                </td>
                <td>{activity.establishmentName ?? "System-wide"}</td>
                <td>
                  {activity.incidentId ? (
                    <button
                      type="button"
                      className={styles.tableLink}
                      onClick={() => onOpenIncident(activity.incidentId as string)}
                    >
                      <strong>Open incident</strong>
                      <span>View record</span>
                    </button>
                  ) : (
                    <span className={styles.mutedCell}>No linked incident</span>
                  )}
                </td>
                <td>
                  <StatusBadge tone={toneForActivity(activity.tone)} dot={false}>
                    {activity.tone}
                  </StatusBadge>
                </td>
                <td>
                  {activity.incidentId ? (
                    <button
                      type="button"
                      className={styles.btnIcon}
                      onClick={() => onOpenIncident(activity.incidentId as string)}
                      aria-label={`Open incident linked to ${activity.title}`}
                    >
                      <ArrowUpRight size={12} />
                    </button>
                  ) : null}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
