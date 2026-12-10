import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MonthlyResponsePoint } from "@/features/reports-analytics/types";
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
  { key: "dispatchMinutes", label: "Dispatch time", color: "#f97316" },
  { key: "travelMinutes", label: "Travel time", color: "#3b82f6" },
  { key: "totalMinutes", label: "Total response", color: "#22c55e" },
];

export function ResponseTimeChart({
  data,
  year,
  targetMinutes,
}: {
  data: MonthlyResponsePoint[];
  year: number;
  targetMinutes: number;
}) {
  const ready = useChartReady(`response-${year}`);
  const { hidden, toggle } = useSeriesVisibility();
  const hasAnyValues = data.some(
    (point) =>
      point.available &&
      (point.dispatchMinutes !== null ||
        point.travelMinutes !== null ||
        point.totalMinutes !== null),
  );

  return (
    <ChartCard
      eyebrow="Emergency response"
      title="Average dispatch, travel, and total response time"
      subtitle={`Monthly averages in minutes for ${year}, calculated from incident timestamps.`}
      ariaLabel={`Monthly emergency response time for ${year}`}
    >
      {!hasAnyValues ? (
        <ChartEmpty
          title="No response timestamps"
          description={`No confirmed incidents with recorded dispatch and arrival timestamps are available for ${year}.`}
        />
      ) : (
        <>
          <div className={styles.chartArea} style={{ height: 252 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={data}
                margin={{ top: 12, right: 14, left: -16, bottom: 0 }}
              >
                <CartesianGrid {...chartGridProps} />
                <XAxis dataKey="shortLabel" {...chartAxisProps} dy={4} />
                <YAxis
                  {...chartAxisProps}
                  width={40}
                  unit="m"
                  domain={[0, "auto"]}
                  tickFormatter={(value: number) => String(value)}
                />
                <Tooltip
                  cursor={chartTooltipCursor}
                  content={(props) => (
                    <ChartTooltip
                      active={props.active}
                      payload={props.payload}
                      label={props.label}
                      valueSuffix=" min"
                      fractionDigits={1}
                    />
                  )}
                />
                <ReferenceLine
                  y={targetMinutes}
                  stroke="#52525b"
                  strokeDasharray="4 4"
                  label={{
                    value: `Target ${targetMinutes}m`,
                    fill: "#71717a",
                    fontSize: 9,
                    position: "insideTopLeft",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="dispatchMinutes"
                  name="Dispatch time"
                  stroke="#f97316"
                  strokeWidth={2}
                  dot={{ r: 2.5, strokeWidth: 0, fill: "#f97316" }}
                  activeDot={{ r: 4, strokeWidth: 0 }}
                  connectNulls={false}
                  hide={hidden.has("dispatchMinutes")}
                  animationDuration={500}
                />
                <Line
                  type="monotone"
                  dataKey="travelMinutes"
                  name="Travel time"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={{ r: 2.5, strokeWidth: 0, fill: "#3b82f6" }}
                  activeDot={{ r: 4, strokeWidth: 0 }}
                  connectNulls={false}
                  hide={hidden.has("travelMinutes")}
                  animationDuration={500}
                />
                <Line
                  type="monotone"
                  dataKey="totalMinutes"
                  name="Total response"
                  stroke="#22c55e"
                  strokeWidth={2}
                  dot={{ r: 2.5, strokeWidth: 0, fill: "#22c55e" }}
                  activeDot={{ r: 4, strokeWidth: 0 }}
                  connectNulls={false}
                  hide={hidden.has("totalMinutes")}
                  animationDuration={500}
                />
              </LineChart>
            </ResponsiveContainer>
            {!ready ? <ChartSkeleton /> : null}
          </div>
          <ChartLegend series={series} hidden={hidden} onToggle={toggle} />
          <ChartNote>
            Dispatch time runs from verification to dispatch. Travel time runs
            from dispatch to arrival. Missing values indicate unavailable records.
          </ChartNote>
        </>
      )}
    </ChartCard>
  );
}
