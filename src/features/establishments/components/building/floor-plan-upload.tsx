import { useEffect, useId, useRef, useState } from "react";
import { Upload, X } from "lucide-react";
import type { FloorPlan } from "../../registration-types";
import { readFloorPlan } from "../../services/floor-plans";
import { FloorPlanPreview } from "./floor-plan-preview";
import styles from "../add-establishment/registration.module.css";
import admin from "@/styles/admin.module.css";

export function FloorPlanUpload({ plan, onChange, onBusy }: {
  plan: FloorPlan | null; onChange: (plan: FloorPlan | null) => void; onBusy: (busy: boolean) => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const controller = useRef<AbortController | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => () => controller.current?.abort(), []);

  async function receive(file?: File) {
    if (!file || controller.current) return;
    const task = new AbortController();
    controller.current = task;
    setError("");
    setProgress(0);
    onBusy(true);
    try {
      const result = await readFloorPlan(file, new FileReader(), setProgress, task.signal);
      if (!task.signal.aborted) onChange(result);
    } catch (cause) {
      if (!task.signal.aborted) setError(cause instanceof Error ? cause.message : "Could not read the floor plan.");
    } finally {
      controller.current = null;
      onBusy(false);
      if (!task.signal.aborted) {
        setProgress(null);
      }
    }
  }

  return (
    <div className={styles.dropZone} data-dragging={dragging}
      onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        if (event.dataTransfer.files.length !== 1) {
          setError("Choose one floor plan for this floor.");
          return;
        }
        void receive(event.dataTransfer.files[0]);
      }}>
      <input ref={input} id={id} aria-label="Floor plan file" type="file" accept=".jpg,.jpeg,.png,.webp,.pdf" hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          void receive(file);
        }} />
      <div className={styles.dropHeader}>
        <span className={styles.choiceIcon}><Upload size={18} aria-hidden="true" /></span>
        <div className={styles.dropCopy}>
          <strong>Floor plan (optional)</strong>
          <span>Drag and drop a JPG, JPEG, PNG, WEBP or PDF. Up to 1 MB per floor.</span>
        </div>
        <button type="button" className={admin.btnSecondary} disabled={progress !== null} onClick={() => input.current?.click()}>
          {plan ? "Replace floor plan" : "Browse Files"}
        </button>
        {plan && <button type="button" className={admin.btnSmall} disabled={progress !== null} onClick={() => { onChange(null); setError(""); }}>
          <X size={13} /> Remove plan
        </button>}
      </div>
      {progress !== null && <progress aria-label="Reading floor plan" max={100} value={progress} />}
      {error && <p className={styles.error} role="alert">{error}</p>}
      {plan && <FloorPlanPreview key={`${plan.name}-${plan.size}`} plan={plan} />}
    </div>
  );
}
