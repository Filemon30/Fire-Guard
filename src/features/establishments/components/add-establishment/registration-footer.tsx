import { useId, type Ref } from "react";
import { ArrowLeft, ArrowRight, LoaderCircle, Save, TriangleAlert } from "lucide-react";
import styles from "./registration.module.css";
import admin from "@/styles/admin.module.css";

export interface PendingRegistrationChange {
  message: string;
  apply: () => void;
  label: string;
}

export function RegistrationFooter({
  step, total, saving, uploading, editing, validForSave, blocked, onCancel, onBack, onNext, onSave, error,
}: {
  step: number; total: number; saving: boolean; uploading: boolean; editing: boolean; validForSave: boolean;
  blocked?: boolean;
  onCancel: () => void; onBack: () => void;
  onNext: () => void; onSave: () => void; error: string;
}) {
  const final = step === total - 1;
  return (
    <footer className={styles.footer} inert={blocked} aria-disabled={blocked || undefined}>
      {error && <p className={styles.footerError} role="alert">{error}</p>}
      {uploading && <p className={styles.footerError} role="status">Reading floor plan…</p>}
      <span className={styles.footerProgress}>Step {step + 1} of {total}</span>
      <div className={styles.actions}>
        {step > 0 && <button type="button" className={admin.btnSecondary} disabled={saving || uploading} onClick={onBack}>
          <ArrowLeft size={15} /> Back
        </button>}
        <button type="button" className={admin.btnSecondary} disabled={saving} onClick={onCancel}>Cancel</button>
        {final ? (
          <button type="button" className={`${admin.btnPrimary} ${styles.primaryAction}`} disabled={!validForSave || saving} onClick={onSave}>
            {saving ? <LoaderCircle size={16} className={styles.spin} /> : <Save size={16} />}
            {saving ? "Saving…" : editing ? "Save Changes" : "Save Establishment"}
          </button>
        ) : (
          <button type="button" className={`${admin.btnPrimary} ${styles.primaryAction}`} disabled={uploading} onClick={onNext}>Next Step <ArrowRight size={15} /></button>
        )}
      </div>
    </footer>
  );
}

/**
 * Modal confirmation shown inside the registration dialog whenever a pending
 * change needs confirmation (for example, discarding unsaved establishment
 * details when closing the form).
 */
export function RegistrationWarningModal({
  warning, warningButton, onKeepEditing, onConfirm,
}: {
  warning: PendingRegistrationChange;
  warningButton: Ref<HTMLButtonElement>;
  onKeepEditing: () => void;
  onConfirm: () => void;
}) {
  const titleId = useId();
  const discarding = warning.label === "Discard changes";
  return (
    <div
      className={styles.statusOverlay}
      role="presentation"
      onMouseDown={onKeepEditing}
    >
      <div
        className={`${styles.statusDialog} ${styles.warningDialog}`}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <span className={styles.warningIcon} aria-hidden="true">
          <TriangleAlert size={19} />
        </span>
        <h2 id={titleId}>{warning.message}</h2>
        <p>
          {discarding
            ? "Your changes to this establishment have not been saved yet."
            : "This change will be applied to the current draft."}
        </p>
        <div className={styles.warningActions}>
          <button ref={warningButton} type="button" className={admin.btnSecondary} onClick={onKeepEditing}>
            Keep editing
          </button>
          <button type="button" className={admin.btnDanger} onClick={onConfirm}>
            {warning.label}
          </button>
        </div>
      </div>
    </div>
  );
}
