import type { ReactNode } from "react";
import { Building2, X } from "lucide-react";
import styles from "./registration.module.css";

export function RegistrationHeader({ id, title, mode, busy, onClose, children }: {
  id: string; title: string; mode: "owner" | "establishment" | "edit";
  busy: boolean; onClose: () => void; children?: ReactNode;
}) {
  const heading = mode === "edit" ? "Edit Establishment" : title;
  const description = mode === "edit"
    ? "Update establishment information, layout, and location."
    : mode === "establishment"
      ? "Enter the establishment details, layout, and location for the selected establishment owner."
      : "Register an owner and enter the establishment’s details, layout, and location.";
  return (
    <header className={styles.header}>
      <div className={styles.headerTop}>
        <div className={styles.headerIcon}><Building2 size={23} aria-hidden="true" /></div>
        <div className={styles.headerCopy}>
          <h1 id={id}>{heading}</h1>
          <p>{description}</p>
        </div>
        <button type="button" className={styles.closeButton}
          aria-label="Close registration" title="Close registration" disabled={busy} onClick={onClose}>
          <X size={19} aria-hidden="true" />
        </button>
      </div>
      {children}
    </header>
  );
}
