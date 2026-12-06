"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type {
  ConnectionStatus,
  DashboardModule,
  DashboardToast,
} from "@/types/dashboard";
import type { MapRouteRequest } from "@/components/maps/monitoring-map";
import { useDashboard, type DeviceSimulationScenario } from "@/hooks/use-dashboard";
import { useSidebarCollapsed } from "@/hooks/use-sidebar-collapsed";
import { currentPhtParts } from "@/lib/dashboard-utils";
import {
  getActiveIncidents,
  getDeviceHealthSnapshot,
  getEstablishmentRuntime,
  getResponderOverview,
  getSummaryCards,
} from "@/services/dashboard.service";
import { getAnnualAnalytics } from "@/services/analytics.service";
import { getIncidentProgressAction } from "@/services/incident.service";
import { canAdvanceToStatus, canRequestBackup } from "@/lib/permissions";
import { DashboardSidebar } from "./dashboard-sidebar";
import { DashboardHeader } from "./dashboard-header";
import { OverviewView } from "./overview-view";
import { LiveMonitoringView } from "./live-monitoring-view";
import { DispatchView } from "./dispatch-view";
import { EstablishmentsView } from "./establishments-view";
import { ControlPanelsView } from "./control-panels-view";
import { RespondersView } from "./responders-view";
import { IncidentsView } from "./incidents-view";
import { AnalyticsView } from "./analytics-view";
import { AuditLogsView } from "./audit-logs-view";
import { SettingsView } from "./settings-view";
import { ProfileView } from "./profile-view";
import {
  IncidentDrawer,
  type IncidentActions,
} from "./incident-view";
import {
  ConfirmDialog,
  NotificationsDrawer,
  ResponderAssignmentDialog,
  ToastViewport,
} from "./dialogs";
import type { DashboardActions } from "./actions";
import styles from "./dashboard.module.css";

const CONNECTION_LABELS: Record<ConnectionStatus, string> = {
  online: "simulation online",
  connecting: "connecting",
  reconnecting: "reconnecting",
  disconnected: "disconnected",
  "not-connected": "not connected",
};

const DEVICE_SCENARIO_MESSAGES: Record<
  DeviceSimulationScenario,
  { message: string; tone: DashboardToast["tone"] }
> = {
  heartbeat: {
    message: "Heartbeat sweep completed. Connected simulation devices were refreshed.",
    tone: "success",
  },
  disconnect: {
    message: "A simulated control panel was disconnected. No physical hardware changed.",
    tone: "warning",
  },
  restore: {
    message: "An offline simulated control panel was restored.",
    tone: "success",
  },
  power: {
    message: "A simulated UPS power event was recorded for one control panel.",
    tone: "warning",
  },
};

