import type { ReactNode } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { DeviceHealthSnapshot } from "@/features/control-panels/types";
import {
  ChartCard,
  ChartEmpty,
  ChartLegend,
  ChartSkeleton,
  ChartTooltip,
  useChartReady,
  useSeriesVisibility,
} from "./chart-shared";
import styles from "./charts.module.css";

const statusConfig = [
  { key: "online", label: "Online", color: "#22c55e" },
  { key: "offline", label: "Offline", color: "#71717a" },
  { key: "warning", label: "Warning", color: "#f59e0b" },
  { key: "alert", label: "Alert", color: "#ef4444" },
  { key: "maintenance", label: "Maintenance", color: "#3b82f6" },
] as const;

export function DeviceHealthChart({
  snapshot,
  footer,
}: {
  snapshot: DeviceHealthSnapshot;
  footer?: ReactNode;
}) {
  const ready = useChartReady(`health-${snapshot.totalDevices}-${snapshot.statusCounts.offline}`);
  const { hidden, toggle } = useSeriesVisibility();
  const total = snapshot.totalDevices;

  const chartData = statusConfig
    .filter((status) => !hidden.has(status.key) && snapshot.statusCounts[status.key] > 0)
    .map((status) => ({
      name: status.label,
      value: snapshot.statusCounts[status.key],
      color: status.color,
    }));

  const legend = statusConfig.map((status) => ({
    key: status.key,
    label: status.label,
    color: status.color,
    count:
      total > 0
        ? `${snapshot.statusCounts[status.key]} · ${Math.round(
            (snapshot.statusCounts[status.key] / total) * 100,
          )}%`
        : "0",
  }));

  return (
    <ChartCard
      eyebrow="IoT device health"
      title="Current device health distribution"
      subtitle="Mutually exclusive states from the registered hardware inventory."
      ariaLabel="Device health distribution donut chart"
    >
      {total === 0 ? (
        <ChartEmpty
          title="No registered devices"
          description="Register a control panel to begin device health monitoring."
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
                        label={props.label ?? "Device health"}
                        valueSuffix=" devices"
                      />
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className={styles.donutCenter}>
                <strong>{total}</strong>
                <span>Monitored devices</span>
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
          {footer ? <div className={styles.chartFooter}>{footer}</div> : null}
        </>
      )}
    </ChartCard>
  );
}
