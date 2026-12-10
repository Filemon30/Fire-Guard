import { useState } from "react";
import { Eye, X } from "lucide-react";
import { Pagination } from "@/components/tables/pagination";
import { EmptyState, SectionCard, StatusBadge } from "@/components/ui/admin-ui";
import type { Incident } from "@/features/incidents-reports/types";
import { formatPhtDateTime, INCIDENT_STATUS_LABELS, incidentStatusTone } from "@/utils/admin-format";
import admin from "@/styles/admin.module.css";
import { IconAction } from "../owner-ui";
import styles from "../../establishment-owners.module.css";

const PAGE_SIZE = 10;

export function IncidentBadge({ incident }: { incident: Incident }) {
  return <StatusBadge tone={incidentStatusTone(incident.status)}>{INCIDENT_STATUS_LABELS[incident.status]}</StatusBadge>;
}

export function IncidentHistory({ history, onOpen }: { history: Incident[]; onOpen: (id: string) => void }) {
  const [date, setDate] = useState("");
  const [page, setPage] = useState(0);
  const dayStart = Date.parse(`${date}T00:00:00+08:00`);
  const visible = date ? history.filter(({ detectedAt }) => {
    const timestamp = Date.parse(detectedAt);
    return timestamp >= dayStart && timestamp < dayStart + 86_400_000;
  }) : history;
  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const rows = visible.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);

  function changeDate(value: string) {
    setDate(value);
    setPage(0);
  }

  return (
    <SectionCard title="Incident History" bodyClassName={admin.tableCardBody}>
      <div className={styles.dateToolbar}>
        <label>Detection date (Philippine time)<input type="date" value={date} onChange={(event) => changeDate(event.target.value)} /></label>
        {date && <IconAction icon={X} label="Clear incident date" onClick={() => changeDate("")} />}
      </div>
      {date && <p className={styles.resultCount} role="status">{visible.length} of {history.length} incidents</p>}
      {rows.length ? <>
        <div className={admin.tableWrap} tabIndex={0} role="region" aria-label="Incident history table">
          <table className={admin.dataTable} aria-label="Incident history">
            <thead><tr><th scope="col">Incident ID</th><th scope="col">Incident Type</th><th scope="col">Floor</th><th scope="col">Room</th>
              <th scope="col">Date &amp; Time</th><th scope="col">Status</th><th scope="col">Actions</th></tr></thead>
            <tbody>{rows.map((incident) => (
              <tr key={incident.id}>
                <td><span className={styles.reference}>{incident.reference || incident.id}</span></td>
                <td>{incident.detectorType === "heat" ? "Heat Detector Activation" : "Smoke Detector Activation"}</td>
                <td>{incident.floor || "Unavailable"}</td>
                <td>{incident.room || "Unavailable"}</td>
                <td><time dateTime={incident.detectedAt}>{formatPhtDateTime(incident.detectedAt)}</time></td>
                <td><IncidentBadge incident={incident} /></td>
                <td><IconAction icon={Eye} label={`View Incident Details for ${incident.reference || incident.id}`}
                  onClick={() => onOpen(incident.id)} /></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
        <Pagination page={currentPage} pageCount={pageCount} onChange={setPage} total={visible.length} pageSize={PAGE_SIZE} />
      </> : <EmptyState title={date ? "No incidents on this date" : "No incident history"}
        description={date ? "Choose a different date to review other incidents." : "There are no incident records for this establishment."} />}
    </SectionCard>
  );
}
