import { useEffect, useState } from "react";
import Image from "next/image";
import type { FloorPlan } from "../../registration-types";
import { validFloorPlan } from "../../schemas/registration-schema";
import styles from "../add-establishment/registration.module.css";

export function FloorPlanPreview({ plan }: { plan: FloorPlan }) {
  const [pdfUrl, setPdfUrl] = useState<string>();
  const valid = validFloorPlan(plan);
  useEffect(() => {
    if (plan.mime !== "application/pdf" || !valid) return;
    const bytes = Uint8Array.from(atob(plan.data.slice(plan.data.indexOf(",") + 1)), (char) => char.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
    const timeout = window.setTimeout(() => setPdfUrl(url), 0);
    return () => {
      window.clearTimeout(timeout);
      URL.revokeObjectURL(url);
    };
  }, [plan, valid]);
  if (!valid) return <p className={styles.error}>The saved floor plan could not be displayed.</p>;
  return (
    <div className={styles.stack}>
      {plan.mime === "application/pdf" ? (
        pdfUrl && <object className={styles.preview} aria-label={`Floor plan preview · ${plan.name}`} data={pdfUrl} type="application/pdf">
          <p>Download the floor plan to preview the PDF in your browser.</p>
        </object>
      ) : (
        <Image unoptimized width={800} height={440} className={styles.preview} src={plan.data} alt={`Floor plan · ${plan.name}`} />
      )}
      <a href={plan.data} download={plan.name}>{plan.name} · Download floor plan</a>
    </div>
  );
}
