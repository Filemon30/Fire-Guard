import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MonthlyIncidentPoint } from "@/features/reports-analytics/types";
import {
  ChartCard,
  ChartEmpty,
  ChartLegend,
  ChartNote,
  ChartSkeleton,
  ChartTooltip,
  chartAxisProps,
  chartGridProps,
  chartTooltipCursor,
  useChartReady,
  useSeriesVisibility,
} from "./chart-shared";
import styles from "./charts.module.css";

const series = [
  { key: "alerts", label: "Detected alerts", color: "#3b82f6" },
  { key: "confirmed", label: "Confirmed fire", color: "#ef4444" },
  { key: "resolved", label: "Resolved", color: "#22c55e" },
  { key: "falseAlarms", label: "False alarms", color: "#f59e0b" },
];

export function MonthlyIncidentsChart({
  data,
  year,
}: {
  data: MonthlyIncidentPoint[];
  year: number;
}) {
  const ready = useChartReady(year);
  const { hidden, toggle } = useSeriesVisibility();
  const hasAvailableMonths = data.some((point) => point.available);
  const hasPartialMonth = data.some((point) => point.partial);

  return (
    <ChartCard
      eyebrow="Monthly incident overview"
      title="Detected alerts, confirmed fires, and verification outcomes"
      subtitle={`January–December ${year} · monthly totals grouped in Philippine Standard Time`}
      ariaLabel={`Monthly fire incident overview for ${year}`}
    >
      {!hasAvailableMonths ? (
        <ChartEmpty
          title="No reporting months available"
          description={`No incident records are available for ${year}. Select a different reporting year.`}
        />
      ) : (
        <>
          <div className={styles.chartArea} style={{ height: 292 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={data}
                margin={{ top: 12, right: 16, left: -14, bottom: 0 }}
              >
                <CartesianGrid {...chartGridProps} />
                <XAxis dataKey="shortLabel" {...chartAxisProps} dy={4} />
                <YAxis
                  {...chartAxisProps}
                  allowDecimals={false}
                  width={40}
                  tickFormatter={(value: number) => String(value)}
                />
                <Tooltip
                  cursor={chartTooltipCursor}
                  content={(props) => (
                    <ChartTooltip
                      active={props.active}
                      payload={props.payload}
                      label={props.label}
                    />
                  )}
                />
                <Area
                  type="monotone"
                  dataKey="alerts"
                  name="Detected alerts"
                  stroke="#3b82f6"
                  fill="#3b82f6"
                  fillOpacity={0.08}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 3.5, strokeWidth: 0 }}
                  hide={hidden.has("alerts")}
                  connectNulls={false}
                  animationDuration={550}
                />
                <Area
                  type="monotone"
                  dataKey="confirmed"
                  name="Confirmed fire"
                  stroke="#ef4444"
                  fill="#ef4444"
                  fillOpacity={0.08}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 3.5, strokeWidth: 0 }}
                  hide={hidden.has("confirmed")}
                  connectNulls={false}
                  animationDuration={550}
                />
                <Area
                  type="monotone"
                  dataKey="resolved"
                  name="Resolved"
                  stroke="#22c55e"
                  fill="#22c55e"
                  fillOpacity={0.06}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 3.5, strokeWidth: 0 }}
                  hide={hidden.has("resolved")}
                  connectNulls={false}
                  animationDuration={550}
                />
                <Area
                  type="monotone"
                  dataKey="falseAlarms"
                  name="False alarms"
                  stroke="#f59e0b"
                  fill="#f59e0b"
                  fillOpacity={0.05}
                  strokeWidth={1.7}
                  strokeDasharray="4 3"
                  dot={false}
                  activeDot={{ r: 3.5, strokeWidth: 0 }}
                  hide={hidden.has("falseAlarms")}
                  connectNulls={false}
                  animationDuration={550}
                />
              </AreaChart>
            </ResponsiveContainer>
            {!ready ? <ChartSkeleton /> : null}
          </div>
          <ChartLegend series={series} hidden={hidden} onToggle={toggle} />
          {hasPartialMonth ? (
            <ChartNote>
              The current month is a partial reporting period. Future months are
              unavailable, not zero.
            </ChartNote>
          ) : null}
        </>
      )}
    </ChartCard>
  );
}
