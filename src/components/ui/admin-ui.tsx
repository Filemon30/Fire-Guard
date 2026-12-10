import type { CSSProperties, ReactNode } from "react";
import { Inbox, TriangleAlert } from "lucide-react";
import type { Tone } from "./tone";
import styles from "@/styles/admin.module.css";

export function StatusBadge({
  tone,
  children,
  dot = true,
  pulse = false,
}: {
  tone: Tone;
  children: ReactNode;
  dot?: boolean;
  pulse?: boolean;
}) {
  return (
    <span className={styles.statusBadge} data-tone={tone}>
      {dot ? (
        <i
          className={[styles.statusDot, pulse ? styles.statusDotPulse : ""]
            .filter(Boolean)
            .join(" ")}
          aria-hidden="true"
        />
      ) : null}
      {children}
    </span>
  );
}

export function SectionCard({
  title,
  subtitle,
  eyebrow,
  action,
  children,
  className,
  bodyClassName,
  style,
}: {
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  style?: CSSProperties;
}) {
  return (
    <section
      className={[styles.card, className].filter(Boolean).join(" ")}
      style={style}
      aria-label={title}
    >
      {title || action ? (
        <header className={styles.cardHeader}>
          <div className={styles.cardTitleGroup}>
            {eyebrow ? <span className={styles.eyebrow}>{eyebrow}</span> : null}
            {title ? <h2 className={styles.cardTitle}>{title}</h2> : null}
            {subtitle ? <p className={styles.cardSubtitle}>{subtitle}</p> : null}
          </div>
          {action ? <div className={styles.cardAction}>{action}</div> : null}
        </header>
      ) : null}
      <div className={[styles.cardBody, bodyClassName].filter(Boolean).join(" ")}>
        {children}
      </div>
    </section>
  );
}

export function EmptyState({
  title = "No records",
  description = "There is nothing to show for the current filters.",
  error = false,
  action,
}: {
  title?: string;
  description?: string;
  error?: boolean;
  action?: ReactNode;
}) {
  return (
    <div className={styles.emptyState} role="status">
      <span className={[styles.emptyIcon, error ? styles.emptyIconError : ""]
        .filter(Boolean)
        .join(" ")}>
        {error ? <TriangleAlert size={18} /> : <Inbox size={18} />}
      </span>
      <strong>{title}</strong>
      <p>{description}</p>
      {action ? <div className={styles.emptyAction}>{action}</div> : null}
    </div>
  );
}

export function PageHeading({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <div className={styles.pageHeading}>
      <div>
        <span className={styles.pageEyebrow}>{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {actions ? <div className={styles.pageActions}>{actions}</div> : null}
    </div>
  );
}

export function MiniMetric({
  label,
  value,
  meta,
  tone = "neutral",
}: {
  label: string;
  value: ReactNode;
  meta?: string;
  tone?: Tone;
}) {
  return (
    <div className={styles.miniMetric} data-tone={tone}>
      <span>{label}</span>
      <strong>{value}</strong>
      {meta ? <small>{meta}</small> : null}
    </div>
  );
}

export function ProgressBar({
  value,
  tone = "info",
  label,
}: {
  value: number;
  tone?: Tone;
  label?: string;
}) {
  const bounded = Math.max(0, Math.min(100, value));
  return (
    <div className={styles.progress}>
      <div
        className={styles.progressTrack}
        role="progressbar"
        aria-valuenow={Math.round(bounded)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? "Progress"}
      >
        <span style={{ width: `${bounded}%` }} data-tone={tone} />
      </div>
      {label ? <span className={styles.progressLabel}>{label}</span> : null}
    </div>
  );
}
