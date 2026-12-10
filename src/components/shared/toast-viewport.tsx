import { CheckCheck, Info, Siren, TriangleAlert, X } from "lucide-react";
import type { DashboardToast } from "@/store/types";
import styles from "@/styles/admin.module.css";

export function ToastViewport({
  toasts,
  onDismiss,
}: {
  toasts: DashboardToast[];
  onDismiss: (id: number) => void;
}) {
  if (toasts.length === 0) return null;
  return (
    <div className={styles.toastViewport} aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => (
        <div className={styles.toast} data-tone={toast.tone} key={toast.id}>
          <span className={styles.toastIcon}>
            {toast.tone === "critical" ? (
              <Siren size={14} />
            ) : toast.tone === "warning" ? (
              <TriangleAlert size={14} />
            ) : toast.tone === "success" ? (
              <CheckCheck size={14} />
            ) : (
              <Info size={14} />
            )}
          </span>
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            aria-label="Dismiss notification"
          >
            <X size={12} />
          </button>
        </div>
      ))}
    </div>
  );
}
