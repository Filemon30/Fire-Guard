"use client";

import { createContext, useContext } from "react";
import type { DashboardActions } from "./admin-actions";
import type { DashboardState } from "@/store/types";
import type { DashboardModule } from "@/config/admin-navigation";
import type { DeviceHealthSnapshot } from "@/features/control-panels/types";
import type { EstablishmentRuntime } from "@/features/establishments/types";
import type { ResponderOverview } from "@/features/fire-responders/types";
import type { Incident } from "@/features/incidents-reports/types";
import type { RegistryMutation } from "@/features/establishments/services/registration";

interface AdminContextValue {
  state: DashboardState;
  runtime: EstablishmentRuntime[];
  activeIncidents: Incident[];
  snapshot: DeviceHealthSnapshot;
  responderOverview: ResponderOverview;
  actions: DashboardActions;
  commitRegistry: (change: RegistryMutation) => Promise<void>;
  navigate: (module: DashboardModule) => void;
  openLogout: () => void;
  reportingYear: number;
  setReportingYear: (year: number) => void;
}

export const AdminContext = createContext<AdminContextValue | null>(null);

export function useAdminConsole() {
  const context = useContext(AdminContext);
  if (!context) throw new Error("Admin module requires the administrator layout.");
  return context;
}
