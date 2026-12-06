"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Inbox, TriangleAlert } from "lucide-react";
import type { TooltipPayload } from "recharts";
import styles from "./charts.module.css";

export const chartAxisProps = {
  tick: { fill: "#71717a", fontSize: 9.5 },
  tickLine: false,
  axisLine: { stroke: "#27272a" },
  stroke: "#27272a",
} as const;

export const chartGridProps = {
  stroke: "#27272a",
  strokeDasharray: "3 3",
  vertical: false,
} as const;

export const chartTooltipCursor = { stroke: "#3f3f46", strokeWidth: 1 };

export function useChartReady(dependency: string | number, delay = 360) {
  const [status, setStatus] = useState<{ key: string | number; ready: boolean }>(
    () => ({ key: dependency, ready: false }),
  );
  useEffect(() => {
    const timer = window.setTimeout(
      () => setStatus({ key: dependency, ready: true }),
      delay,
    );
    return () => window.clearTimeout(timer);
  }, [dependency, delay]);
  return status.ready && status.key === dependency;
}

export function useSeriesVisibility() {
  const [hidden, setHidden] = useState<Set<string>>(() => new Set());
  function toggle(key: string) {
    setHidden((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }
  return { hidden, toggle };
}

export function ChartCard({
  title,
  subtitle,
  eyebrow,
  action,
  children,
  className,
  ariaLabel,
}: {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <section
      className={[styles.card, className].filter(Boolean).join(" ")}
      aria-label={ariaLabel ?? title}
    >
      <header className={styles.header}>
        <div className={styles.titleGroup}>
          {eyebrow ? <div className={styles.eyebrow}>{eyebrow}</div> : null}
          <h3 className={styles.title}>{title}</h3>
          {subtitle ? <p className={styles.subtitle}>{subtitle}</p> : null}
        </div>
        {action ? <div className={styles.headerSlot}>{action}</div> : null}
      </header>
      {children}
    </section>
  );
}

export function ChartSkeleton() {
  return (
    <div className={styles.chartSkeleton} aria-hidden="true">
      <div className={styles.skeletonBars}>
        {[58, 74, 48, 82, 66, 90, 53, 71, 63, 86, 56, 77].map((height, index) => (
          <span key={index} style={{ height: `${height}%` }} />
        ))}
      </div>
    </div>
  );
}

export interface LegendSeries {
  key: string;
  label: string;
  color: string;
  count?: number | string;
  dashed?: boolean;
}

export function ChartLegend({
  series,
  hidden,
  onToggle,
  variant = "inline",
}: {
  series: LegendSeries[];
  hidden: Set<string>;
  onToggle: (key: string) => void;
  variant?: "inline" | "donut";
}) {
  const classNames = [styles.legend, variant === "donut" ? styles.donutLegend : ""]
    .filter(Boolean)
    .join(" ");
  return (
    <div className={classNames} role="group" aria-label="Toggle chart series">
      {series.map((item) => (
        <button
          key={item.key}
          type="button"
          className={styles.legendItem}
          data-hidden={hidden.has(item.key)}
          aria-pressed={!hidden.has(item.key)}
          onClick={() => onToggle(item.key)}
        >
          <span
            className={[styles.legendSwatch, item.dashed ? styles.legendDashed : ""]
              .filter(Boolean)
              .join(" ")}
            style={{ background: item.color, color: item.color }}
            aria-hidden="true"
          />
          {variant === "donut" ? (
            <>
              <span className={styles.donutLegendLabel}>{item.label}</span>
              {item.count !== undefined ? (
                <span className={styles.legendCount}>{item.count}</span>
              ) : null}
            </>
          ) : (
            item.label
          )}
        </button>
      ))}
    </div>
  );
}

export function ChartEmpty({
  title = "No recorded data",
  description = "No matching records are available for the selected reporting period.",
  error = false,
}: {
  title?: string;
  description?: string;
  error?: boolean;
}) {
  return (
    <div className={styles.empty} role="status">
      <div className={[styles.emptyInner, error ? styles.error : ""].filter(Boolean).join(" ")}>
        <span className={styles.emptyIcon}>
          {error ? <TriangleAlert size={16} /> : <Inbox size={16} />}
        </span>
        <strong>{error ? "Unable to load analytics" : title}</strong>
        <p>{description}</p>
      </div>
    </div>
  );
}

export function ChartNote({ children }: { children: ReactNode }) {
  return (
    <p className={styles.note}>
      <TriangleAlert size={11} aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

export function ChartTooltip({
  active,
  payload,
  label,
  valueSuffix = "",
  fractionDigits = 0,
}: {
  active?: boolean;
  payload?: TooltipPayload;
  label?: string | number;
  valueSuffix?: string;
  fractionDigits?: number;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const partial = payload.some(
    (entry) =>
      entry.payload &&
      typeof entry.payload === "object" &&
      "partial" in entry.payload &&
      Boolean((entry.payload as { partial?: boolean }).partial),
  );
  return (
    <div className={styles.chartTooltip} role="tooltip">
      <div className={styles.chartTooltipTitle}>{label}</div>
      {payload.map((entry) => (
        <div className={styles.chartTooltipRow} key={`${entry.dataKey}-${entry.name}`}>
          <i style={{ background: entry.color ?? "#71717a" }} aria-hidden="true" />
          <span>{entry.name}</span>
          <strong>
            {typeof entry.value === "number"
              ? new Intl.NumberFormat("en-PH", {
                  minimumFractionDigits: fractionDigits,
                  maximumFractionDigits: fractionDigits,
                }).format(entry.value)
              : "—"}
            {valueSuffix}
          </strong>
        </div>
      ))}
      {partial ? (
        <div className={styles.chartTooltipNote}>
          Current month is a partial reporting period.
        </div>
      ) : null}
    </div>
  );
}
