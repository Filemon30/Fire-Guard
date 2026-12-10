import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { RegistryMutation } from "@/features/establishments/services/registration";
import type { DashboardAction } from "./simulation-action";
import type { ConnectionStatus, DashboardState } from "./types";
import type { DashboardSettings } from "@/features/settings/types";
import type { AdminProfile } from "@/features/profile/types";
import type { DeviceSimulationScenario } from "@/features/control-panels/types";
import { dashboardReducer } from "./simulation-reducer";
import { loadSimulationState, readSimulationSnapshot, withSimulationWrite, writeSimulationSnapshot } from "./simulation-storage";

export function useSimulation() {
  const [initial] = useState(() => {
    const raw = readSimulationSnapshot();
    return { raw, state: loadSimulationState(raw) };
  });
  const [state, setState] = useState(initial.state);
  const current = useRef(initial.state);
  const persisted = useRef<{ raw: string | null; state: DashboardState | null }>({ raw: initial.raw, state: null });

  const dispatch = useCallback((action: DashboardAction) => {
    const next = dashboardReducer(current.current, action);
    current.current = next;
    setState(next);
  }, []);

  const commitRegistry = useCallback((change: RegistryMutation) => withSimulationWrite(() => {
    const next = change(current.current);
    let raw: string;
    try {
      raw = writeSimulationSnapshot(next, persisted.current.raw);
    } catch (error) {
      const latestRaw = readSimulationSnapshot();
      if (latestRaw !== persisted.current.raw) {
        const latest = loadSimulationState(latestRaw);
        persisted.current = { raw: latestRaw, state: latest };
        current.current = latest;
        setState(latest);
        throw new Error("The registry changed in another tab. Latest records loaded. Review your draft and save again.");
      }
      throw new Error("Browser storage could not save this registration. Free space or remove a floor plan and try again.", { cause: error });
    }
    persisted.current = { raw, state: next };
    current.current = next;
    setState(next);
  }), []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void withSimulationWrite(() => {
        if (state !== current.current || state === persisted.current.state) return;
        persisted.current = { raw: writeSimulationSnapshot(state, persisted.current.raw), state };
      }).catch(() => {
        // Non-registry simulation actions can continue in memory.
      });
    }, 240);
    return () => window.clearTimeout(timer);
  }, [state]);

  const actions = useMemo(
    () => ({
      acknowledgeIncident: (id: string) =>
        dispatch({ type: "ACKNOWLEDGE_INCIDENT", id, at: new Date().toISOString() }),
      verifyIncident: (id: string, outcome: "confirmed" | "false-alarm") =>
        dispatch({
          type: "VERIFY_INCIDENT",
          id,
          outcome,
          at: new Date().toISOString(),
        }),
      dispatchResponders: (incidentId: string, responderIds: string[]) =>
        dispatch({
          type: "DISPATCH_RESPONDERS",
          incidentId,
          responderIds,
          at: new Date().toISOString(),
        }),
      advanceIncident: (id: string) =>
        dispatch({ type: "ADVANCE_INCIDENT", id, at: new Date().toISOString() }),
      resolveIncident: (id: string) =>
        dispatch({ type: "RESOLVE_INCIDENT", id, at: new Date().toISOString() }),
      requestBackup: (id: string) =>
        dispatch({ type: "REQUEST_BACKUP", id, at: new Date().toISOString() }),
      markNotificationRead: (id: string) =>
        dispatch({ type: "MARK_NOTIFICATION_READ", id }),
      markAllNotificationsRead: () => dispatch({ type: "MARK_ALL_NOTIFICATIONS_READ" }),
      updateSettings: (settings: Partial<DashboardSettings>) =>
        dispatch({ type: "UPDATE_SETTINGS", settings }),
      updateProfile: (profile: Partial<AdminProfile>) =>
        dispatch({ type: "UPDATE_PROFILE", profile }),
      simulateDeviceEvent: (scenario: DeviceSimulationScenario) =>
        dispatch({
          type: "SIMULATE_DEVICE_EVENT",
          scenario,
          at: new Date().toISOString(),
        }),
      setConnectionStatus: (status: ConnectionStatus) =>
        dispatch({ type: "SET_CONNECTION_STATUS", status }),
      resetSimulation: () => dispatch({ type: "RESET_SIMULATION" }),
    }),
    [dispatch],
  );

  return { state, actions, commitRegistry };
}
