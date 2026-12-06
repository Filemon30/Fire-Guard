"use client";

import type { CSSProperties, ReactNode } from "react";
import { ChevronLeft, ChevronRight, Inbox, TriangleAlert } from "lucide-react";
import type { Tone } from "./tone";
import styles from "./dashboard.module.css";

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

export function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled = false,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}) {
  return (
    <label className={styles.toggleRow} data-disabled={disabled}>
      <span className={styles.toggleCopy}>
        <span className={styles.toggleLabel}>{label}</span>
        {description ? <span className={styles.toggleDescription}>{description}</span> : null}
      </span>
      <input
        type="checkbox"
        className={styles.toggleInput}
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className={styles.toggleTrack} aria-hidden="true">
        <span className={styles.toggleThumb} />
      </span>
    </label>
  );
}

export function YearSelect({
  years,
  value,
  onChange,
  label = "Reporting year",
}: {
  years: number[];
  value: number;
  onChange: (year: number) => void;
  label?: string;
}) {
  return (
    <label className={styles.yearControl}>
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(Number(event.target.value))}>
        {years.map((year) => (
          <option key={year} value={year}>
            {year}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Pagination({
  page,
  pageCount,
  onChange,
  total,
  pageSize,
}: {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
  total: number;
  pageSize: number;
}) {
  if (pageCount <= 1) {
    return (
      <div className={styles.pagination}>
        <span>
          {total} record{total === 1 ? "" : "s"}
        </span>
      </div>
    );
  }
  const start = page * pageSize + 1;
  const end = Math.min(total, (page + 1) * pageSize);
  return (
    <div className={styles.pagination}>
      <span>
        {start}–{end} of {total}
      </span>
      <div className={styles.paginationButtons}>
        <button
          type="button"
          onClick={() => onChange(Math.max(0, page - 1))}
          disabled={page === 0}
          aria-label="Previous page"
        >
          <ChevronLeft size={13} />
        </button>
        <span>
          Page {page + 1} of {pageCount}
        </span>
        <button
          type="button"
          onClick={() => onChange(Math.min(pageCount - 1, page + 1))}
          disabled={page >= pageCount - 1}
          aria-label="Next page"
        >
          <ChevronRight size={13} />
        </button>
      </div>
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
