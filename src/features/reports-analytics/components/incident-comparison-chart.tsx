import {
  Bar,
  BarChart,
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
  useChartReady,
  useSeriesVisibility,
} from "@/components/charts/chart-shared";
import styles from "@/components/charts/charts.module.css";

const series = [
  { key: "confirmed", label: "Confirmed", color: "#ef4444" },
  { key: "resolved", label: "Resolved", color: "#22c55e" },
  { key: "falseAlarms", label: "False alarms", color: "#f59e0b" },
];

export function IncidentComparisonChart({
  data,
  year,
}: {
  data: MonthlyIncidentPoint[];
  year: number;
}) {
  const ready = useChartReady(`comparison-${year}`);
  const { hidden, toggle } = useSeriesVisibility();
  const hasAvailableMonths = data.some((point) => point.available);
  const hasPartialMonth = data.some((point) => point.partial);

  return (
    <ChartCard
      eyebrow="Monthly comparison"
      title="Confirmed, resolved, and false-alarm comparison"
      subtitle={`Grouped monthly totals for ${year}. Hover a bar for exact values.`}
      ariaLabel={`Monthly incident comparison for ${year}`}
    >
      {!hasAvailableMonths ? (
        <ChartEmpty
          title="No comparison data"
          description={`Monthly incident outcomes are unavailable for ${year}.`}
        />
      ) : (
        <>
          <div className={styles.chartArea} style={{ height: 252 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                margin={{ top: 12, right: 12, left: -18, bottom: 0 }}
                barGap={2}
                barCategoryGap="28%"
              >
                <CartesianGrid {...chartGridProps} />
                <XAxis dataKey="shortLabel" {...chartAxisProps} dy={4} />
                <YAxis
                  {...chartAxisProps}
                  allowDecimals={false}
                  width={38}
                  tickFormatter={(value: number) => String(value)}
                />
                <Tooltip
                  cursor={{ fill: "rgba(255,255,255,0.025)" }}
                  content={(props) => (
                    <ChartTooltip
                      active={props.active}
                      payload={props.payload}
                      label={props.label}
                    />
                  )}
                />
                <Bar
                  dataKey="confirmed"
                  name="Confirmed"
                  fill="#ef4444"
                  radius={[3, 3, 0, 0]}
                  maxBarSize={14}
                  hide={hidden.has("confirmed")}
                  animationDuration={500}
                />
                <Bar
                  dataKey="resolved"
                  name="Resolved"
                  fill="#22c55e"
                  radius={[3, 3, 0, 0]}
                  maxBarSize={14}
                  hide={hidden.has("resolved")}
                  animationDuration={500}
                />
                <Bar
                  dataKey="falseAlarms"
                  name="False alarms"
                  fill="#f59e0b"
                  radius={[3, 3, 0, 0]}
                  maxBarSize={14}
                  hide={hidden.has("falseAlarms")}
                  animationDuration={500}
                />
              </BarChart>
            </ResponsiveContainer>
            {!ready ? <ChartSkeleton /> : null}
          </div>
          <ChartLegend series={series} hidden={hidden} onToggle={toggle} />
          {hasPartialMonth ? (
            <ChartNote>
              The current month is partial. Months without data are shown as
              unavailable, not zero.
            </ChartNote>
          ) : null}
        </>
      )}
    </ChartCard>
  );
}
