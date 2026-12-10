import { useRef, useState } from "react";
import { ShieldCheck, Wrench } from "lucide-react";
import { useAdminConsole } from "@/providers/admin-context";
import { ConfirmDialog } from "@/components/modals/confirm-dialog";
import { canManageEstablishments } from "../services/registration-inventory";
import { updateRegistryMonitoring } from "../services/registration";
import type { Establishment } from "../types";
import styles from "@/styles/admin.module.css";

export function RegistryMonitoringControls({ establishment, iconOnlyClassName, allowMaintenanceStart = true }: {
  establishment: Establishment;
  iconOnlyClassName?: string;
  allowMaintenanceStart?: boolean;
}) {
  const { state, actions, commitRegistry } = useAdminConsole();
  const [pending, setPending] = useState<"commission" | "start-maintenance" | "end-maintenance" | null>(null);
  const saving = useRef(false);
  const record = establishment.registration;
  if (!record || !canManageEstablishments(state.profile)) return null;
  const devices = state.devices.filter((device) => device.establishmentId === establishment.id);
  if (!devices.length) return null;
  const allowCommission = !record.legacyHardware && !record.commissionedAt && devices.some((device) => device.channel && device.roomId);
  const title = pending === "commission" ? "Record simulation commissioning?" :
    pending === "start-maintenance" ? "Place monitoring under maintenance?" : "End monitoring maintenance?";
  const maintenanceLabel = record.maintenance ? "End maintenance" : "Mark maintenance";
  const buttonClass = iconOnlyClassName ? `${styles.btnSecondary} ${iconOnlyClassName}` : styles.btnSecondary;
  async function apply() {
    if (!pending || saving.current) return;
    saving.current = true;
    try {
      await commitRegistry((latest) => updateRegistryMonitoring(latest, establishment.id, pending, new Date().toISOString()));
      actions.onToast(pending === "commission" ? "Simulation commissioning recorded." : "Monitoring maintenance status updated.", "success");
    } catch (error) {
      actions.onToast(error instanceof Error ? error.message : "Monitoring status could not be saved.", "warning");
    } finally {
      saving.current = false;
      setPending(null);
    }
  }

  return (
    <>
      {allowCommission && <button type="button" className={buttonClass} title={iconOnlyClassName ? "Commission simulation" : undefined}
        aria-label="Commission simulation" onClick={() => setPending("commission")}>
        <ShieldCheck size={iconOnlyClassName ? 16 : 13} aria-hidden="true" /> {!iconOnlyClassName && "Commission simulation"}
      </button>}
      {(record.maintenance || allowMaintenanceStart) && <button type="button" className={buttonClass} title={iconOnlyClassName ? maintenanceLabel : undefined}
        aria-label={maintenanceLabel} onClick={() => setPending(record.maintenance ? "end-maintenance" : "start-maintenance")}>
        <Wrench size={iconOnlyClassName ? 16 : 13} aria-hidden="true" /> {!iconOnlyClassName && maintenanceLabel}
      </button>}
      {pending && <ConfirmDialog title={title}
        description={pending === "commission" ? "This records commissioning in the local simulation. Active monitoring still depends on device connectivity." :
          "Update the establishment’s monitoring maintenance status in the local registry."}
        confirmLabel={pending === "commission" ? "Record commissioning" : "Update maintenance"}
        onClose={() => { if (!saving.current) setPending(null); }} onConfirm={() => void apply()} />}
    </>
  );
}
