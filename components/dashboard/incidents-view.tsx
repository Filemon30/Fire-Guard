"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronRight,
  Flame,
  MapPin,
  Route,
  Search,
  ShieldAlert,
  Timer,
  TriangleAlert,
  UsersRound,
  X,
} from "lucide-react";
import type { DashboardModule, DashboardState } from "@/types/dashboard";
import type { Incident, IncidentStatus } from "@/types/incident";
import { isIncidentActive } from "@/types/incident";
import {
  INCIDENT_STATUS_LABELS,
  formatDurationBetween,
  formatPhtDateTime,
  incidentStatusTone,
  phtParts,
} from "@/lib/dashboard-utils";
import { getAvailableYears } from "@/services/analytics.service";
import { getActiveIncidents } from "@/services/dashboard.service";
import { IncidentQueue } from "./incident-view";
import {
  EmptyState,
  PageHeading,
  Pagination,
  SectionCard,
  StatusBadge,
} from "./dashboard-ui";
import type { DashboardActions } from "./actions";
import styles from "./dashboard.module.css";

const PAGE_SIZE = 12;

type StatusFilter = "all" | "active" | "resolved" | "false-alarm" | "cancelled";

function toneForStatus(status: IncidentStatus) {
  const tone = incidentStatusTone(status);
  if (tone === "success") return "success" as const;
  if (tone === "neutral") return "neutral" as const;
  if (tone === "warning") return "warning" as const;
  if (tone === "info") return "info" as const;
  return "critical" as const;
}

function matchesStatus(incident: Incident, filter: StatusFilter) {
  if (filter === "all") return true;
  if (filter === "active") return isIncidentActive(incident.status);
  if (filter === "resolved") return incident.status === "resolved";
  if (filter === "false-alarm") return incident.status === "false-alarm";
  return incident.status === "cancelled";
}

