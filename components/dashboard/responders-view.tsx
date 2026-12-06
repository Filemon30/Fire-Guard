"use client";

import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  Flame,
  Phone,
  Search,
  ShieldCheck,
  Siren,
  Truck,
  UsersRound,
  X,
} from "lucide-react";
import type { DashboardState } from "@/types/dashboard";
import type { ResponderStatus } from "@/types/responder";
import {
  RESPONDER_STATUS_LABELS,
  formatRelativeTime,
} from "@/lib/dashboard-utils";
import { getResponderOverview } from "@/services/dashboard.service";
import {
  EmptyState,
  PageHeading,
  Pagination,
  SectionCard,
  StatusBadge,
} from "./dashboard-ui";
import type { DashboardActions } from "./actions";
import styles from "./dashboard.module.css";

const PAGE_SIZE = 10;

const STATUS_TONE: Record<ResponderStatus, "success" | "warning" | "critical" | "info" | "offline"> = {
  available: "success",
  dispatched: "warning",
  responding: "warning",
  "on-scene": "critical",
  "on-duty": "info",
  "off-duty": "offline",
};

const STATUS_FILTERS: Array<{ value: "all" | ResponderStatus; label: string }> = [
  { value: "all", label: "All statuses" },
  { value: "available", label: "Available" },
  { value: "on-duty", label: "On duty" },
  { value: "dispatched", label: "Dispatched" },
  { value: "responding", label: "Responding" },
  { value: "on-scene", label: "On scene" },
  { value: "off-duty", label: "Off duty" },
];

