import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { IncidentStatusDistribution } from "@/features/reports-analytics/types";
import {
  ChartCard,
  ChartEmpty,
  ChartLegend,
  ChartSkeleton,
  ChartTooltip,
  useChartReady,
  useSeriesVisibility,
} from "@/components/charts/chart-shared";
import styles from "@/components/charts/charts.module.css";

const statusConfig = [
  { key: "pending", label: "Pending", color: "#f59e0b" },
  { key: "active", label: "Active", color: "#ef4444" },
  { key: "resolved", label: "Resolved", color: "#22c55e" },
  { key: "falseAlarm", label: "False alarm", color: "#71717a" },
  { key: "cancelled", label: "Cancelled", color: "#3f3f46" },
] as const;

export function IncidentStatusChart({
  distribution,
  year,
}: {
  distribution: IncidentStatusDistribution;
  year: number;
}) {
  const ready = useChartReady(`incident-status-${year}`);
  const { hidden, toggle } = useSeriesVisibility();
  const total =
    distribution.pending +
    distribution.active +
    distribution.resolved +
    distribution.falseAlarm +
    distribution.cancelled;

  const chartData = statusConfig
    .filter((status) => !hidden.has(status.key) && distribution[status.key] > 0)
    .map((status) => ({
      name: status.label,
      value: distribution[status.key],
      color: status.color,
    }));

  const legend = statusConfig.map((status) => ({
    key: status.key,
    label: status.label,
    color: status.color,
    count:
      total > 0
        ? `${distribution[status.key]} · ${Math.round(
            (distribution[status.key] / total) * 100,
          )}%`
        : "0",
  }));

  return (
    <ChartCard
      eyebrow="Incident status distribution"
      title={`Incident outcomes for ${year}`}
      subtitle="Each record is counted once by its latest recorded status."
      ariaLabel={`Incident status distribution for ${year}`}
    >
      {total === 0 ? (
        <ChartEmpty
          title="No incidents recorded"
          description={`No incident status records are available for ${year}.`}
        />
      ) : (
        <>
          <div className={styles.chartArea} style={{ height: 182 }}>
            <div className={styles.donutWrap} style={{ height: "100%" }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius="61%"
                    outerRadius="82%"
                    paddingAngle={2}
                    stroke="none"
                    animationDuration={500}
                  >
                    {chartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    cursor={false}
                    content={(props) => (
                      <ChartTooltip
                        active={props.active}
                        payload={props.payload}
                        label={props.label ?? "Incident status"}
                        valueSuffix=" records"
                      />
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className={styles.donutCenter}>
                <strong>{total}</strong>
                <span>Incidents</span>
              </div>
            </div>
            {!ready ? <ChartSkeleton /> : null}
          </div>
          <ChartLegend
            variant="donut"
            series={legend}
            hidden={hidden}
            onToggle={toggle}
          />
        </>
      )}
    </ChartCard>
  );
}