export function IncidentsView({
  state,
  actions,
  onNavigate,
}: {
  state: DashboardState;
  actions: DashboardActions;
  onNavigate: (module: DashboardModule) => void;
}) {
  const activeIncidents = getActiveIncidents(state);
  const years = getAvailableYears(state.incidents);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [year, setYear] = useState<"all" | number>(years[0] ?? phtParts(new Date()).year);
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return state.incidents.filter((incident) => {
      if (!matchesStatus(incident, statusFilter)) return false;
      if (year !== "all" && phtParts(incident.detectedAt).year !== year) return false;
      if (!term) return true;
      return [
        incident.reference,
        incident.establishmentName,
        incident.barangay,
        incident.detectorLabel,
        incident.status,
        incident.outcome,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term);
    });
  }, [query, state.incidents, statusFilter, year]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const visible = filtered.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);
  const resolved = state.incidents.filter((incident) => incident.status === "resolved");
  const falseAlarms = state.incidents.filter((incident) => incident.status === "false-alarm");
  const thisYear = phtParts(new Date()).year;
  const resolvedThisYear = resolved.filter(
    (incident) => phtParts(incident.detectedAt).year === thisYear,
  );

  return (
    <div className={styles.viewStack}>
      <PageHeading
        eyebrow="Incident records"
        title="Active incidents and historical reports"
        description="Full incident detail, verification state, responder assignment, response timeline, and resolution history. All emergency records are simulated."
        actions={
          <>
            <StatusBadge tone={activeIncidents.length > 0 ? "critical" : "success"} dot pulse={activeIncidents.length > 0}>
              {activeIncidents.length} active
            </StatusBadge>
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={() => onNavigate("live-monitoring")}
            >
              <MapPin size={13} /> Map view
            </button>
          </>
        }
      />

      <div className={styles.statStrip}>
        <div>
          <span>Active records</span>
          <strong>{activeIncidents.length}</strong>
          <small>
            {activeIncidents.filter((incident) => incident.status === "pending-verification").length}{" "}
            pending verification
          </small>
        </div>
        <div>
          <span>Resolved this year</span>
          <strong>{resolvedThisYear.length}</strong>
          <small>{resolved.length} all-time resolved</small>
        </div>
        <div>
          <span>False alarms</span>
          <strong>{falseAlarms.length}</strong>
          <small>Verified false activations</small>
        </div>
        <div>
          <span>Reporting years</span>
          <strong>{years.length}</strong>
          <small>{years.join(" · ")}</small>
        </div>
      </div>

      <SectionCard
        title="Active incident queue"
        subtitle="Open records requiring verification, dispatch, response progress, or resolution."
        eyebrow="Response queue"
        action={<StatusBadge tone={activeIncidents.length > 0 ? "critical" : "success"}>{activeIncidents.length} open</StatusBadge>}
      >
        <IncidentQueue
          incidents={activeIncidents}
          state={state}
          actions={actions}
          emptyDescription="No open incidents are recorded in the monitoring area."
        />
      </SectionCard>

      <SectionCard
        title="Incident history"
        subtitle={`${filtered.length} records match the selected year, status, and search.`}
        eyebrow="Records"
        bodyClassName={styles.tableCardBody}
        action={
          <span className={styles.cardCounter}>
            <CheckCircle2 size={12} /> {filtered.filter((incident) => incident.status === "resolved").length} resolved
          </span>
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
              placeholder="Search references, establishments, barangays…"
              aria-label="Search incident history"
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
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value as StatusFilter);
                setPage(0);
              }}
            >
              <option value="all">All outcomes</option>
              <option value="active">Active only</option>
              <option value="resolved">Resolved</option>
              <option value="false-alarm">False alarms</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </label>
          <label className={styles.selectControl}>
            <span>Year</span>
            <select
              value={year}
              onChange={(event) => {
                setYear(event.target.value === "all" ? "all" : Number(event.target.value));
                setPage(0);
              }}
            >
              <option value="all">All years</option>
              {years.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
        </div>

        {visible.length === 0 ? (
          <EmptyState
            title="No incident records found"
            description="No incident records match the selected year, outcome, and search term."
          />
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.dataTable}>
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Establishment</th>
                  <th>Detected</th>
                  <th>Status</th>
                  <th>Responders</th>
                  <th>Duration</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {visible.map((incident) => {
                  const active = isIncidentActive(incident.status);
                  const assigned = incident.assignedResponderIds.length;
                  return (
                    <tr key={incident.id}>
                      <td>
                        <button
                          type="button"
                          className={styles.tableLink}
                          onClick={() => actions.onOpenIncident(incident.id)}
                        >
                          <strong>{incident.reference}</strong>
                          <span>{incident.barangay}</span>
                        </button>
                      </td>
                      <td>
                        <span className={styles.cellStack}>
                          <strong>{incident.establishmentName}</strong>
                          <small>{incident.detectorLabel}</small>
                        </span>
                      </td>
                      <td>
                        <span className={styles.cellMeta}>
                          <Timer size={10} /> {formatPhtDateTime(incident.detectedAt)}
                        </span>
                      </td>
                      <td>
                        <StatusBadge tone={toneForStatus(incident.status)} pulse={active}>
                          {INCIDENT_STATUS_LABELS[incident.status]}
                        </StatusBadge>
                      </td>
                      <td>
                        <span className={styles.cellMeta}>
                          <UsersRound size={10} /> {assigned > 0 ? `${assigned} assigned` : "Unassigned"}
                        </span>
                      </td>
                      <td>
                        {incident.resolvedAt
                          ? formatDurationBetween(incident.detectedAt, incident.resolvedAt)
                          : active
                            ? formatDurationBetween(incident.detectedAt, new Date())
                            : "—"}
                      </td>
                      <td>
                        <div className={styles.rowActions}>
                          <button
                            type="button"
                            className={styles.btnIcon}
                            onClick={() => actions.onOpenIncident(incident.id)}
                            aria-label={`Open ${incident.reference}`}
                          >
                            <ChevronRight size={13} />
                          </button>
                          {active ? (
                            <button
                              type="button"
                              className={styles.btnIcon}
                              onClick={() => actions.onRoute(incident.id)}
                              aria-label={`Route to ${incident.establishmentName}`}
                            >
                              <Route size={12} />
                            </button>
                          ) : null}
                        </div>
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

      <div className={styles.infoStrip}>
        <ShieldAlert size={14} />
        <span>
          Incident statuses, timelines, responder assignments, and resolutions are
          simulated for this demonstration. No real emergency has occurred and no
          agency has been contacted.
        </span>
        <span className={styles.infoStripMeta}>
          <Flame size={12} /> Valencia City monitoring area
        </span>
      </div>

      <div className={styles.compactFootnote}>
        <TriangleAlert size={12} /> Historical records are generated from mock data;
        totals may not match live-fire statistics.
      </div>
    </div>
  );
}
