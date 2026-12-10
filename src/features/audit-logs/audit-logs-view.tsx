"use client";

import { useAdminConsole } from "@/providers/admin-context";
import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock3,
  Filter,
  Search,
  ShieldAlert,
  ScrollText,
  TriangleAlert,
  X,
} from "lucide-react";
import type { ActivityEvent } from "./types";
import { startOfPhtDay } from "@/utils/admin-format";
import { Pagination } from "@/components/tables/pagination";
import { EmptyState, PageHeading, SectionCard, StatusBadge } from "@/components/ui/admin-ui";
import styles from "@/styles/admin.module.css";

import { AuditLogTable } from "./components/audit-log-table";

import { GROUP_LABELS, KIND_GROUPS, type AuditGroup } from "./utils/activity-display";

const PAGE_SIZE = 12;

function withinPeriod(activity: ActivityEvent, period: "all" | "today" | "week") {
  if (period === "all") return true;
  const created = new Date(activity.createdAt).getTime();
  if (period === "today") {
    return created >= startOfPhtDay(new Date()).getTime();
  }
  return Date.now() - created <= 1000 * 60 * 60 * 24 * 7;
}

export function AuditLogsView() {
  const { state, actions: { onOpenIncident } } = useAdminConsole();
  const [group, setGroup] = useState<"all" | AuditGroup>("all");
  const [period, setPeriod] = useState<"all" | "today" | "week">("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return state.activities.filter((activity) => {
      if (group !== "all" && KIND_GROUPS[activity.kind] !== group) return false;
      if (!withinPeriod(activity, period)) return false;
      if (!term) return true;
      return [
        activity.title,
        activity.description,
        activity.establishmentName ?? "",
        activity.kind.replaceAll("-", " "),
      ]
        .join(" ")
        .toLowerCase()
        .includes(term);
    });
  }, [group, period, query, state.activities]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const visible = filtered.slice(
    currentPage * PAGE_SIZE,
    (currentPage + 1) * PAGE_SIZE,
  );

  const groupCounts = useMemo(() => {
    const counts: Record<AuditGroup, number> = {
      incident: 0,
      dispatch: 0,
      device: 0,
      registry: 0,
    };
    state.activities.forEach((activity) => {
      counts[KIND_GROUPS[activity.kind]] += 1;
    });
    return counts;
  }, [state.activities]);

  const todayCount = state.activities.filter((activity) =>
    withinPeriod(activity, "today"),
  ).length;
  const warningCount = state.activities.filter(
    (activity) => activity.tone === "warning" || activity.tone === "critical",
  ).length;
  const involvedEstablishments = new Set(
    state.activities
      .map((activity) => activity.establishmentId)
      .filter((id): id is string => Boolean(id)),
  ).size;

  return (
    <div className={styles.viewStack}>
      <PageHeading
        eyebrow="System activity"
        title="Audit logs"
        description="Chronological record of simulated alerts, verification decisions, dispatch actions, device heartbeats, and monitoring changes across the dashboard."
        actions={
          <StatusBadge tone="info" dot={false}>
            <Clock3 size={12} /> PHT timestamps
          </StatusBadge>
        }
      />

      <div className={styles.statStrip}>
        <div>
          <span>Total events</span>
          <strong>{state.activities.length}</strong>
          <small>Retained local record</small>
        </div>
        <div>
          <span>Recorded today</span>
          <strong>{todayCount}</strong>
          <small>Since 12:00 a.m. PHT</small>
        </div>
        <div>
          <span>Warning or critical</span>
          <strong>{warningCount}</strong>
          <small>Events needing review</small>
        </div>
        <div>
          <span>Establishments referenced</span>
          <strong>{involvedEstablishments}</strong>
          <small>Out of {state.establishments.length} registered</small>
        </div>
      </div>

      <SectionCard
        title="Activity history"
        subtitle={`${filtered.length} of ${state.activities.length} records match the selected filters.`}
        eyebrow="Audit trail"
        bodyClassName={styles.tableCardBody}
        action={
          <span className={styles.cardCounter}>
            <ScrollText size={12} /> {state.activities.length} events
          </span>
        }
      >
        <div className={styles.auditFilterBar}>
          <div className={styles.auditTabs} role="group" aria-label="Audit event group">
            <button
              type="button"
              data-active={group === "all"}
              onClick={() => {
                setGroup("all");
                setPage(0);
              }}
            >
              All <span>{state.activities.length}</span>
            </button>
            {(Object.keys(GROUP_LABELS) as AuditGroup[]).map((item) => (
              <button
                type="button"
                key={item}
                data-active={group === item}
                onClick={() => {
                  setGroup(item);
                  setPage(0);
                }}
              >
                {GROUP_LABELS[item]} <span>{groupCounts[item]}</span>
              </button>
            ))}
          </div>
          <div className={styles.tableToolbar}>
            <label className={styles.searchControl}>
              <Search size={13} />
              <input
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(0);
                }}
                placeholder="Search event descriptions, establishments…"
                aria-label="Search audit logs"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear audit search"
                >
                  <X size={11} />
                </button>
              ) : null}
            </label>
            <label className={styles.selectControl}>
              <span>
                <Filter size={11} /> Period
              </span>
              <select
                value={period}
                onChange={(event) => {
                  setPeriod(event.target.value as "all" | "today" | "week");
                  setPage(0);
                }}
              >
                <option value="all">All recorded time</option>
                <option value="today">Today (PHT)</option>
                <option value="week">Last 7 days</option>
              </select>
            </label>
          </div>
        </div>

        {visible.length === 0 ? (
          <EmptyState
            title="No audit records found"
            description="No activity events match the selected group, period, and search term."
          />
        ) : (
          <AuditLogTable records={visible} onOpenIncident={onOpenIncident} />
        )}

        <Pagination
          page={currentPage}
          pageCount={pageCount}
          onChange={setPage}
          total={filtered.length}
          pageSize={PAGE_SIZE}
        />
      </SectionCard>

      <div className={styles.overviewSplit}>
        <SectionCard
          title="Record retention"
          subtitle="How this local audit trail behaves."
          eyebrow="Data policy"
        >
          <div className={styles.guidanceBlock}>
            <p>
              Audit records are generated by simulated dashboard actions and stored in
              this browser only. Resetting the simulation replaces the activity trail
              with the seeded demonstration records.
            </p>
            <p>
              Notifications and read states are stored separately from activities.
              Marking a notification read does not alter the corresponding audit event.
            </p>
            <div className={styles.disclaimerInline}>
              <CheckCircle2 size={13} />
              <span>Timestamps are rendered in Philippine Standard Time.</span>
            </div>
          </div>
        </SectionCard>

        <SectionCard
          title="Simulation boundary"
          subtitle="What an audit entry does not represent."
          eyebrow="Important"
        >
          <div className={styles.guidanceBlock}>
            <p>
              An activity entry confirms a simulated dashboard action only. It does not
              prove that an alarm sounded, a sprinkler activated, a message was sent, or
              a real responder moved.
            </p>
            <div className={styles.disclaimerInline}>
              <TriangleAlert size={13} />
              <span>
                For an actual emergency, contact local emergency services immediately.
              </span>
            </div>
          </div>
        </SectionCard>
      </div>

      <div className={styles.infoStrip}>
        <ShieldAlert size={14} />
        <span>
          This audit trail is part of a frontend demonstration. No records are sent to a
          server and no external agency receives these events.
        </span>
        <span className={styles.infoStripMeta}>
          <ScrollText size={12} /> Local browser storage
        </span>
      </div>
    </div>
  );
}
