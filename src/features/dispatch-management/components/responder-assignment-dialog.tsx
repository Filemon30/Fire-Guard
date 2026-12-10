import { useState } from "react";
import { Siren, UserPlus, UsersRound, X } from "lucide-react";
import type { DashboardState } from "@/store/types";
import type { Incident } from "@/features/incidents-reports/types";
import { RESPONDER_STATUS_LABELS } from "@/utils/admin-format";
import { EmptyState, StatusBadge } from "@/components/ui/admin-ui";
import styles from "@/styles/admin.module.css";

export function ResponderAssignmentDialog({
  incident,
  state,
  onAssign,
  onClose,
}: {
  incident: Incident;
  state: DashboardState;
  onAssign: (incidentId: string, responderIds: string[]) => void;
  onClose: () => void;
}) {
  const eligible = state.responders.filter(
    (responder) => responder.status === "available" || responder.status === "on-duty",
  );
  const [selected, setSelected] = useState<string[]>([]);

  function toggle(id: string) {
    setSelected((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
  }

  return (
    <div className={styles.modalOverlay} role="presentation" onMouseDown={onClose}>
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="assign-dialog-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className={styles.modalHeader}>
          <div>
            <span className={styles.modalEyebrow}>
              <UserPlus size={12} /> Dispatch assignment
            </span>
            <h2 id="assign-dialog-title">Assign responders</h2>
            <p>
              {incident.reference} · {incident.establishmentName} · {incident.barangay}
            </p>
          </div>
          <button
            type="button"
            className={styles.iconButton}
            onClick={onClose}
            aria-label="Close responder assignment"
          >
            <X size={16} />
          </button>
        </header>

        <div className={styles.modalBody}>
          <div className={styles.modalCallout}>
            <Siren size={14} />
            <span>
              Selecting responders creates a simulated dispatch assignment. No
              real unit is notified or deployed.
            </span>
          </div>

          <div className={styles.modalListHead}>
            <strong>Available responders</strong>
            <span>{eligible.length} ready for assignment</span>
          </div>

          {eligible.length === 0 ? (
            <EmptyState
              title="No responders available"
              description="All responders are currently dispatched, on scene, or off duty. Request backup or release an existing assignment."
            />
          ) : (
            <div className={styles.assignList}>
              {eligible.map((responder) => {
                const checked = selected.includes(responder.id);
                return (
                  <label
                    className={styles.assignRow}
                    key={responder.id}
                    data-selected={checked}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggle(responder.id)}
                    />
                    <span className={styles.responderAvatar}>
                      {responder.rank.slice(0, 2)}
                    </span>
                    <span className={styles.assignCopy}>
                      <strong>{responder.name}</strong>
                      <small>
                        {responder.rank} · {responder.role} · {responder.team}
                      </small>
                    </span>
                    <StatusBadge
                      tone={responder.status === "available" ? "success" : "info"}
                      dot={false}
                    >
                      {RESPONDER_STATUS_LABELS[responder.status]}
                    </StatusBadge>
                  </label>
                );
              })}
            </div>
          )}
        </div>

        <footer className={styles.modalFooter}>
          <span className={styles.modalSelection}>
            <UsersRound size={13} /> {selected.length} selected
          </span>
          <button type="button" className={styles.btnSecondary} onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className={styles.btnPrimary}
            disabled={selected.length === 0}
            onClick={() => onAssign(incident.id, selected)}
          >
            <UserPlus size={13} /> Confirm assignment
          </button>
        </footer>
      </div>
    </div>
  );
}
