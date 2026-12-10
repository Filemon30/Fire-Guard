import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { type DashboardModule, getAdminModule, MODULE_PATHS } from "@/config/admin-navigation";
import { useSimulation } from "@/store/use-simulation";
import { useSidebarCollapsed } from "./use-sidebar-collapsed";
import { currentPhtParts } from "@/utils/admin-format";
import {
  getActiveIncidents,
  getIncidentById,
} from "@/features/incidents-reports/services/incidents";
import { getDeviceHealthSnapshot } from "@/features/control-panels/services/devices";
import { getEstablishmentRuntime } from "@/features/establishments/services/establishments";
import { getResponderOverview } from "@/features/fire-responders/services/responders";

import { AdminSidebar } from "./admin-sidebar";
import { AdminHeader } from "./admin-header";
import { IncidentDrawer } from "@/features/incidents-reports/components/incident-drawer";
import { ConfirmDialog } from "@/components/modals/confirm-dialog";
import { NotificationsDrawer } from "@/features/notifications/components/notifications-drawer";
import {
  ResponderAssignmentDialog,
} from "@/features/dispatch-management/components/responder-assignment-dialog";
import { ToastViewport } from "@/components/shared/toast-viewport";

import { useAdminActions } from "@/providers/admin-actions";
import { useToastQueue } from "@/hooks/use-toast-queue";
import styles from "@/styles/admin.module.css";

import { AdminContext } from "@/providers/admin-context";

export default function AdminLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { state, actions, commitRegistry } = useSimulation();
  const { collapsed, setCollapsed } = useSidebarCollapsed();
  const pathname = usePathname();
  const activeModule = getAdminModule(pathname);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);
  const [assignIncidentId, setAssignIncidentId] = useState<string | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [reportingYear, setReportingYear] = useState(
    () => currentPhtParts().year,
  );
  const { toasts, dismissToast, pushToast } = useToastQueue();
  const mainRef = useRef<HTMLElement>(null);

  const runtime = useMemo(
    () =>
      getEstablishmentRuntime(
        state.establishments,
        state.devices,
        state.incidents,
        state.installationRecords ?? [],
      ),
    [state.establishments, state.devices, state.incidents, state.installationRecords],
  );
  const activeIncidents = useMemo(
    () => getActiveIncidents({ incidents: state.incidents }),
    [state.incidents],
  );
  const snapshot = useMemo(
    () => getDeviceHealthSnapshot({ devices: state.devices, establishments: state.establishments }),
    [state.devices, state.establishments],
  );
  const responderOverview = useMemo(
    () => getResponderOverview({ responders: state.responders, notifications: state.notifications }),
    [state.responders, state.notifications],
  );

  const unreadNotifications = useMemo(
    () => state.notifications.filter((notification) => !notification.read).length,
    [state.notifications],
  );
  const selectedIncident = getIncidentById(state.incidents, selectedIncidentId);
  const assignIncident = getIncidentById(state.incidents, assignIncidentId);

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, [pathname]);

  const navigate = useCallback((module: DashboardModule) => {
    setMobileOpen(false);
    if (MODULE_PATHS[module] === pathname) {
      mainRef.current?.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    router.push(MODULE_PATHS[module], { scroll: false });
  }, [pathname, router]);

  const openLogout = useCallback(() => setLogoutOpen(true), []);

  const openIncident = useCallback((incidentId: string) => {
    setSelectedIncidentId(incidentId);
  }, []);

  const resetWorkspace = useCallback(() => {
    setSelectedIncidentId(null);
    setAssignIncidentId(null);
    setReportingYear(currentPhtParts().year);
  }, []);

  const dashboardActions = useAdminActions({
    actions,
    incidents: state.incidents,
    role: state.profile.role,
    openIncident,
    openAssignment: setAssignIncidentId,
    resetWorkspace,
    pushToast,
  });

  const counts = useMemo<Partial<Record<DashboardModule, number>>>(() => {
    const needsAssignment = activeIncidents.filter(
      (incident) => incident.status === "confirmed" || incident.status === "acknowledged",
    ).length;
    return {
      dashboard: activeIncidents.length,
      "live-monitoring": activeIncidents.length,
      dispatch: needsAssignment,
      "control-panels": snapshot.panelsOffline,
      incidents: activeIncidents.length,
    };
  }, [activeIncidents, snapshot.panelsOffline]);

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

  const context = useMemo(() => ({
    state,
    runtime,
    activeIncidents,
    snapshot,
    responderOverview,
    actions: dashboardActions,
    commitRegistry,
    navigate,
    openLogout,
    reportingYear,
    setReportingYear,
  }), [
    state, runtime, activeIncidents, snapshot, responderOverview, dashboardActions,
    commitRegistry, navigate, openLogout, reportingYear,
  ]);

  return (
    <div
      className={styles.shell}
      data-compact={state.settings.compactTables ? "true" : "false"}
    >
      <AdminSidebar
        activeModule={activeModule}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        counts={counts}
        profile={state.profile}
        onNavigate={navigate}
        onCloseMobile={() => setMobileOpen(false)}
        onLogout={openLogout}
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
        <AdminHeader
          activeModule={activeModule}
          collapsed={collapsed}
          profile={state.profile}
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
          onOpenNotifications={() => setNotificationsOpen(activeModule !== "notifications")}
          onLogout={openLogout}
        />
        <main className={styles.content} ref={mainRef} id="dashboard-content">
          {/* Module controls reset on navigation; the simulation and shell stay mounted. */}
          <AdminContext.Provider key={pathname} value={context}>
            {children}
          </AdminContext.Provider>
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

      {notificationsOpen && activeModule !== "notifications" ? (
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
