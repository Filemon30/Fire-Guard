import { ArrowRight, CircleCheck } from "lucide-react";
import type { Ref } from "react";
import type { EstablishmentRuntime } from "../../types";
import { INSTALLATION_COMPLETION_LABELS, INSTALLATION_LABELS, LAYOUT_STATUS_LABELS } from "../../registration-options";
import { ReviewValues } from "./registration-fields";
import styles from "./registration.module.css";
import admin from "@/styles/admin.module.css";

export function RegistrationSuccess({ record, mode, heading, autoCloseSeconds, onView, onReturn }: {
  record: EstablishmentRuntime; mode: "owner" | "establishment" | "edit"; heading: Ref<HTMLHeadingElement>;
  autoCloseSeconds?: number;
  onView: () => void; onReturn: () => void;
}) {
  const title = mode === "edit" ? "Establishment Updated" : "Establishment Registered Successfully";
  return (
    <>
      <div className={styles.successBody}>
        <div className={styles.successContent}>
          <span className={styles.successIcon}><CircleCheck size={32} aria-hidden="true" /></span>
          <h2 ref={heading} tabIndex={-1}>{title}</h2>
          <p>The record is available immediately in this browser’s simulation registry.</p>
          {autoCloseSeconds && <p className={styles.autoCloseNote}>This window will close automatically in {autoCloseSeconds} seconds.</p>}
          <ReviewValues items={[
            ["Establishment", record.name],
            ["Owner", record.owner],
            ["Layout status", LAYOUT_STATUS_LABELS[record.layoutStatus]],
            ["Installation status", INSTALLATION_COMPLETION_LABELS[record.installationState]],
            ["Control panel health", INSTALLATION_LABELS[record.installationStatus]],
            ["Control panels", String(record.panels)],
            ["Dedicated sensors", String(record.smokeDetectors + record.heatDetectors)],
          ]} />
        </div>
      </div>
      <footer className={styles.footer}>
        <button type="button" className={admin.btnSecondary} onClick={onReturn}>
          Return to {mode === "edit" ? "Establishment" : "Owners"}
        </button>
        <div className={styles.actions}><button type="button" className={`${admin.btnPrimary} ${styles.primaryAction}`} onClick={onView}>View Establishment <ArrowRight size={15} /></button></div>
      </footer>
    </>
  );
}
