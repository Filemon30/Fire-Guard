import { Info, LogOut, RefreshCcw, TriangleAlert } from "lucide-react";
import styles from "@/styles/admin.module.css";

export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  tone = "warning",
  icon = "warning",
  onConfirm,
  onClose,
}: {
  title: string;
  description: string;
  confirmLabel: string;
  tone?: "warning" | "critical" | "info";
  icon?: "warning" | "logout" | "refresh" | "info";
  onConfirm: () => void;
  onClose: () => void;
}) {
  const Icon =
    icon === "logout" ? LogOut : icon === "refresh" ? RefreshCcw : icon === "info" ? Info : TriangleAlert;
  return (
    <div className={styles.modalOverlay} role="presentation" onMouseDown={onClose}>
      <div
        className={[styles.modal, styles.confirmModal].join(" ")}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <span className={styles.confirmIcon} data-tone={tone}>
          <Icon size={19} />
        </span>
        <h2 id="confirm-dialog-title">{title}</h2>
        <p>{description}</p>
        <div className={styles.confirmActions}>
          <button type="button" className={styles.btnSecondary} onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className={tone === "critical" ? styles.btnDanger : styles.btnPrimary}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
