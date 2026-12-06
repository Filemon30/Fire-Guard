"use client";

import dynamic from "next/dynamic";
import { MapPinned, RefreshCw } from "lucide-react";
import type { MonitoringMapProps } from "@/components/maps/monitoring-map";
import styles from "./dashboard.module.css";

const MonitoringMap = dynamic(
  () =>
    import("@/components/maps/monitoring-map").then((module) => module.MonitoringMap),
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
        <small>
          <RefreshCw size={11} /> MapLibre · Geoapify / OpenStreetMap
        </small>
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
