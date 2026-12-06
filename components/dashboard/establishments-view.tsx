"use client";

import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  Building2,
  ChevronRight,
  Flame,
  MapPinned,
  Radio,
  Search,
  ShieldCheck,
  TriangleAlert,
  UsersRound,
  X,
} from "lucide-react";
import type { DashboardModule, DashboardState } from "@/types/dashboard";
import type {
  Barangay,
  EstablishmentMonitoringStatus,
  EstablishmentRuntime,
} from "@/types/establishment";
import { BARANGAY_OPTIONS } from "@/data/mock-establishments";
import {
  DEVICE_STATUS_LABELS,
  ESTABLISHMENT_STATUS_LABELS,
  formatPhtDateTime,
  formatRelativeTime,
} from "@/lib/dashboard-utils";
import {
  EmptyState,
  PageHeading,
  Pagination,
  SectionCard,
  StatusBadge,
} from "./dashboard-ui";
import type { DashboardActions } from "./actions";
import styles from "./dashboard.module.css";

const PAGE_SIZE = 8;

const STATUS_TONE: Record<EstablishmentMonitoringStatus, "success" | "warning" | "critical" | "offline"> = {
  normal: "success",
  warning: "warning",
  critical: "critical",
  offline: "offline",
};

export function EstablishmentsView({
  state,
  runtime,
  actions,
  onNavigate,
}: {
  state: DashboardState;
  runtime: EstablishmentRuntime[];
  actions: DashboardActions;
  onNavigate: (module: DashboardModule) => void;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | EstablishmentMonitoringStatus>("all");
  const [barangay, setBarangay] = useState<"all" | Barangay>("all");
  const [page, setPage] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return runtime.filter((establishment) => {
      if (status !== "all" && establishment.monitoringStatus !== status) return false;
      if (barangay !== "all" && establishment.barangay !== barangay) return false;
      if (!term) return true;
      return [
        establishment.name,
        establishment.owner,
        establishment.address,
        establishment.barangay,
        establishment.type,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term);
    });
  }, [barangay, query, runtime, status]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const visible = filtered.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);
  const selected = runtime.find((establishment) => establishment.id === selectedId) ?? null;
  const selectedDevices = selected
    ? state.devices.filter((device) => device.establishmentId === selected.id)
    : [];
  const selectedIncident = selected?.activeIncidentId
    ? state.incidents.find((incident) => incident.id === selected.activeIncidentId) ?? null
    : null;
  const counts = {
    normal: runtime.filter((item) => item.monitoringStatus === "normal").length,
    warning: runtime.filter((item) => item.monitoringStatus === "warning").length,
    critical: runtime.filter((item) => item.monitoringStatus === "critical").length,
    offline: runtime.filter((item) => item.monitoringStatus === "offline").length,
  };

  return (
    <div className={styles.viewStack}>
      <PageHeading
        eyebrow="Establishment registry"
        title="Monitored establishments"
        description="Registered buildings, owners, floor inventory, connected hardware, and current monitoring state across Valencia City."
        actions={
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={() => onNavigate("live-monitoring")}
          >
            <MapPinned size={13} /> View on map
          </button>
        }
      />

      <div className={styles.statStrip}>
        <div>
          <span>Total registered</span>
          <strong>{runtime.length}</strong>
          <small>10 barangays covered</small>
        </div>
        <div>
          <span>Monitoring normal</span>
          <strong>{counts.normal}</strong>
          <small>All devices reporting</small>
        </div>
        <div>
          <span>Needs attention</span>
          <strong>{counts.warning}</strong>
          <small>Warnings or pending alerts</small>
        </div>
        <div>
          <span>Incident / offline</span>
          <strong>{counts.critical + counts.offline}</strong>
          <small>
            {counts.critical} incident · {counts.offline} offline
          </small>
        </div>
      </div>

      <SectionCard
        title="Establishment directory"
        subtitle={`${filtered.length} of ${runtime.length} records match the current filters.`}
        eyebrow="Registry"
        bodyClassName={styles.tableCardBody}
        action={
          <StatusBadge tone={counts.critical > 0 ? "critical" : "success"} dot={counts.critical > 0}>
            {counts.critical > 0 ? "Active incident" : "No active fire"}
          </StatusBadge>
        }
      >
        <div className={styles.tableToolbar}>
          <label className={styles.searchControl}>
            <Search size={13} />
            <input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(0);
              }}
              placeholder="Search establishments, owners, addresses…"
              aria-label="Search establishments"
            />
            {query ? (
              <button type="button" onClick={() => setQuery("")} aria-label="Clear search">
                <X size={11} />
              </button>
            ) : null}
          </label>
          <label className={styles.selectControl}>
            <span>Status</span>
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as "all" | EstablishmentMonitoringStatus);
                setPage(0);
              }}
            >
              <option value="all">All statuses</option>
              <option value="normal">Monitoring normal</option>
              <option value="warning">Needs attention</option>
              <option value="critical">Fire incident</option>
              <option value="offline">Panel offline</option>
            </select>
          </label>
          <label className={styles.selectControl}>
            <span>Barangay</span>
            <select
              value={barangay}
              onChange={(event) => {
                setBarangay(event.target.value as "all" | Barangay);
                setPage(0);
              }}
            >
              <option value="all">All barangays</option>
              {BARANGAY_OPTIONS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
        </div>

        {visible.length === 0 ? (
          <EmptyState
            title="No establishments found"
            description="No records match the selected search and filters. Clear the filters to see the full registry."
          />
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.dataTable}>
              <thead>
                <tr>
                  <th>Establishment</th>
                  <th>Barangay</th>
                  <th>Monitoring</th>
                  <th>Panel</th>
                  <th>Detectors</th>
                  <th>Last heartbeat</th>
                  <th aria-label="Open" />
                </tr>
              </thead>
              <tbody>
                {visible.map((establishment) => {
                  const panel = state.devices.find(
                    (device) =>
                      device.kind === "control-panel" &&
                      device.establishmentId === establishment.id,
                  );
                  return (
                    <tr key={establishment.id}>
                      <td>
                        <button
                          type="button"
                          className={styles.tableEntity}
                          onClick={() => setSelectedId(establishment.id)}
                        >
                          <span className={styles.entityIcon}>
                            <Building2 size={14} />
                          </span>
                          <span>
                            <strong>{establishment.name}</strong>
                            <small>
                              {establishment.type} · {establishment.owner}
                            </small>
                          </span>
                        </button>
                      </td>
                      <td>{establishment.barangay}</td>
                      <td>
                        <StatusBadge
                          tone={STATUS_TONE[establishment.monitoringStatus]}
                          pulse={establishment.monitoringStatus === "critical"}
                        >
                          {ESTABLISHMENT_STATUS_LABELS[establishment.monitoringStatus]}
                        </StatusBadge>
                      </td>
                      <td>
                        <span className={styles.cellMeta}>
                          <Radio size={10} />{" "}
                          {panel ? DEVICE_STATUS_LABELS[panel.status] : "Unregistered"}
                        </span>
                      </td>
                      <td>
                        {establishment.smokeDetectors} smoke · {establishment.heatDetectors} heat
                      </td>
                      <td>
                        <span className={styles.cellMeta}>
                          {establishment.lastHeartbeat
                            ? formatRelativeTime(establishment.lastHeartbeat)
                            : "Unavailable"}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className={styles.btnIcon}
                          onClick={() => setSelectedId(establishment.id)}
                          aria-label={`Open ${establishment.name}`}
                        >
                          <ChevronRight size={13} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          page={currentPage}
          pageCount={pageCount}
          onChange={setPage}
          total={filtered.length}
          pageSize={PAGE_SIZE}
        />
      </SectionCard>

      {selected ? (
        <div
          className={styles.drawerOverlay}
          role="presentation"
          onMouseDown={() => setSelectedId(null)}
        >
          <aside
            className={styles.drawer}
            role="dialog"
            aria-modal="true"
            aria-labelledby="establishment-drawer-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <header className={styles.drawerHeader}>
              <div>
                <span className={styles.drawerEyebrow}>
                  <Building2 size={12} /> Establishment record
                </span>
                <h2 id="establishment-drawer-title">{selected.name}</h2>
                <p>
                  {selected.type} · {selected.barangay}
                </p>
              </div>
              <button
                type="button"
                className={styles.iconButton}
                onClick={() => setSelectedId(null)}
                aria-label="Close establishment details"
              >
                <X size={16} />
              </button>
            </header>
            <div className={styles.drawerScroll}>
              <div className={styles.drawerBadgeRow}>
                <StatusBadge tone={STATUS_TONE[selected.monitoringStatus]} pulse={selected.monitoringStatus === "critical"}>
                  {ESTABLISHMENT_STATUS_LABELS[selected.monitoringStatus]}
                </StatusBadge>
                <StatusBadge tone={selected.statusNote.includes("offline") ? "offline" : "neutral"} dot={false}>
                  {selected.panels} panel{selected.panels === 1 ? "" : "s"}
                </StatusBadge>
                <StatusBadge tone="info" dot={false}>
                  {selected.floors.length} floor{selected.floors.length === 1 ? "" : "s"}
                </StatusBadge>
              </div>

              <div className={styles.incidentLocation}>
                <MapPinned size={14} />
                <div>
                  <strong>{selected.address}</strong>
                  <span>
                    {selected.barangay} · Valencia City, Bukidnon ·{" "}
                    {selected.latitude.toFixed(5)}, {selected.longitude.toFixed(5)}
                  </span>
                </div>
              </div>

              <section className={styles.drawerSection}>
                <h3>Registry details</h3>
                <div className={styles.detailGrid}>
                  <div>
                    <span>Owner</span>
                    <strong>{selected.owner}</strong>
                  </div>
                  <div>
                    <span>Contact</span>
                    <strong>{selected.contactNumber}</strong>
                  </div>
                  <div>
                    <span>Registered</span>
                    <strong>{formatPhtDateTime(selected.registeredAt)}</strong>
                  </div>
                  <div>
                    <span>Last heartbeat</span>
                    <strong>
                      {selected.lastHeartbeat
                        ? formatPhtDateTime(selected.lastHeartbeat)
                        : "Unavailable"}
                    </strong>
                  </div>
                  <div>
                    <span>Smoke detectors</span>
                    <strong>{selected.smokeDetectors}</strong>
                  </div>
                  <div>
                    <span>Heat detectors</span>
                    <strong>{selected.heatDetectors}</strong>
                  </div>
                  <div className={styles.detailWide}>
                    <span>Monitoring note</span>
                    <strong>{selected.statusNote}</strong>
                  </div>
                </div>
              </section>

              {selectedIncident ? (
                <button
                  type="button"
                  className={styles.incidentCallout}
                  onClick={() => actions.onOpenIncident(selectedIncident.id)}
                >
                  <Flame size={15} />
                  <span>
                    <strong>{selectedIncident.reference}</strong>
                    <small>
                      {selectedIncident.detectorLabel} · {formatRelativeTime(selectedIncident.detectedAt)}
                    </small>
                  </span>
                  <ArrowUpRight size={13} />
                </button>
              ) : null}

              <section className={styles.drawerSection}>
                <h3>Floor and room inventory</h3>
                <div className={styles.floorList}>
                  {selected.floors.map((floor) => (
                    <div key={floor.id}>
                      <strong>{floor.label}</strong>
                      <span>
                        {floor.rooms.length} rooms · {floor.rooms.map((room) => room.number).join(", ")}
                      </span>
                      <small>{floor.rooms[0]?.zone ?? "Zone unavailable"}</small>
                    </div>
                  ))}
                </div>
              </section>

              <section className={styles.drawerSection}>
                <h3>Connected devices</h3>
                <div className={styles.deviceMiniList}>
                  {selectedDevices.map((device) => (
                    <div key={device.id}>
                      <span className={styles.deviceMiniIcon}>
                        <Radio size={12} />
                      </span>
                      <span>
                        <strong>{device.label}</strong>
                        <small>{device.zone} · {device.model}</small>
                      </span>
                      <StatusBadge
                        tone={
                          device.status === "online"
                            ? "success"
                            : device.status === "offline"
                              ? "offline"
                              : device.status === "alert"
                                ? "critical"
                                : "warning"
                        }
                        dot={false}
                      >
                        {DEVICE_STATUS_LABELS[device.status]}
                      </StatusBadge>
                    </div>
                  ))}
                </div>
              </section>

              <p className={styles.simulationNotice}>
                <ShieldCheck size={13} />
                <span>
                  Registration and telemetry are simulated. This console does not
                  control alarms, sounders, or sprinkler hardware.
                </span>
              </p>
            </div>
            <footer className={styles.drawerFooter}>
              <button
                type="button"
                className={styles.btnPrimary}
                onClick={() => onNavigate("live-monitoring")}
              >
                <MapPinned size={13} /> View on map
              </button>
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={() => onNavigate("control-panels")}
              >
                <Radio size={13} /> View devices
              </button>
              {selectedIncident ? (
                <button
                  type="button"
                  className={styles.btnSecondary}
                  onClick={() => actions.onOpenIncident(selectedIncident.id)}
                >
                  <Flame size={13} /> Open incident
                </button>
              ) : null}
            </footer>
          </aside>
        </div>
      ) : null}

      <div className={styles.infoStrip}>
        <UsersRound size={14} />
        <span>
          Owned and operated records are fictional. Coordinates are positioned
          within the verified barangays of Valencia City, Bukidnon.
        </span>
        <span className={styles.infoStripMeta}>
          <TriangleAlert size={12} /> Simulation registry
        </span>
      </div>
    </div>
  );
}
