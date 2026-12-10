import type { ReactNode } from "react";
import { Building2, Check, ClipboardCheck, KeyRound, Layers3, MapPin, ShieldCheck, UserRound } from "lucide-react";
import styles from "./registration.module.css";

export const registrationSteps = [
  { title: "Owner Information", description: "Enter the owner’s contact and address details.", icon: UserRound },
  { title: "Establishment Information", description: "Add the site details.", icon: Building2 },
  { title: "Establishment Layout", description: "Configure floors, rooms or areas, and floor plans.", icon: Layers3 },
  { title: "Establishment Location", description: "Place the establishment on the map.", icon: MapPin },
  { title: "Account Information", description: "Set the owner’s account username.", icon: KeyRound },
  { title: "Review & Confirmation", description: "Review the information before saving.", icon: ClipboardCheck },
];

export interface StepOverride {
  title: string;
  description: string;
}

export function RegistrationStepper({ step, steps, reached, disabled, onSelect, overrides, footer }: {
  step: number; steps: number[]; reached: number; disabled: boolean;
  onSelect: (step: number) => void; overrides?: Partial<Record<number, StepOverride>>; footer?: ReactNode;
}) {
  return (
    <nav className={styles.stepper} aria-label="Registration steps">
      <ol>
        {steps.map((index, position) => {
          const base = registrationSteps[index];
          const meta = overrides?.[index] ?? base;
          const { icon: Icon } = base;
          const current = index === step;
          const complete = index < reached;
          return (
            <li key={`${index}-${meta.title}`} data-current={current} data-complete={complete}>
              <button type="button" className={styles.stepButton} aria-current={current ? "step" : undefined}
                disabled={disabled || current || !complete} onClick={() => onSelect(index)}>
                <span className={styles.stepIcon} aria-hidden="true">{complete && !current ? <Check size={18} /> : <Icon size={18} />}</span>
                <span className={styles.stepCopy}>
                  <span className={styles.stepIndex}>Step {position + 1}<span>{current ? "In progress" : complete ? "Complete" : "Upcoming"}</span></span>
                  <strong>{meta.title}</strong>
                  <small>{meta.description}</small>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      {footer}
      <p className={styles.simulationNote}><ShieldCheck size={14} aria-hidden="true" /> Browser simulation registry</p>
    </nav>
  );
}
