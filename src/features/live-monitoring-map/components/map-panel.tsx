import dynamic from "next/dynamic";
import { MapPinned } from "lucide-react";
import type { MonitoringMapProps } from "../types";
import styles from "@/styles/admin.module.css";

const MonitoringMap = dynamic(
  () =>
    import("./monitoring-map").then((module) => module.MonitoringMap),
  {
    ssr: false,
    loading: () => (
      <div className={styles.mapSkeleton} aria-hidden="true">
        <span className={styles.mapSkeletonIcon}>
          <MapPinned size={22} />
        </span>
        <strong>Preparing the Valencia City map</strong>
        <p>Loading the operational geospatial layer and simulated markers.</p>
        <span className={styles.mapSkeletonBar}>
          <i />
        </span>
      </div>
    ),
  },
);

export function MapPanel(props: MonitoringMapProps) {
  return (
    <div className={styles.mapPanel}>
      <MonitoringMap {...props} />
    </div>
  );
}
