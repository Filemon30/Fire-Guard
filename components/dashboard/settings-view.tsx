"use client";

import { useState } from "react";
import {
  BellRing,
  Building2,
  Database,
  LogOut,
  MapPinned,
  MonitorCog,
  Power,
  RefreshCcw,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  TriangleAlert,
  Wifi,
  WifiOff,
  Zap,
} from "lucide-react";
import type { ConnectionStatus, DashboardState } from "@/types/dashboard";
import type { Tone } from "./tone";
import { formatRelativeTime } from "@/lib/dashboard-utils";
import { ConfirmDialog } from "./dialogs";
import type { DashboardActions } from "./actions";
import {
  PageHeading,
  SectionCard,
  StatusBadge,
  Toggle,
} from "./dashboard-ui";
import styles from "./dashboard.module.css";

const CONNECTION_LABELS: Record<ConnectionStatus, string> = {
  online: "Simulation online",
  connecting: "Connecting",
  reconnecting: "Reconnecting",
  disconnected: "Disconnected",
  "not-connected": "Not connected",
};

const CONNECTION_TONES: Record<ConnectionStatus, Tone> = {
  online: "success",
  connecting: "warning",
  reconnecting: "warning",
  disconnected: "critical",
  "not-connected": "offline",
};

export function SettingsView({
  state,
  actions,
  onLogout,
}: {
  state: DashboardState;
  actions: DashboardActions;
  onLogout: () => void;
}) {
  const [resetOpen, setResetOpen] = useState(false);
  const settings = state.settings;
  const notificationChannels = [
    settings.notifyIncidents,
    settings.notifyDevices,
    settings.notifyPower,
    settings.notifyDispatch,
  ].filter(Boolean).length;
  const canDisconnect = state.devices.some(
    (device) => device.kind === "control-panel" && device.status !== "offline",
  );
  const canRestore = state.devices.some(
    (device) => device.kind === "control-panel" && device.status === "offline",
  );

  return (
    <div className={styles.viewStack}>
      <PageHeading
        eyebrow="Console settings"
        title="Monitoring preferences and simulation"
        description="Configure notification behavior, table density, map defaults, refresh cadence, and local simulation controls. Every preference is saved on this device."
        actions={
          <StatusBadge tone="warning" dot pulse>
            Simulated environment
          </StatusBadge>
        }
      />

      <div className={styles.statStrip}>
        <div>
          <span>Notification channels</span>
          <strong>{notificationChannels}/4</strong>
          <small>{settings.browserNotifications ? "Browser preference on" : "Browser preference off"}</small>
        </div>
        <div>
          <span>Map clustering</span>
          <strong>{settings.showMapClusters ? "Enabled" : "Disabled"}</strong>
          <small>Applies to establishment and endpoint markers</small>
        </div>
        <div>
          <span>Refresh cadence</span>
          <strong>{settings.autoRefreshSeconds}s</strong>
          <small>Map heartbeat display interval</small>
        </div>
        <div>
          <span>Connection</span>
          <strong>{CONNECTION_LABELS[state.connectionStatus]}</strong>
          <small>Frontend simulation only</small>
        </div>
      </div>

      <div className={styles.twoColumn}>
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
              onChange={(checked) => actions.onUpdateSettings({ notifyIncidents: checked })}
              label="Incident notifications"
              description="Verification, confirmation, and resolution events."
            />
            <Toggle
              checked={settings.notifyDevices}
              onChange={(checked) => actions.onUpdateSettings({ notifyDevices: checked })}
              label="Device and panel notifications"
              description="Disconnections, restorations, and device health changes."
            />
            <Toggle
              checked={settings.notifyPower}
              onChange={(checked) => actions.onUpdateSettings({ notifyPower: checked })}
              label="Power notifications"
              description="UPS battery events and simulated main power interruptions."
            />
            <Toggle
              checked={settings.notifyDispatch}
              onChange={(checked) => actions.onUpdateSettings({ notifyDispatch: checked })}
              label="Dispatch notifications"
              description="Responder assignment and backup request records."
            />
            <Toggle
              checked={settings.browserNotifications}
              onChange={(checked) =>
                actions.onUpdateSettings({ browserNotifications: checked })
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

        <SectionCard
          title="Display and monitoring"
          subtitle="Presentation defaults for the monitoring console."
          eyebrow="Interface"
          action={
            <span className={styles.cardCounter}>
              <MonitorCog size={12} /> Local preference
            </span>
          }
        >
          <div className={styles.toggleStack}>
            <Toggle
              checked={settings.compactTables}
              onChange={(checked) => actions.onUpdateSettings({ compactTables: checked })}
              label="Compact data tables"
              description="Reduce row height in registries and incident history."
            />
            <Toggle
              checked={settings.showMapClusters}
              onChange={(checked) => actions.onUpdateSettings({ showMapClusters: checked })}
              label="Map marker clustering"
              description="Group nearby establishments and endpoints at lower zoom levels."
            />
          </div>
          <div className={styles.settingSelects}>
            <label className={styles.selectControl}>
              <span>
                <RefreshCcw size={11} /> Map heartbeat refresh
              </span>
              <select
                value={settings.autoRefreshSeconds}
                onChange={(event) =>
                  actions.onUpdateSettings({
                    autoRefreshSeconds: Number(event.target.value),
                  })
                }
              >
                <option value={15}>Every 15 seconds</option>
                <option value={30}>Every 30 seconds</option>
                <option value={60}>Every 60 seconds</option>
                <option value={120}>Every 2 minutes</option>
              </select>
            </label>
            <label className={styles.selectControl}>
              <span>
                <Zap size={11} /> Response time target
              </span>
              <select
                value={settings.responseTimeTargetMinutes}
                onChange={(event) =>
                  actions.onUpdateSettings({
                    responseTimeTargetMinutes: Number(event.target.value),
                  })
                }
              >
                <option value={8}>8 minutes</option>
                <option value={10}>10 minutes</option>
                <option value={12}>12 minutes</option>
                <option value={15}>15 minutes</option>
                <option value={20}>20 minutes</option>
              </select>
            </label>
          </div>
          <p className={styles.inlineNotice}>
            <MapPinned size={12} />
            The response target appears as a reference line in response-time analytics.
            Changing it does not alter recorded response durations.
          </p>
        </SectionCard>
      </div>

      <SectionCard
        title="Simulated device events"
        subtitle="These controls update local mock telemetry only. No command is sent to physical hardware."
        eyebrow="Simulation controls"
        className={styles.simulationCard}
      >
        <div className={styles.simulationActions}>
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={() => actions.onSimulateDevice("heartbeat")}
          >
            <RefreshCcw size={13} /> Heartbeat sweep
          </button>
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={() => actions.onSimulateDevice("disconnect")}
            disabled={!canDisconnect}
          >
            <WifiOff size={13} /> Disconnect a panel
          </button>
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={() => actions.onSimulateDevice("restore")}
            disabled={!canRestore}
          >
            <Wifi size={13} /> Restore offline panel
          </button>
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={() => actions.onSimulateDevice("power")}
          >
            <Power size={13} /> Simulate power event
          </button>
          <span className={styles.simulationTag}>
            <ShieldCheck size={12} /> Frontend simulation only
          </span>
        </div>
        <div className={styles.simulationNoteGrid}>
          <div>
            <strong>Heartbeat sweep</strong>
            <span>Updates the last-seen time for connected mock devices.</span>
          </div>
          <div>
            <strong>Disconnect / restore</strong>
            <span>Changes one non-incident control panel between offline and online.</span>
          </div>
          <div>
            <strong>Power event</strong>
            <span>Moves one simulated panel to UPS battery power.</span>
          </div>
        </div>
      </SectionCard>

      <div className={styles.overviewSplit}>
        <SectionCard
          title="Connection simulation"
          subtitle="Change the status displayed in the dashboard header."
          eyebrow="Network state"
          action={
            <StatusBadge tone={CONNECTION_TONES[state.connectionStatus]} dot pulse={state.connectionStatus === "online"}>
              {CONNECTION_LABELS[state.connectionStatus]}
            </StatusBadge>
          }
        >
          <div className={styles.connectionOptions}>
            {(Object.keys(CONNECTION_LABELS) as ConnectionStatus[]).map((status) => (
              <button
                type="button"
                key={status}
                className={styles.connectionOption}
                data-active={state.connectionStatus === status}
                onClick={() => actions.onSetConnectionStatus(status)}
              >
                <span
                  className={styles.connectionDot}
                  data-tone={CONNECTION_TONES[status]}
                />
                <span>{CONNECTION_LABELS[status]}</span>
                {state.connectionStatus === status ? (
                  <small>Current</small>
                ) : null}
              </button>
            ))}
          </div>
          <p className={styles.inlineNotice}>
            <ShieldAlert size={12} />
            Connection state is cosmetic. It does not start a network request, connect
            to real devices, or change emergency records.
          </p>
        </SectionCard>

        <SectionCard
          title="Simulation maintenance"
          subtitle="Restore seeded demonstration data or end this console session."
          eyebrow="Local data"
        >
          <div className={styles.maintenanceBlock}>
            <div>
              <span className={styles.maintenanceIcon} data-tone="warning">
                <Database size={15} />
              </span>
              <div>
                <strong>Reset simulation records</strong>
                <p>
                  Rebuilds incidents, devices, responders, notifications, and activities
                  from the seeded mock timeline. Profile and settings are preserved.
                </p>
                <small>Last initialized {formatRelativeTime(state.initializedAt)}</small>
              </div>
            </div>
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={() => setResetOpen(true)}
            >
              <RefreshCcw size={13} /> Reset simulation
            </button>
          </div>
          <div className={styles.maintenanceBlock}>
            <div>
              <span className={styles.maintenanceIcon} data-tone="offline">
                <LogOut size={15} />
              </span>
              <div>
                <strong>Sign out of the console</strong>
                <p>
                  Return to the Fire Guard sign-in screen. Local demonstration state
                  remains stored in this browser.
                </p>
                <small>No real authentication session exists.</small>
              </div>
            </div>
            <button type="button" className={styles.btnDanger} onClick={onLogout}>
              <LogOut size={13} /> Sign out
            </button>
          </div>
        </SectionCard>
      </div>

      <div className={styles.overviewSplit}>
        <SectionCard
          title="Data and privacy"
          subtitle="What the console stores and where."
          eyebrow="Local-only data"
        >
          <div className={styles.guidanceBlock}>
            <p>
              Dashboard state, sidebar preference, and these settings are stored in
              browser local storage on this device. No database credentials, API keys, or
              private infrastructure secrets are used by the interface.
            </p>
            <p>
              Records expire after 30 days of stored state age, preserving only profile
              and settings. This demonstration does not transmit monitoring data to a
              server.
            </p>
          </div>
        </SectionCard>

        <SectionCard
          title="Hardware boundaries"
          subtitle="Controls intentionally unavailable in this console."
          eyebrow="Safety"
        >
          <div className={styles.boundaryList}>
            <span>
              <TriangleAlert size={12} /> No alarm trigger, silence, or reset controls
            </span>
            <span>
              <TriangleAlert size={12} /> No physical sprinkler activation controls
            </span>
            <span>
              <TriangleAlert size={12} /> No real responder or agency dispatch
            </span>
            <span>
              <ShieldCheck size={12} /> Use emergency services for an actual fire
            </span>
          </div>
        </SectionCard>
      </div>

      <div className={styles.infoStrip}>
        <SlidersHorizontal size={14} />
        <span>
          All preferences apply immediately and persist in this browser. Simulation
          records remain structured mock data separated from the interface.
        </span>
        <span className={styles.infoStripMeta}>
          <Building2 size={12} /> Valencia City console
        </span>
      </div>

      {resetOpen ? (
        <ConfirmDialog
          title="Reset all simulation records?"
          description="This replaces incidents, responders, devices, notifications, and activities with the seeded demonstration timeline. Your profile, console settings, and sidebar preference are preserved."
          confirmLabel="Reset simulation"
          tone="critical"
          icon="refresh"
          onConfirm={() => {
            actions.onResetSimulation();
            setResetOpen(false);
          }}
          onClose={() => setResetOpen(false)}
        />
      ) : null}
    </div>
  );
}
