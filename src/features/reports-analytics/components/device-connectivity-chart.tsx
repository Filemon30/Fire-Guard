import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MonthlyConnectivityPoint } from "@/features/reports-analytics/types";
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
} from "@/components/charts/chart-shared";
import styles from "@/components/charts/charts.module.css";

const series = [
  { key: "averageOnline", label: "Avg online devices", color: "#22c55e" },
  { key: "averageOffline", label: "Avg offline devices", color: "#71717a" },
  {
    key: "disconnections",
    label: "Disconnections (events)",
    color: "#f59e0b",
    dashed: true,
  },
];

export function DeviceConnectivityChart({
  data,
  year,
}: {
  data: MonthlyConnectivityPoint[];
  year: number;
}) {
  const ready = useChartReady(`connectivity-${year}`);
  const { hidden, toggle } = useSeriesVisibility();
  const hasAnyValues = data.some(
    (point) =>
      point.available &&
      (point.averageOnline !== null ||
        point.averageOffline !== null ||
        point.disconnections !== null),
  );
  const hasPartialMonth = data.some((point) => point.partial);

  return (
    <ChartCard
      eyebrow="IoT connectivity"
      title="Monthly device connectivity and disconnection events"
      subtitle={`Historical heartbeat records for ${year}. Device averages and event counts use separate axes.`}
      ariaLabel={`Monthly device connectivity for ${year}`}
    >
      {!hasAnyValues ? (
        <ChartEmpty
          title="No connectivity records"
          description={`Historical heartbeat telemetry is unavailable for ${year}.`}
        />
      ) : (
        <>
          <div className={styles.chartArea} style={{ height: 252 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={data}
                margin={{ top: 12, right: 6, left: -18, bottom: 0 }}
              >
                <CartesianGrid {...chartGridProps} />
                <XAxis dataKey="shortLabel" {...chartAxisProps} dy={4} />
                <YAxis
                  {...chartAxisProps}
                  yAxisId="devices"
                  width={36}
                  allowDecimals={false}
                  domain={[0, "auto"]}
                />
                <YAxis
                  {...chartAxisProps}
                  yAxisId="events"
                  orientation="right"
                  width={30}
                  allowDecimals={false}
                  domain={[0, "auto"]}
                  stroke="#52525b"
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
                <Line
                  yAxisId="devices"
                  type="monotone"
                  dataKey="averageOnline"
                  name="Avg online devices"
                  stroke="#22c55e"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 0 }}
                  connectNulls={false}
                  hide={hidden.has("averageOnline")}
                  animationDuration={500}
                />
                <Line
                  yAxisId="devices"
                  type="monotone"
                  dataKey="averageOffline"
                  name="Avg offline devices"
                  stroke="#71717a"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 0 }}
                  connectNulls={false}
                  hide={hidden.has("averageOffline")}
                  animationDuration={500}
                />
                <Line
                  yAxisId="events"
                  type="monotone"
                  dataKey="disconnections"
                  name="Disconnections (events)"
                  stroke="#f59e0b"
                  strokeWidth={1.8}
                  strokeDasharray="4 3"
                  dot={false}
                  activeDot={{ r: 3.5, strokeWidth: 0 }}
                  connectNulls={false}
                  hide={hidden.has("disconnections")}
                  animationDuration={500}
                />
              </LineChart>
            </ResponsiveContainer>
            {!ready ? <ChartSkeleton /> : null}
          </div>
          <ChartLegend series={series} hidden={hidden} onToggle={toggle} />
          {hasPartialMonth ? (
            <ChartNote>
              Current month averages reflect the partial reporting period. Future
              months are unavailable.
            </ChartNote>
          ) : (
            <ChartNote>
              Disconnections count heartbeat-loss events; they are not device
              counts.
            </ChartNote>
          )}
        </>
      )}
    </ChartCard>
  );
}