export function RespondersView({
  state,
  actions,
}: {
  state: DashboardState;
  actions: DashboardActions;
}) {
  const overview = getResponderOverview(state);
  const teams = useMemo(
    () => Array.from(new Set(state.responders.map((responder) => responder.team))).sort(),
    [state.responders],
  );
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | ResponderStatus>("all");
  const [team, setTeam] = useState("all");
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return state.responders.filter((responder) => {
      if (status !== "all" && responder.status !== status) return false;
      if (team !== "all" && responder.team !== team) return false;
      if (!term) return true;
      return [
        responder.name,
        responder.rank,
        responder.role,
        responder.team,
        responder.shift,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term);
    });
  }, [query, state.responders, status, team]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const visible = filtered.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);

  return (
    <div className={styles.viewStack}>
      <PageHeading
        eyebrow="Responder roster"
        title="Fire responders and officers"
        description="BFP Valencia City personnel, duty availability, current assignments, and simulated dispatch readiness."
        actions={
          <StatusBadge tone="info" dot={false}>
            <ShieldCheck size={12} /> Simulated roster
          </StatusBadge>
        }
      />

      <div className={styles.statStrip}>
        <div>
          <span>Total personnel</span>
          <strong>{overview.total}</strong>
          <small>{overview.onDuty} on duty</small>
        </div>
        <div>
          <span>Available</span>
          <strong>{overview.available}</strong>
          <small>Ready for assignment</small>
        </div>
        <div>
          <span>Deployed</span>
          <strong>{overview.dispatched + overview.responding + overview.onScene}</strong>
          <small>
            {overview.dispatched} dispatched · {overview.responding} responding
          </small>
        </div>
        <div>
          <span>On scene</span>
          <strong>{overview.onScene}</strong>
          <small>{overview.offDuty} off duty</small>
        </div>
      </div>

      <div className={styles.responderStatCards}>
        <div>
          <span className={styles.responderStatIcon} data-tone="success">
            <CheckCircle2 size={16} />
          </span>
          <div>
            <strong>{overview.available}</strong>
            <span>Available now</span>
          </div>
        </div>
        <div>
          <span className={styles.responderStatIcon} data-tone="warning">
            <Truck size={16} />
          </span>
          <div>
            <strong>{overview.dispatched + overview.responding}</strong>
            <span>En route or dispatched</span>
          </div>
        </div>
        <div>
          <span className={styles.responderStatIcon} data-tone="critical">
            <Flame size={16} />
          </span>
          <div>
            <strong>{overview.onScene}</strong>
            <span>On scene</span>
          </div>
        </div>
        <div>
          <span className={styles.responderStatIcon} data-tone="info">
            <Siren size={16} />
          </span>
          <div>
            <strong>{overview.pendingBackupRequests}</strong>
            <span>Backup requests</span>
          </div>
        </div>
      </div>

      <SectionCard
        title="Personnel roster"
        subtitle={`${filtered.length} of ${overview.total} responders match the current filters.`}
        eyebrow="BFP Valencia City"
        bodyClassName={styles.tableCardBody}
        action={
          <span className={styles.cardCounter}>
            <UsersRound size={12} /> {teams.length} teams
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
              placeholder="Search responders, ranks, roles, teams…"
              aria-label="Search responders"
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
                setStatus(event.target.value as "all" | ResponderStatus);
                setPage(0);
              }}
            >
              {STATUS_FILTERS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <label className={styles.selectControl}>
            <span>Team</span>
            <select
              value={team}
              onChange={(event) => {
                setTeam(event.target.value);
                setPage(0);
              }}
            >
              <option value="all">All teams</option>
              {teams.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
        </div>

        {visible.length === 0 ? (
          <EmptyState
            title="No responders found"
            description="No personnel match the selected search, status, and team filters."
          />
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.dataTable}>
              <thead>
                <tr>
                  <th>Responder</th>
                  <th>Team / role</th>
                  <th>Status</th>
                  <th>Shift</th>
                  <th>Assignment</th>
                  <th>Contact</th>
                  <th aria-label="Open incident" />
                </tr>
              </thead>
              <tbody>
                {visible.map((responder) => {
                  const incident = responder.assignedIncidentId
                    ? state.incidents.find((item) => item.id === responder.assignedIncidentId)
                    : null;
                  return (
                    <tr key={responder.id}>
                      <td>
                        <div className={styles.personCell}>
                          <span className={styles.responderAvatar}>{responder.rank.slice(0, 2)}</span>
                          <span>
                            <strong>{responder.name}</strong>
                            <small>{responder.rank} · {responder.role}</small>
                          </span>
                        </div>
                      </td>
                      <td>{responder.team}</td>
                      <td>
                        <StatusBadge tone={STATUS_TONE[responder.status]} pulse={responder.status === "on-scene"}>
                          {RESPONDER_STATUS_LABELS[responder.status]}
                        </StatusBadge>
                      </td>
                      <td>
                        <span className={styles.cellMeta}>
                          <Clock3 size={10} /> {responder.shift}
                        </span>
                      </td>
                      <td>
                        {incident ? (
                          <button
                            type="button"
                            className={styles.tableLink}
                            onClick={() => actions.onOpenIncident(incident.id)}
                          >
                            <strong>{incident.reference}</strong>
                            <span>{incident.establishmentName}</span>
                          </button>
                        ) : (
                          <span className={styles.mutedCell}>No active assignment</span>
                        )}
                      </td>
                      <td>
                        <span className={styles.cellMeta}>
                          <Phone size={10} /> {responder.contactNumber}
                        </span>
                      </td>
                      <td>
                        {incident ? (
                          <button
                            type="button"
                            className={styles.btnIcon}
                            onClick={() => actions.onOpenIncident(incident.id)}
                            aria-label={`Open ${incident.reference}`}
                          >
                            <ArrowUpRight size={12} />
                          </button>
                        ) : null}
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
        <UsersRound size={14} />
        <span>
          Personnel records, shifts, contact details, and availability are fictional
          mock data for interface demonstration. No real responder is dispatched.
        </span>
        <span className={styles.infoStripMeta}>
          <Clock3 size={12} /> Shift A · 08:00–20:00 PHT
        </span>
      </div>

      <div className={styles.compactFootnote}>
        Last roster update {formatRelativeTime(state.initializedAt)} · Simulated BFP
        Valencia City station roster
      </div>
    </div>
  );
}
