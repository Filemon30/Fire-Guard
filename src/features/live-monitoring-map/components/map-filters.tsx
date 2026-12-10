import type { Dispatch, SetStateAction } from "react";
import type { MapMarker, StatusFilter } from "../types";
import { markerStatusCategory } from "../utils/map-utils";
import styles from "./monitoring-map.module.css";

const statusLabels: { value: StatusFilter; label: string; tone: string }[] = [
  { value: "active-incidents", label: "Active fire incidents", tone: "critical" },
  { value: "warning", label: "Warning", tone: "warning" },
  { value: "normal", label: "Normal", tone: "normal" },
];

export function MapFilters({
  statusFilters,
  setStatusFilters,
  markers,
}: {
  statusFilters: Record<StatusFilter, boolean>;
  setStatusFilters: Dispatch<SetStateAction<Record<StatusFilter, boolean>>>;
  markers: MapMarker[];
}) {
  return (
    <section className={styles.filtersBar} aria-label="Map filters">
      <div className={styles.filterGroup}>
        <span className={styles.filterGroupTitle}>Marker status</span>
        <div className={styles.checkboxList}>
          {statusLabels.map(({ value, label, tone }) => (
            <div className={styles.layerRow} key={value}>
              <label>
                <input
                  type="checkbox"
                  checked={statusFilters[value]}
                  onChange={(event) =>
                    setStatusFilters((current) => ({
                      ...current,
                      [value]: event.target.checked,
                    }))
                  }
                />
                <i className={styles.legendDot} data-tone={tone} /> {label}
              </label>
              <span className={styles.layerCount}>
                {markers.filter((marker) => markerStatusCategory(marker) === value).length}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
