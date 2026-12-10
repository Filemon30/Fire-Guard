import { useEffect, useRef, type ReactNode } from "react";
import styles from "./detail-modal.module.css";

export function DetailModal({ labelledBy, describedBy, className, onClose, children }: {
  labelledBy: string;
  describedBy?: string;
  className?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (element && !element.open) element.showModal();
    return () => {
      element?.close();
      if (trigger?.isConnected) requestAnimationFrame(() => trigger.focus({ preventScroll: true }));
    };
  }, []);

  return (
    <dialog ref={dialog} className={[styles.modal, className].filter(Boolean).join(" ")}
      aria-labelledby={labelledBy} aria-describedby={describedBy}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      {children}
    </dialog>
  );
}
