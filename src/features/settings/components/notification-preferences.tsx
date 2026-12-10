import { BellRing } from "lucide-react";
import { Toggle } from "@/components/forms/form-controls";
import { SectionCard } from "@/components/ui/admin-ui";
import styles from "@/styles/admin.module.css";

import type { DashboardSettings } from "../types";

export function NotificationPreferences({
  settings,
  notificationChannels,
  onUpdateSettings,
}: {
  settings: DashboardSettings;
  notificationChannels: number;
  onUpdateSettings: (change: Partial<DashboardSettings>) => void;
}) {
  return (
    <SectionCard
      title="Notification behavior"
      subtitle="Choose which simulated dashboard events create notification records."
      eyebrow="Notifications"
      action={
        <span className={styles.cardCounter}>
          <BellRing size={12} /> {notificationChannels} active
        </span>
      }
    >
      <div className={styles.toggleStack}>
        <Toggle
          checked={settings.notifyIncidents}
          onChange={(checked) => onUpdateSettings({ notifyIncidents: checked })}
          label="Incident notifications"
          description="Verification, confirmation, and resolution events."
        />
        <Toggle
          checked={settings.notifyDevices}
          onChange={(checked) => onUpdateSettings({ notifyDevices: checked })}
          label="Device and panel notifications"
          description="Disconnections, restorations, and device health changes."
        />
        <Toggle
          checked={settings.notifyPower}
          onChange={(checked) => onUpdateSettings({ notifyPower: checked })}
          label="Power notifications"
          description="UPS battery events and simulated main power interruptions."
        />
        <Toggle
          checked={settings.notifyDispatch}
          onChange={(checked) => onUpdateSettings({ notifyDispatch: checked })}
          label="Dispatch notifications"
          description="Responder assignment and backup request records."
        />
        <Toggle
          checked={settings.browserNotifications}
          onChange={(checked) =>
            onUpdateSettings({ browserNotifications: checked })
          }
          label="Browser notification preference"
          description="Stored locally. This demonstration does not send system notifications."
        />
      </div>
      <p className={styles.inlineNotice}>
        <BellRing size={12} />
        Turning a channel off only stops new simulated notification records. Existing
        notification history and audit activities remain unchanged.
      </p>
    </SectionCard>
  );
}
