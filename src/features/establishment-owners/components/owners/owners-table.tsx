import { useMemo, useState } from "react";
import { Building2, Search, X } from "lucide-react";
import { Pagination } from "@/components/tables/pagination";
import { EmptyState, SectionCard } from "@/components/ui/admin-ui";
import {
  INSTALLATION_COMPLETION_LABELS,
} from "@/features/establishments/registration-options";
import type { InstallationCompletionStatus } from "@/features/establishments/types";
import { formatNumber } from "@/utils/admin-format";
import admin from "@/styles/admin.module.css";
import { getRegisteredEstablishmentsPath } from "../../navigation";
import {
  OWNER_SORT_LABELS,
  ownerColumns,
  ownerControlPanelCount,
  ownerInstallationStatus,
  searchOwners,
  sortOwnerDirectory,
  type OwnerDirectoryRecord,
  type OwnerSort,
} from "../../services/owners";
import styles from "../../establishment-owners.module.css";
import { IconAction, InstallationStatusBadge } from "../owner-ui";

const PAGE_SIZE = 10;
type StatusFilter = "all" | InstallationCompletionStatus;
const statusOptions = Object.entries(INSTALLATION_COMPLETION_LABELS) as [
  InstallationCompletionStatus,
  string,
][];

export function OwnersTable({ owners }: { owners: OwnerDirectoryRecord[] }) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sort, setSort] = useState<OwnerSort>("name");
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    const matching = searchOwners(owners, query).filter(
      (owner) =>
        statusFilter === "all" ||
        ownerInstallationStatus(owner) === statusFilter,
    );
    return sortOwnerDirectory(matching, sort);
  }, [owners, query, statusFilter, sort]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const visible = filtered.slice(
    currentPage * PAGE_SIZE,
    (currentPage + 1) * PAGE_SIZE,
  );

  function changeSearch(value: string) {
    setQuery(value);
    setPage(0);
  }

  function changeStatus(value: StatusFilter) {
    setStatusFilter(value);
    setPage(0);
  }

  function changeSort(value: OwnerSort) {
    setSort(value);
    setPage(0);
  }

  function clearFilters() {
    setQuery("");
    setStatusFilter("all");
    setSort("name");
    setPage(0);
  }

  return (
    <SectionCard
      title="Owner Directory"
      className={styles.directory}
      bodyClassName={admin.tableCardBody}
    >
      <div className={admin.tableToolbar}>
        <label className={`${admin.searchControl} ${styles.ownerSearch}`}>
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => changeSearch(event.target.value)}
            placeholder="Search name, email, username, or contact number"
            aria-label="Search owners"
          />
          {query && (
            <button
              type="button"
              aria-label="Clear owner search"
              onClick={() => changeSearch("")}
            >
              <X size={15} aria-hidden="true" />
            </button>
          )}
        </label>
        <label className={`${admin.selectControl} ${styles.ownerStatusFilter}`}>
          <span>Installation Status</span>
          <select
            value={statusFilter}
            onChange={(event) =>
              changeStatus(event.target.value as StatusFilter)
            }
            aria-label="Filter owners by installation status"
          >
            <option value="all">All installation statuses</option>
            {statusOptions.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className={`${admin.selectControl} ${styles.ownerSort}`}>
          <span>Sort by</span>
          <select
            value={sort}
            onChange={(event) => changeSort(event.target.value as OwnerSort)}
            aria-label="Sort owners"
          >
            {(Object.keys(OWNER_SORT_LABELS) as OwnerSort[]).map((value) => (
              <option key={value} value={value}>
                {OWNER_SORT_LABELS[value]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className={styles.resultCount} role="status">
        {formatNumber(filtered.length)} of {formatNumber(owners.length)}{" "}
        {owners.length === 1 ? "owner" : "owners"}
      </p>
      {visible.length ? (
        <>
          <div
            className={admin.tableWrap}
            tabIndex={0}
            role="region"
            aria-label="Establishment owners table"
          >
            <table className={admin.dataTable} aria-label="Establishment owners">
              <thead>
                <tr>
                  {ownerColumns.map(({ key, label }) => (
                    <th key={key} scope="col">
                      {label}
                    </th>
                  ))}
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((owner) => {
                  const installation = ownerInstallationStatus(owner);
                  return (
                    <tr key={owner.id}>
                      <td>
                        <strong className={styles.name}>{owner.name}</strong>
                        {owner.legacy && (
                          <small className={styles.tableNote}>
                            Legacy owner contact
                          </small>
                        )}
                      </td>
                      <td>{formatNumber(owner.establishments.length)}</td>
                      <td>{formatNumber(ownerControlPanelCount(owner))}</td>
                      <td>
                        <InstallationStatusBadge status={installation} />
                      </td>
                      <td>
                        <div className={`${styles.rowActions} ${styles.tableActions}`}>
                          <IconAction
                            href={getRegisteredEstablishmentsPath(owner.id)}
                            icon={Building2}
                            label={`View registered establishments for ${owner.name}`}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination
            page={currentPage}
            pageCount={pageCount}
            onChange={setPage}
            total={filtered.length}
            pageSize={PAGE_SIZE}
          />
        </>
      ) : (
        <EmptyState
          title={
            owners.length
              ? "No owners match your filters"
              : "No establishment owners"
          }
          description={
            owners.length
              ? "Try a different name, email address, contact number, username, or installation status."
              : "Add an establishment to register its owner."
          }
          action={
            query || statusFilter !== "all" || sort !== "name" ? (
              <IconAction
                icon={X}
                label="Clear filters"
                showLabel
                onClick={clearFilters}
              />
            ) : undefined
          }
        />
      )}
    </SectionCard>
  );
}