export default function AdminDashboard() {
  const router = useRouter();
  const { state, actions } = useDashboard();
  const { collapsed, setCollapsed } = useSidebarCollapsed();
  const [activeModule, setActiveModule] = useState<DashboardModule>("dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);
  const [assignIncidentId, setAssignIncidentId] = useState<string | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [routeRequest, setRouteRequest] = useState<MapRouteRequest | null>(null);
  const [reportingYear, setReportingYear] = useState(
    () => currentPhtParts().year,
  );
  const [toasts, setToasts] = useState<DashboardToast[]>([]);
  const toastSequence = useRef(0);
  const routeSequence = useRef(0);
  const toastTimers = useRef(new Map<number, number>());
  const mainRef = useRef<HTMLElement>(null);

  const runtime = useMemo(
    () =>
      getEstablishmentRuntime(
        state.establishments,
        state.devices,
        state.incidents,
      ),
    [state.establishments, state.devices, state.incidents],
  );
  const activeIncidents = useMemo(() => getActiveIncidents(state), [state]);
  const summaryCards = useMemo(() => getSummaryCards(state), [state]);
  const snapshot = useMemo(() => getDeviceHealthSnapshot(state), [state]);
  const responderOverview = useMemo(() => getResponderOverview(state), [state]);
  const analytics = useMemo(
    () =>
      getAnnualAnalytics({
        incidents: state.incidents,
        connectivityHistory: state.connectivityHistory,
        year: reportingYear,
      }),
    [state.incidents, state.connectivityHistory, reportingYear],
  );
  const reportingYears = analytics.availableYears;

  const unreadNotifications = useMemo(
    () => state.notifications.filter((notification) => !notification.read).length,
    [state.notifications],
  );
  const selectedIncident = useMemo(
    () =>
      selectedIncidentId
        ? state.incidents.find((incident) => incident.id === selectedIncidentId) ?? null
        : null,
    [selectedIncidentId, state.incidents],
  );
  const assignIncident = useMemo(
    () =>
      assignIncidentId
        ? state.incidents.find((incident) => incident.id === assignIncidentId) ?? null
        : null,
    [assignIncidentId, state.incidents],
  );

  const dismissToast = useCallback((id: number) => {
    const timer = toastTimers.current.get(id);
    if (timer) window.clearTimeout(timer);
    toastTimers.current.delete(id);
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const pushToast = useCallback(
    (message: string, tone: DashboardToast["tone"] = "info") => {
      const id = ++toastSequence.current;
      setToasts((current) => [...current.slice(-3), { id, message, tone }]);
      const timer = window.setTimeout(() => {
        toastTimers.current.delete(id);
        setToasts((current) => current.filter((toast) => toast.id !== id));
      }, 5400);
      toastTimers.current.set(id, timer);
    },
    [],
  );

  useEffect(() => {
    const timers = toastTimers.current;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const navigate = useCallback((module: DashboardModule) => {
    setActiveModule(module);
    setMobileOpen(false);
    window.requestAnimationFrame(() => {
      mainRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    });
  }, []);

  const openIncident = useCallback((incidentId: string) => {
    setSelectedIncidentId(incidentId);
  }, []);

  const requestRoute = useCallback(
    (incidentId: string) => {
      routeSequence.current += 1;
      setRouteRequest({ incidentId, nonce: routeSequence.current });
      setSelectedIncidentId(null);
      setActiveModule("live-monitoring");
      setMobileOpen(false);
      pushToast("Opening the live map with a simulated road route.", "info");
    },
    [pushToast],
  );

  const dashboardActions = useMemo<DashboardActions>(() => {
    const incidentActions: IncidentActions = {
      onOpenIncident: (incidentId) => openIncident(incidentId),
      onAcknowledge: (incidentId) => {
        actions.acknowledgeIncident(incidentId);
        pushToast(
          "Incident alert acknowledged in the simulation. No physical alarm changed.",
          "warning",
        );
      },
      onVerify: (incidentId, outcome) => {
        actions.verifyIncident(incidentId, outcome);
        pushToast(
          outcome === "confirmed"
            ? "Incident confirmed. Assign responders when ready."
            : "Activation verified as a false alarm. No dispatch is required.",
          outcome === "confirmed" ? "warning" : "success",
        );
      },
      onAssign: (incidentId) => setAssignIncidentId(incidentId),
      onAdvance: (incidentId) => {
        const incident = state.incidents.find((item) => item.id === incidentId);
        const progress = incident ? getIncidentProgressAction(incident) : null;
        if (progress && !canAdvanceToStatus(state.profile.role, progress.status)) {
          pushToast(
            "Only the Fire Responder Team Leader duty role can update field status.",
            "warning",
          );
          return;
        }
        actions.advanceIncident(incidentId);
        pushToast("Simulated response stage advanced.", "info");
      },
      onResolve: (incidentId) => {
        actions.resolveIncident(incidentId);
        pushToast("Incident resolved. Assigned responders are available again.", "success");
      },
      onRequestBackup: (incidentId) => {
        if (!canRequestBackup(state.profile.role)) {
          pushToast(
            "Only the Fire Responder Team Leader duty role can request backup.",
            "warning",
          );
          return;
        }
        actions.requestBackup(incidentId);
        pushToast("Backup request recorded for the incident.", "warning");
      },
      onRoute: requestRoute,
    };

    return {
      ...incidentActions,
      onSimulateDevice: (scenario) => {
        actions.simulateDeviceEvent(scenario);
        const feedback = DEVICE_SCENARIO_MESSAGES[scenario];
        pushToast(feedback.message, feedback.tone);
      },
      onUpdateSettings: (settings) => {
        actions.updateSettings(settings);
        pushToast("Console preference updated on this device.", "success");
      },
      onUpdateProfile: (profile) => {
        actions.updateProfile(profile);
        pushToast("Administrator profile updated in this browser.", "success");
      },
      onResetSimulation: () => {
        actions.resetSimulation();
        setSelectedIncidentId(null);
        setAssignIncidentId(null);
        setReportingYear(currentPhtParts().year);
        pushToast("Simulation records rebuilt from the seeded demonstration data.", "success");
      },
      onSetConnectionStatus: (status) => {
        actions.setConnectionStatus(status);
        pushToast(
          `Simulated connection set to ${CONNECTION_LABELS[status]}.`,
          status === "online" ? "success" : "warning",
        );
      },
      onMarkNotificationRead: (id) => actions.markNotificationRead(id),
      onMarkAllNotificationsRead: () => {
        actions.markAllNotificationsRead();
        pushToast("All notification records marked as read.", "success");
      },
      onHeartbeatSweep: () => {
        actions.simulateDeviceEvent("heartbeat");
        pushToast("Connected simulation devices refreshed their heartbeat.", "success");
      },
      onToast: pushToast,
    };
  }, [actions, openIncident, pushToast, requestRoute, state.incidents, state.profile.role]);

  const counts = useMemo<Partial<Record<DashboardModule, number>>>(() => {
    const needsAssignment = activeIncidents.filter(
      (incident) => incident.status === "confirmed" || incident.status === "acknowledged",
    ).length;
    return {
      dashboard: activeIncidents.length,
      "live-monitoring": activeIncidents.length,
      dispatch: needsAssignment,
      "control-panels": snapshot.panelsOffline,
      responders: responderOverview.available,
      incidents: activeIncidents.length,
    };
  }, [activeIncidents, responderOverview.available, snapshot.panelsOffline]);

  function handleAssign(incidentId: string, responderIds: string[]) {
    actions.dispatchResponders(incidentId, responderIds);
    setAssignIncidentId(null);
    pushToast(
      `${responderIds.length} responder${responderIds.length === 1 ? "" : "s"} assigned in the simulation.`,
      "info",
    );
  }

  function signOut() {
    setLogoutOpen(false);
    setMobileOpen(false);
    router.push("/sign-in");
  }

  function renderModule() {
    switch (activeModule) {
      case "dashboard":
        return (
          <OverviewView
            state={state}
            runtime={runtime}
            cards={summaryCards}
            activeIncidents={activeIncidents}
            snapshot={snapshot}
            responderOverview={responderOverview}
            analytics={analytics}
            reportingYears={reportingYears}
            onYearChange={setReportingYear}
            actions={dashboardActions}
            onNavigate={navigate}
            routeRequest={routeRequest}
            onHeartbeatSweep={dashboardActions.onHeartbeatSweep}
          />
        );
      case "live-monitoring":
        return (
          <LiveMonitoringView
            state={state}
            runtime={runtime}
            activeIncidents={activeIncidents}
            actions={dashboardActions}
            routeRequest={routeRequest}
            onHeartbeatSweep={dashboardActions.onHeartbeatSweep}
            onNavigate={navigate}
          />
        );
      case "dispatch":
        return (
          <DispatchView
            state={state}
            activeIncidents={activeIncidents}
            actions={dashboardActions}
          />
        );
      case "establishments":
        return (
          <EstablishmentsView
            state={state}
            runtime={runtime}
            actions={dashboardActions}
            onNavigate={navigate}
          />
        );
      case "control-panels":
        return (
          <ControlPanelsView
            state={state}
            onNavigate={navigate}
            actions={dashboardActions}
          />
        );
      case "responders":
        return <RespondersView state={state} actions={dashboardActions} />;
      case "incidents":
        return (
          <IncidentsView
            state={state}
            actions={dashboardActions}
            onNavigate={navigate}
          />
        );
      case "reports":
        return (
          <AnalyticsView
            state={state}
            analytics={analytics}
            reportingYears={reportingYears}
            onYearChange={setReportingYear}
            onNavigate={navigate}
          />
        );
      case "audit-logs":
        return <AuditLogsView state={state} onOpenIncident={openIncident} />;
      case "settings":
        return (
          <SettingsView
            state={state}
            actions={dashboardActions}
            onLogout={() => setLogoutOpen(true)}
          />
        );
      case "profile":
        return (
          <ProfileView
            state={state}
            onUpdateProfile={dashboardActions.onUpdateProfile}
            onLogout={() => setLogoutOpen(true)}
          />
        );
      default:
        return null;
    }
  }

  return (
    <div
      className={styles.shell}
      data-compact={state.settings.compactTables ? "true" : "false"}
    >
      <DashboardSidebar
        activeModule={activeModule}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        counts={counts}
        profile={{ name: state.profile.name, role: state.profile.role }}
        onNavigate={navigate}
        onCloseMobile={() => setMobileOpen(false)}
        onLogout={() => setLogoutOpen(true)}
      />

      {mobileOpen ? (
        <button
          type="button"
          className={styles.scrim}
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
        />
      ) : null}

      <div className={styles.workspace}>
        <DashboardHeader
          activeModule={activeModule}
          collapsed={collapsed}
          state={state}
          unreadNotifications={unreadNotifications}
          onToggleSidebar={() => {
            if (window.matchMedia("(max-width: 1024px)").matches) {
              setMobileOpen((open) => !open);
              return;
            }
            setCollapsed(!collapsed);
            setMobileOpen(false);
          }}
          onNavigate={navigate}
          onOpenNotifications={() => setNotificationsOpen(true)}
          onLogout={() => setLogoutOpen(true)}
        />
        <main className={styles.content} ref={mainRef} id="dashboard-content">
          {renderModule()}
        </main>
      </div>

      <IncidentDrawer
        incident={selectedIncident}
        state={state}
        actions={dashboardActions}
        onClose={() => setSelectedIncidentId(null)}
      />

      {assignIncident ? (
        <ResponderAssignmentDialog
          incident={assignIncident}
          state={state}
          onAssign={handleAssign}
          onClose={() => setAssignIncidentId(null)}
        />
      ) : null}

      {notificationsOpen ? (
        <NotificationsDrawer
          notifications={state.notifications}
          onClose={() => setNotificationsOpen(false)}
          onMarkRead={dashboardActions.onMarkNotificationRead}
          onMarkAllRead={dashboardActions.onMarkAllNotificationsRead}
          onOpenIncident={openIncident}
        />
      ) : null}

      {logoutOpen ? (
        <ConfirmDialog
          title="Sign out of the Fire Guard console?"
          description="You will return to the sign-in screen. Simulation records and local preferences stay in this browser and no server session is ended."
          confirmLabel="Sign out"
          tone="critical"
          icon="logout"
          onConfirm={signOut}
          onClose={() => setLogoutOpen(false)}
        />
      ) : null}

      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
